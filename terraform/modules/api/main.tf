# L'API (FastAPI + Mangum) en una Lambda darrere d'un API Gateway HTTP API. API Gateway aporta
# limitació de peticions (throttling); el registre d'accés d'API Gateway no s'activa perquè exigeix un
# rol de CloudWatch a nivell de compte (els registres de la Lambda ja ho cobreixen); CloudFront (mòdul site) hi arriba per
# /api/*, de manera que el navegador veu un sol origen i les galetes de sessió funcionen.

terraform {
  required_providers {
    aws    = { source = "hashicorp/aws" }
    random = { source = "hashicorp/random" }
  }
}

data "aws_region" "current" {}
data "aws_caller_identity" "current" {}

resource "random_password" "secret_key" {
  length  = 64
  special = false
}

resource "aws_ssm_parameter" "secret_key" {
  name  = "/acalpere/${var.env}/secret_key"
  type  = "SecureString"
  value = random_password.secret_key.result
}

# Clau de xifratge de les dades d'herència (AES-256). Viu aquí, separada de la base de dades (Neon).
# Si es perd, les dades xifrades són irrecuperables: se'n guarda una còpia fora d'AWS (README).
resource "random_id" "data_key" {
  byte_length = 32
}

resource "aws_ssm_parameter" "data_key" {
  name  = "/acalpere/${var.env}/data_key"
  type  = "SecureString"
  value = random_id.data_key.b64_std

  lifecycle { prevent_destroy = true }
}

resource "aws_iam_role" "lambda" {
  name = "acalpere-${var.env}-api"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "logs" {
  role       = aws_iam_role.lambda.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

locals {
  # Permís per llegir el vídeo (enllaços signats): només si hi ha bucket de multimèdia.
  media_statements = var.media_bucket_arn == "" ? [] : [{
    Effect   = "Allow"
    Action   = ["s3:GetObject"]
    Resource = ["${var.media_bucket_arn}/*"]
  }]

  # Configuració de l'aplicació, igual a les dues Lambdes (respostes senceres i a trossos).
  lambda_env = {
    ACALPERE_ENV                    = var.env
    ACALPERE_AWS_REGION             = data.aws_region.current.region
    ACALPERE_DATABASE_URL_SSM_PARAM = var.database_url_ssm_param
    ACALPERE_SECRET_KEY_SSM_PARAM   = aws_ssm_parameter.secret_key.name
    ACALPERE_DATA_KEY_SSM_PARAM     = aws_ssm_parameter.data_key.name
    ACALPERE_RP_ID                  = var.rp_id
    ACALPERE_MEDIA_BUCKET           = var.media_bucket
    # Variables de motfinal (poemes), que llegeix sense prefix.
    SEMANTIC_PROVIDER = "bedrock"
    BEDROCK_REGION    = "eu-west-1"
    # Les migracions les aplica el desplegament (abans de canviar el codi), no cada arrencada.
    ACALPERE_AUTO_MIGRATE = "false"
  }

  # 1769 MB = una vCPU sencera per a les peticions. No escurça l'arrencada en fred: vegeu build_lambda.sh.
  lambda_memory = 1769
}

resource "aws_iam_role_policy" "app" {
  name = "acalpere-app"
  role = aws_iam_role.lambda.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = concat(local.media_statements, [
      {
        Effect = "Allow"
        Action = ["ssm:GetParameter"]
        Resource = [
          var.database_url_ssm_arn,
          aws_ssm_parameter.secret_key.arn,
          aws_ssm_parameter.data_key.arn,
        ]
      },
      {
        # Poemes (paquet motfinal): embeddings multilingües per al context semàntic de les rimes.
        Effect   = "Allow"
        Action   = ["bedrock:InvokeModel"]
        Resource = ["arn:aws:bedrock:eu-west-1::foundation-model/cohere.embed-multilingual-v3"]
      },
      {
        # Assistents d'estudi: models Claude (es trien a Gestió › General) via perfils d'inferència de la
        # UE o, els que encara no en tenen, globals.
        Effect = "Allow"
        Action = ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"]
        Resource = [
          "arn:aws:bedrock:*::foundation-model/anthropic.claude-*",
          "arn:aws:bedrock:*:${data.aws_caller_identity.current.account_id}:inference-profile/eu.anthropic.claude-*",
          "arn:aws:bedrock:*:${data.aws_caller_identity.current.account_id}:inference-profile/global.anthropic.claude-*",
        ]
      },
      {
        # Veu dels assistents d'estudi (Polly, veu catalana Arlet). Polly no admet restringir per recurs.
        Effect   = "Allow"
        Action   = ["polly:SynthesizeSpeech"]
        Resource = ["*"]
      },
      {
        # Despesa dels assistents: l'ús de Bedrock i Polly d'abans de comptar-lo l'aplicació. CloudWatch no
        # admet restringir la lectura de mètriques per recurs.
        Effect   = "Allow"
        Action   = ["cloudwatch:GetMetricData"]
        Resource = ["*"]
      },
      {
        # Gestió › Costos: el que cobra AWS (0,01 $ per consulta). Cost Explorer no admet restringir-ho
        # per recurs.
        Effect   = "Allow"
        Action   = ["ce:GetCostAndUsage"]
        Resource = ["*"]
      },
      {
        # Dictat de Poemes: la Lambda signa l'enllaç del WebSocket de Transcribe i el navegador hi parla.
        Effect   = "Allow"
        Action   = ["transcribe:StartStreamTranscriptionWebSocket"]
        Resource = ["*"]
      },
    ])
  })
}

resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/acalpere-${var.env}-api"
  retention_in_days = 14
}

resource "aws_lambda_function" "api" {
  function_name    = "acalpere-${var.env}-api"
  role             = aws_iam_role.lambda.arn
  runtime          = "python3.12"
  handler          = "acalpere.lambda_handler.handler"
  filename         = var.package_path
  source_code_hash = filebase64sha256(var.package_path)
  memory_size      = local.lambda_memory
  timeout          = 30
  architectures    = ["x86_64"]

  environment { variables = local.lambda_env }

  depends_on = [aws_cloudwatch_log_group.lambda]
}

# Respostes dels tutors a trossos, mentre s'escriuen. Ni API Gateway (HTTP API) ni el Python gestionat
# de Lambda ho saben fer: el mateix paquet s'engega amb `lambda_stream_bootstrap` i respon per una URL
# de funció en mode RESPONSE_STREAM. Només hi pot entrar CloudFront (mòdul site), signant amb IAM.
resource "aws_cloudwatch_log_group" "stream" {
  name              = "/aws/lambda/acalpere-${var.env}-stream"
  retention_in_days = 14
}

resource "aws_lambda_function" "stream" {
  function_name    = "acalpere-${var.env}-stream"
  role             = aws_iam_role.lambda.arn
  runtime          = "python3.12"
  handler          = "acalpere.lambda_handler.handler" # no s'arriba a fer servir: vegeu el wrapper
  filename         = var.package_path
  source_code_hash = filebase64sha256(var.package_path)
  memory_size      = local.lambda_memory
  timeout          = 180
  architectures    = ["x86_64"]

  environment {
    variables = merge(local.lambda_env, {
      AWS_LAMBDA_EXEC_WRAPPER = "/var/task/lambda_stream_bootstrap"
    })
  }

  depends_on = [aws_cloudwatch_log_group.stream]
}

resource "aws_lambda_function_url" "stream" {
  function_name      = aws_lambda_function.stream.function_name
  authorization_type = "AWS_IAM"
  invoke_mode        = "RESPONSE_STREAM"
}

resource "aws_apigatewayv2_api" "api" {
  name          = "acalpere-${var.env}"
  protocol_type = "HTTP"
}

resource "aws_apigatewayv2_integration" "lambda" {
  api_id                 = aws_apigatewayv2_api.api.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.api.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "default" {
  api_id    = aws_apigatewayv2_api.api.id
  route_key = "$default"
  target    = "integrations/${aws_apigatewayv2_integration.lambda.id}"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.api.id
  name        = "$default"
  auto_deploy = true

  # Limita les peticions: protegeix el login de la força bruta i el compte de factures sorpresa.
  default_route_settings {
    throttling_burst_limit = 40
    throttling_rate_limit  = 20
  }

}

resource "aws_lambda_permission" "apigw" {
  statement_id  = "AllowApiGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.api.execution_arn}/*/*"
}
