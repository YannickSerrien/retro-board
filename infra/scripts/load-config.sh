# Source this file to export the settings from infra/deploy.env, set AWS_REGION and set
# state_bucket to the Terraform state bucket of the target account.

config_file="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/deploy.env"
if [[ ! -f "$config_file" ]]; then
  echo "Missing $config_file. Copy infra/deploy.env.example to infra/deploy.env and fill in your values." >&2
  exit 1
fi

unset AWS_PROFILE
set -a
# shellcheck source=/dev/null
source "$config_file"
set +a
: "${AWS_PROFILE:?is not set in $config_file}"
: "${TF_VAR_owner:?is not set in $config_file}"
: "${TF_VAR_allowed_ip_addresses:?is not set in $config_file}"

export AWS_REGION=eu-west-1
state_bucket="retro-board-tfstate-$(aws sts get-caller-identity --query Account --output text)"
