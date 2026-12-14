variable "allowed_ip_addresses" {
  description = "IPv4 CIDR ranges that may reach the site. All other requests get a 404."
  type        = list(string)
}

variable "owner" {
  description = "Value of the owner tag on every resource."
  type        = string
}

variable "lambda_package_directory" {
  description = "Directory with the bundled Lambda code (index.mjs)."
  type        = string
  default     = "../../backend/dist/lambda"
}
