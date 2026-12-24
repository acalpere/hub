# Frontend: S3 privat + CloudFront (OAC). CloudFront també enruta /api/* cap a l'API Gateway,
# de manera que tot viu sota el mateix domini. Si hi ha domini propi, certificat ACM
# (us-east-1, obligatori per a CloudFront) i alias a Route 53 (zona gestionada a terraform/dns).

terraform {
  required_providers {
    aws = {
      source                = "hashicorp/aws"
      configuration_aliases = [aws.us_east_1]
    }
  }
}

data "aws_caller_identity" "current" {}

locals {
  custom_domain = length(var.domain_names) > 0
}

resource "aws_s3_bucket" "web" {
  bucket = "acalpere-${var.env}-web-${data.aws_caller_identity.current.account_id}"
}

resource "aws_s3_bucket_public_access_block" "web" {
  bucket                  = aws_s3_bucket.web.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_cloudfront_origin_access_control" "web" {
  name                              = "acalpere-${var.env}-web"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_origin_access_control" "stream" {
  name                              = "acalpere-${var.env}-stream"
  origin_access_control_origin_type = "lambda"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# Una URL de funció amb IAM demana els dos permisos; tots dos, només per a aquesta distribució.
resource "aws_lambda_permission" "stream_url" {
  statement_id           = "AllowCloudFrontUrl"
  action                 = "lambda:InvokeFunctionUrl"
  function_name          = var.stream_function_name
  principal              = "cloudfront.amazonaws.com"
  source_arn             = aws_cloudfront_distribution.this.arn
  function_url_auth_type = "AWS_IAM"
}

resource "aws_lambda_permission" "stream_invoke" {
  statement_id  = "AllowCloudFrontInvoke"
  action        = "lambda:InvokeFunction"
  function_name = var.stream_function_name
  principal     = "cloudfront.amazonaws.com"
  source_arn    = aws_cloudfront_distribution.this.arn
}

# /apps/x/ -> /apps/x/index.html; /apps/x -> redirecció a /apps/x/; qualsevol altra ruta sense
# extensió és de l'SPA de React i serveix /index.html.
resource "aws_cloudfront_function" "rewrite" {
  name    = "acalpere-${var.env}-rewrite"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = <<-JS
    function handler(event) {
      var r = event.request;
      var u = r.uri;
      if (u.endsWith('/')) { r.uri = u + 'index.html'; return r; }
      var last = u.substring(u.lastIndexOf('/') + 1);
      if (last.indexOf('.') === -1) {
        if (u.startsWith('/apps/')) {
          return { statusCode: 301, statusDescription: 'Moved Permanently',
                   headers: { location: { value: u + '/' } } };
        }
        r.uri = '/index.html';
      }
      return r;
    }
  JS
}

data "aws_cloudfront_cache_policy" "optimized" { name = "Managed-CachingOptimized" }
data "aws_cloudfront_cache_policy" "disabled" { name = "Managed-CachingDisabled" }
data "aws_cloudfront_origin_request_policy" "all_but_host" {
  name = "Managed-AllViewerExceptHostHeader"
}
data "aws_cloudfront_response_headers_policy" "security" { name = "Managed-SecurityHeadersPolicy" }

resource "aws_cloudfront_distribution" "this" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "acalpere (${var.env})"
  default_root_object = "index.html"
  aliases             = var.domain_names
  price_class         = "PriceClass_100" # Europa i Amèrica del Nord: el més barat
  http_version        = "http2and3"

  origin {
    origin_id                = "web"
    domain_name              = aws_s3_bucket.web.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.web.id
  }

  origin {
    origin_id   = "api"
    domain_name = var.api_domain
    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  origin {
    origin_id                = "stream"
    domain_name              = var.stream_domain
    origin_access_control_id = aws_cloudfront_origin_access_control.stream.id
    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
      origin_read_timeout    = 60 # el màxim sense demanar-ho a AWS: el model pot pensar una estona
    }
  }

  default_cache_behavior {
    target_origin_id           = "web"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.optimized.id
    response_headers_policy_id = data.aws_cloudfront_response_headers_policy.security.id
    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.rewrite.arn
    }
  }

  # Respostes dels tutors a trossos. Va abans de /api/* (guanya la primera que encaixa) i sense
  # compressió, que retindria els trossos. El navegador envia el hash del cos (x-amz-content-sha256):
  # sense ell, la signatura de CloudFront no val per als POST.
  # Els tests, les fitxes i les explicacions senceres també hi van: amb els models grans poden passar dels
  # 30 s que admet API Gateway.
  dynamic "ordered_cache_behavior" {
    for_each = [
      "/api/v1/*/tutor/stream", "/api/v1/*/explain", "/api/v1/*/quiz", "/api/v1/*/test",
      "/api/v1/aws/exam", "/api/v1/aws/needs", "/api/v1/phrasal/verbs",
    ]
    content {
      path_pattern               = ordered_cache_behavior.value
      target_origin_id           = "stream"
      viewer_protocol_policy     = "https-only"
      allowed_methods            = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
      cached_methods             = ["GET", "HEAD"]
      compress                   = false
      cache_policy_id            = data.aws_cloudfront_cache_policy.disabled.id
      origin_request_policy_id   = data.aws_cloudfront_origin_request_policy.all_but_host.id
      response_headers_policy_id = data.aws_cloudfront_response_headers_policy.security.id
    }
  }

  # L'API: sense memòria cau, amb galetes i capçaleres (menys Host, que API Gateway vol seu).
  ordered_cache_behavior {
    path_pattern               = "/api/*"
    target_origin_id           = "api"
    viewer_protocol_policy     = "https-only"
    allowed_methods            = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.disabled.id
    origin_request_policy_id   = data.aws_cloudfront_origin_request_policy.all_but_host.id
    response_headers_policy_id = data.aws_cloudfront_response_headers_policy.security.id
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }

  viewer_certificate {
    cloudfront_default_certificate = local.custom_domain ? null : true
    acm_certificate_arn            = local.custom_domain ? aws_acm_certificate_validation.this[0].certificate_arn : null
    ssl_support_method             = local.custom_domain ? "sni-only" : null
    minimum_protocol_version       = local.custom_domain ? "TLSv1.2_2021" : null
  }
}

data "aws_iam_policy_document" "bucket" {
  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.web.arn}/*"]
    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.this.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "web" {
  bucket = aws_s3_bucket.web.id
  policy = data.aws_iam_policy_document.bucket.json
}

# --- domini propi ---------------------------------------------------------------------------

data "aws_route53_zone" "this" {
  count        = local.custom_domain ? 1 : 0
  name         = var.zone_name
  private_zone = false
}

resource "aws_acm_certificate" "this" {
  count                     = local.custom_domain ? 1 : 0
  provider                  = aws.us_east_1
  domain_name               = var.domain_names[0]
  subject_alternative_names = slice(var.domain_names, 1, length(var.domain_names))
  validation_method         = "DNS"

  lifecycle { create_before_destroy = true }
}

resource "aws_route53_record" "validation" {
  for_each = local.custom_domain ? {
    for o in aws_acm_certificate.this[0].domain_validation_options : o.domain_name => {
      name   = o.resource_record_name
      type   = o.resource_record_type
      record = o.resource_record_value
    }
  } : {}
  zone_id         = data.aws_route53_zone.this[0].zone_id
  name            = each.value.name
  type            = each.value.type
  records         = [each.value.record]
  ttl             = 60
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "this" {
  count                   = local.custom_domain ? 1 : 0
  provider                = aws.us_east_1
  certificate_arn         = aws_acm_certificate.this[0].arn
  validation_record_fqdns = [for r in aws_route53_record.validation : r.fqdn]
}

resource "aws_route53_record" "alias" {
  for_each = local.custom_domain ? {
    for pair in setproduct(var.domain_names, ["A", "AAAA"]) : "${pair[0]}-${pair[1]}" => pair
  } : {}
  zone_id = data.aws_route53_zone.this[0].zone_id
  name    = each.value[0]
  type    = each.value[1]
  # Durant la migració substitueix sense interrupció els A temporals que
  # encara apunten a l'allotjament antic.
  allow_overwrite = true
  alias {
    name                   = aws_cloudfront_distribution.this.domain_name
    zone_id                = aws_cloudfront_distribution.this.hosted_zone_id
    evaluate_target_health = false
  }
}
