output "api_domain" {
  value = replace(aws_apigatewayv2_api.api.api_endpoint, "https://", "")
}
output "function_name" { value = aws_lambda_function.api.function_name }
output "stream_domain" {
  value = trimsuffix(replace(aws_lambda_function_url.stream.function_url, "https://", ""), "/")
}
output "stream_function_name" { value = aws_lambda_function.stream.function_name }
