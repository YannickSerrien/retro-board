#!/usr/bin/env bash
# Builds everything, applies Terraform, uploads the frontend and invalidates the index page.
set -euo pipefail

source "$(dirname "$0")/load-config.sh"
root="$(cd "$(dirname "$0")/../.." && pwd)"
terraform_dir="$root/infra/terraform"

cd "$root"
npm run build
npm run build:lambda --workspace backend

terraform -chdir="$terraform_dir" init -backend-config="bucket=$state_bucket"
terraform -chdir="$terraform_dir" apply

bucket="$(terraform -chdir="$terraform_dir" output -raw frontend_bucket)"
distribution_id="$(terraform -chdir="$terraform_dir" output -raw distribution_id)"

aws s3 sync "$root/frontend/dist" "s3://$bucket" --delete --exclude index.html \
  --cache-control "public, max-age=31536000, immutable"
aws s3 cp "$root/frontend/dist/index.html" "s3://$bucket/index.html" \
  --cache-control "no-cache" --content-type "text/html"
aws cloudfront create-invalidation --distribution-id "$distribution_id" \
  --paths "/index.html" "/" --no-cli-pager

echo "Deployed to $(terraform -chdir="$terraform_dir" output -raw site_url)"
