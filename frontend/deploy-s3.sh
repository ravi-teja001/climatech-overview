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

: "${S3_BUCKET:?Set S3_BUCKET (e.g. mapoverview)}"

if [[ -n "${AWS_PROFILE:-}" ]]; then
  AWS_CMD=(aws --profile "$AWS_PROFILE")
else
  AWS_CMD=(aws)
fi

# Optional: e.g. S3_REGION=ap-south-2 if default AWS region env is wrong
AWS_REGION_ARGS=()
if [[ -n "${S3_REGION:-}" ]]; then
  AWS_REGION_ARGS=(--region "${S3_REGION}")
fi

# Embed Biochar JWT from .env.local (BIOCHAR_API_TOKEN) into .env.production.local before build.
if [[ -z "${SKIP_BIOCHAR_ENV:-}" ]]; then
  node scripts/ensure-production-env.js
fi

echo "Building frontend..."
npm run build

if [[ ! -d "build" ]]; then
  echo "Error: build directory not found after build."
  exit 1
fi

echo "Syncing build/ to s3://${S3_BUCKET} ..."
"${AWS_CMD[@]}" s3 sync build/ "s3://${S3_BUCKET}" --delete "${AWS_REGION_ARGS[@]}"

if [[ -n "${CLOUDFRONT_DISTRIBUTION_ID:-}" ]]; then
  echo "Invalidating CloudFront cache..."
  "${AWS_CMD[@]}" cloudfront create-invalidation \
    --distribution-id "${CLOUDFRONT_DISTRIBUTION_ID}" \
    --paths "/index.html" "/asset-manifest.json" "/static/*"
else
  echo "Skipping CloudFront invalidation (set CLOUDFRONT_DISTRIBUTION_ID to enable)."
fi

echo "Deployment complete."
