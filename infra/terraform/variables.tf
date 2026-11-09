variable "allowed_ip_addresses" {
  description = "IPv4 CIDR ranges that may reach the site. All other requests get a 404."
  type        = list(string)
  # Example addresses from the documentation range (RFC 5737).
  default = [
    "203.0.113.1/32",
    "203.0.113.2/32",
    "203.0.113.3/32",
    "203.0.113.4/32",
    "203.0.113.5/32",
    "203.0.113.6/32",
    "203.0.113.7/32",
    "203.0.113.8/32",
  ]
}

variable "lambda_package_directory" {
  description = "Directory with the bundled Lambda code (index.mjs)."
  type        = string
  default     = "../../backend/dist/lambda"
}
