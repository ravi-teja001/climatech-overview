#!/usr/bin/env bash
set -euo pipefail

if ! command -v aws >/dev/null 2>&1; then
  echo "Error: aws CLI not found. Install and run 'aws configure' first."
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Error: npm not found."
  exit 1
fi

: "${S3_BUCKET:?Set S3_BUCKET (e.g. mapview-frontend-prod)}"
: "${CLOUDFRONT_DISTRIBUTION_ID:?Set CLOUDFRONT_DISTRIBUTION_ID (e.g. E123ABCXYZ)}"

if [[ -n "${AWS_PROFILE:-}" ]]; then
  AWS_CMD=(aws --profile "$AWS_PROFILE")
else
  AWS_CMD=(aws)
fi

echo "Building frontend..."
npm run build

if [[ ! -d "build" ]]; then
  echo "Error: build directory not found after build."
  exit 1
fi

echo "Syncing build/ to s3://${S3_BUCKET} ..."
"${AWS_CMD[@]}" s3 sync build/ "s3://${S3_BUCKET}" --delete

echo "Invalidating CloudFront cache..."
"${AWS_CMD[@]}" cloudfront create-invalidation \
  --distribution-id "${CLOUDFRONT_DISTRIBUTION_ID}" \
  --paths "/index.html" "/asset-manifest.json" "/static/*"

echo "Deployment complete."
