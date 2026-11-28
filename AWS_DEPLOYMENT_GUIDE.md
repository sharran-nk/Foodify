# Foodify – AWS Deployment Guide (Step-by-Step)

This guide walks you through deploying Foodify to AWS with **exact AWS Console instructions** and **AWS CLI commands**.

> [!IMPORTANT]
> **S3 Security Standard**: The S3 bucket (`foodify-images-sharran-2026`) must keep **Block Public Access ENABLED**. Never add a public-read bucket policy. The backend generates temporary presigned GET URLs automatically when CloudFront is pending, or routes through CloudFront Origin Access Control (OAC) once account verification is complete.

---

## Prerequisites
1. An AWS Account with IAM permissions for S3 and Lambda.
2. AWS CLI v2 configured (`aws configure` with region `ap-south-1`).
3. Node.js 18+ and npm installed.
4. MongoDB Atlas cluster with Network Access set to `0.0.0.0/0`.

---

## Step 1: Create Amazon S3 Bucket for Food Images (Private & Secure)

```bash
export AWS_REGION=ap-south-1
export IMAGE_BUCKET="foodify-images-sharran-2026"

# Create S3 Bucket in Mumbai (ap-south-1)
aws s3api create-bucket \
  --bucket $IMAGE_BUCKET \
  --region $AWS_REGION \
  --create-bucket-configuration LocationConstraint=$AWS_REGION

# Ensure Block Public Access is FULLY ENABLED (Private Bucket)
aws s3api put-public-access-block \
  --bucket $IMAGE_BUCKET \
  --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
```

---

## Step 2: Migrate Existing Local Food Images to S3

Upload all existing images in `backend/uploads/` to the private S3 bucket:
```bash
cd backend
# Set your environment variables in backend/.env:
# AWS_S3_BUCKET=foodify-images-sharran-2026
# AWS_REGION=ap-south-1

node scripts/migrate_images_to_s3.js
```
The local copies in `backend/uploads/` remain intact.

---

## Step 3: Create IAM Role for AWS Lambda

```bash
# Create Trust Policy
cat <<EOF > lambda_trust.json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "lambda.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF

aws iam create-role \
  --role-name foodify-backend-lambda-role \
  --assume-role-policy-document file://lambda_trust.json

# Attach AWS managed basic execution role (CloudWatch logging)
aws iam attach-role-policy \
  --role-name foodify-backend-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

# Add inline S3 permission for foodify images bucket
cat <<EOF > lambda_s3_policy.json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::$IMAGE_BUCKET/uploads/*"
    }
  ]
}
EOF

aws iam put-role-policy \
  --role-name foodify-backend-lambda-role \
  --policy-name FoodifyS3Access \
  --policy-document file://lambda_s3_policy.json
```

---

## Step 4: Package and Deploy Backend to AWS Lambda

```bash
cd backend

# Create deployment zip archive (include node_modules)
# On Windows PowerShell:
Compress-Archive -Path app.js, lambda.js, server.js, package.json, config, controllers, middleware, models, routes, node_modules -DestinationPath backend.zip -Force

# Get IAM Role ARN
ROLE_ARN=$(aws iam get-role --role-name foodify-backend-lambda-role --query "Role.Arn" --output text)

# Create Lambda Function
aws lambda create-function \
  --function-name foodify-backend \
  --runtime nodejs20.x \
  --architectures arm64 \
  --role $ROLE_ARN \
  --handler lambda.handler \
  --zip-file fileb://backend.zip \
  --timeout 15 \
  --memory-size 512 \
  --environment "Variables={MONGODB_URI=\"$MONGODB_URI\",JWT_SECRET=\"$JWT_SECRET\",STRIPE_SECRET_KEY=\"$STRIPE_SECRET_KEY\",AWS_REGION=\"$AWS_REGION\",AWS_S3_BUCKET=\"$IMAGE_BUCKET\",ALLOWED_ORIGINS=\"http://localhost:5173,http://localhost:5174\",FRONTEND_URL=\"http://localhost:5173\"}"

# Create Lambda Function URL (Public HTTPS endpoint)
aws lambda create-function-url-config \
  --function-name foodify-backend \
  --auth-type NONE

# Add Public Invocation Permission for Function URL
aws lambda add-permission \
  --function-name foodify-backend \
  --statement-id FunctionURLAllowPublicAccess \
  --action lambda:InvokeFunctionUrl \
  --principal "*" \
  --function-url-auth-type NONE

# Set 7-day retention on CloudWatch logs to prevent storage costs
aws logs put-retention-policy --log-group-name /aws/lambda/foodify-backend --retention-in-days 7

# Get the assigned Function URL:
aws lambda get-function-url-config --function-name foodify-backend --query "FunctionUrl" --output text
```

---

## Step 5: Frontend Hosting Options (While CloudFront is Pending Verification)

### Option A: Local Frontend with Remote AWS Lambda Backend
Set `VITE_API_URL` in `frontend/.env` and `admin/.env` to your assigned Lambda Function URL:
```env
VITE_API_URL=https://<lambda-id>.lambda-url.ap-south-1.on.aws
```
Run `npm run dev` to test the full live cloud backend locally with zero hosting wait time.

### Option B: S3 Static Website Hosting (Temporary without CloudFront)
1. Build frontend: `npm run build`
2. Create web bucket and sync: `aws s3 sync dist/ s3://foodify-customer-web/`
3. Configure website hosting: `aws s3 website s3://foodify-customer-web/ --index-document index.html --error-document index.html`

### Option C: CloudFront Distribution (Once AWS Verification Completes)
1. Create CloudFront distribution pointing to S3 origin with Origin Access Control (OAC).
2. Configure Custom Error Response: `403` and `404` -> `/index.html` (HTTP 200).
3. If an image CloudFront distribution is created, set `CLOUDFRONT_IMAGE_URL=https://<dist>.cloudfront.net` in Lambda.
4. Update `ALLOWED_ORIGINS` and `FRONTEND_URL` in Lambda to match your live frontend CloudFront domain.
