output "site_url" {
  value = "https://${aws_cloudfront_distribution.site.domain_name}"
}

output "distribution_id" {
  value = aws_cloudfront_distribution.site.id
}

output "frontend_bucket" {
  value = aws_s3_bucket.frontend.bucket
}

output "direct_websocket_url" {
  description = "The API Gateway endpoint without CloudFront. A connection without the secret header must be rejected."
  value       = aws_apigatewayv2_stage.websocket.invoke_url
}
