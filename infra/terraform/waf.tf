resource "aws_wafv2_ip_set" "allowed" {
  provider = aws.us_east_1

  name               = "retro-board-allowed-ips"
  scope              = "CLOUDFRONT"
  ip_address_version = "IPV4"
  addresses          = var.allowed_ip_addresses
}

resource "aws_wafv2_web_acl" "site" {
  provider = aws.us_east_1

  name  = "retro-board-web-acl"
  scope = "CLOUDFRONT"

  default_action {
    block {
      custom_response {
        response_code = 404
      }
    }
  }

  rule {
    name     = "allowed-addresses"
    priority = 100

    action {
      allow {}
    }

    statement {
      ip_set_reference_statement {
        arn = aws_wafv2_ip_set.allowed.arn
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "retro-board-allowed-addresses"
      sampled_requests_enabled   = true
    }
  }

  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = "retro-board-web-acl"
    sampled_requests_enabled   = true
  }
}
