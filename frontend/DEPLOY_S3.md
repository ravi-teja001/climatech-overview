# S3 + CloudFront Deploy

This project builds static files into `build/` and can be deployed to S3.

## One-time setup

1. Create an S3 bucket for frontend static files.
2. Create a CloudFront distribution with that bucket as origin.
3. Configure SPA fallback in CloudFront:
   - `403` -> `/index.html` with `200`
   - `404` -> `/index.html` with `200`
4. Configure API CORS to allow your frontend domain.
5. Install AWS CLI and run `aws configure`.

## Required env vars

Set these in your shell before deploy:

```bash
export S3_BUCKET="your-bucket-name"
export CLOUDFRONT_DISTRIBUTION_ID="your-distribution-id"
```

Optional:

```bash
export AWS_PROFILE="default"
```

## Build-time React env

For production build, ensure these are set (CI or `.env.production`):

```bash
REACT_APP_BIOCHAR_USE_PROXY=false
REACT_APP_BIOCHAR_API_URL=https://your-biochar-api-host
REACT_APP_BIOCHAR_TEMP_UPLOAD_STATS_PATH=/api/admin/temp-upload-stats
```

## Deploy command

From `frontend/`:

```bash
npm run deploy:s3
```

This will:
- run `npm run build`
- sync `build/` to S3 with `--delete`
- invalidate CloudFront for `index.html` and static assets
