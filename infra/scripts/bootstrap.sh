#!/usr/bin/env bash
# Creates the Terraform state bucket. Run once per account. Running it again is safe.
set -euo pipefail

source "$(dirname "$0")/load-config.sh"
bucket="$state_bucket"

if aws s3api head-bucket --bucket "$bucket" 2>/dev/null; then
  echo "Bucket $bucket exists. Re-applying its settings."
else
  aws s3api create-bucket --bucket "$bucket" \
    --create-bucket-configuration LocationConstraint="$AWS_REGION" \
    --no-cli-pager
fi

aws s3api put-bucket-versioning --bucket "$bucket" \
  --versioning-configuration Status=Enabled
aws s3api put-bucket-encryption --bucket "$bucket" \
  --server-side-encryption-configuration \
  '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
aws s3api put-public-access-block --bucket "$bucket" \
  --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
aws s3api put-bucket-tagging --bucket "$bucket" \
  --tagging "TagSet=[{Key=project,Value=retro-board},{Key=owner,Value=$TF_VAR_owner}]"

echo "State bucket $bucket is ready."
