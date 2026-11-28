# Foodify – AWS Serverless Target Architecture

## 1. High-Level Architecture Overview

Foodify has been migrated from a monolithic, server-dependent configuration to a cost-optimized, resilient, serverless architecture on Amazon Web Services (AWS) paired with MongoDB Atlas.

```
                              [ Internet Users / Customers ]
                                            │
                                            ▼
                        ┌───────────────────────────────────────┐
                        │    Amazon CloudFront Distribution     │
                        │        (Customer Web Delivery)        │
                        └──────────────────┬────────────────────┘
                                           │
                                           ▼
                                 [ S3 Web Bucket ]
                               (React 19 + Vite Static)

                              [ System Administrators ]
                                            │
                                            ▼
                        ┌───────────────────────────────────────┐
                        │    Amazon CloudFront Distribution     │
                        │         (Admin Panel Delivery)        │
                        └──────────────────┬────────────────────┘
                                           │
                                           ▼
                                [ S3 Admin Bucket ]
                               (React 18 + Vite Static)

                                            │
               API Requests                 │ API Requests
               (VITE_API_URL)               │ (VITE_API_URL)
                                            ▼
                        ┌───────────────────────────────────────┐
                        │       AWS Lambda Function URL         │
                        │    (Node.js 20.x Graviton/ARM64)      │
                        │    serverless-http + Express API      │
                        └──────────────────┬────────────────────┘
                                           │
                    ┌──────────────────────┼──────────────────────┐
                    ▼                      ▼                      ▼
         [ Amazon S3 Images ]      [ MongoDB Atlas ]      [ Stripe Checkout ]
          (S3 Object Storage)      (Database Cluster)     (Payment Gateway)
          - uploads/{filename}     - Connection reuse     - Dynamic redirect
          - S3 Public Read         - Collections:         - Verify callback
                                     foods, users,
                                     orders, carts
```

---

## 2. Component Breakdown

### A. Frontend: Customer Website
- **Technology**: React 19, Vite 7, React Router 7.
- **Hosting**: AWS S3 Bucket (Static Website or OAC origin) with Amazon CloudFront.
- **Routing**: CloudFront Custom Error Response (403/404 -> `/index.html`, HTTP 200) for client-side single page app (SPA) routing.
- **Configuration**: Uses `VITE_API_URL` to point to the Lambda Function URL.

### B. Frontend: Admin Panel
- **Technology**: React 18, Vite 5, React Router 6.
- **Hosting**: Dedicated S3 bucket with a dedicated CloudFront distribution.
- **Routing**: CloudFront Custom Error Response (403/404 -> `/index.html`, HTTP 200).
- **Configuration**: Uses `VITE_API_URL` to point to the Lambda Function URL.

### C. Backend API: AWS Lambda
- **Runtime**: Node.js 20.x on `arm64` (AWS Graviton2 architecture).
- **Framework Adapter**: `serverless-http` wrapping the unified Express application (`app.js`).
- **Entry Points**:
  - `lambda.js`: Lambda handler for production deployment.
  - `server.js`: Standard Express server listener for local offline development.
- **Exposure**: AWS Lambda Function URL (`AuthType: NONE` with CORS handled at the application layer or Function URL level).

### D. Image Storage: Amazon S3
- **Bucket**: Dedicated S3 Bucket (e.g., `foodify-uploads-<unique-suffix>`).
- **Handling**:
  - Upload: Multer memory storage (`req.file.buffer`) streamed directly to S3 via `@aws-sdk/client-s3`.
  - Serving: Redirect (`302`) from `/images/:image` to the S3 bucket public URL or direct CDN URL.
  - Deletion: `DeleteObjectCommand` on food removal.
  - Backward Compatibility: Handles both legacy local files and S3 keys seamlessly.

### E. Database: MongoDB Atlas
- **Hosting**: MongoDB Atlas M0 (Free Tier) or dedicated cluster.
- **Connection Optimization**: Implemented warm connection reuse in `backend/config/db.js` using `mongoose.connection.readyState`. Avoids cold connection spikes across concurrent Lambda invocations.

### F. Payments: Stripe
- **Integration**: Stripe Checkout Sessions with line items and delivery fee calculations.
- **Dynamic Callbacks**: Uses `FRONTEND_URL` environment variable to formulate `success_url` and `cancel_url` dynamically, eliminating hardcoded hostnames.

---

## 3. Security & Least Privilege IAM Policy

The Lambda execution role requires only minimum permissions:
- `logs:CreateLogGroup`, `logs:CreateLogStream`, `logs:PutLogEvents` for CloudWatch logging.
- `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` limited to `arn:aws:s3:::<your-s3-image-bucket>/uploads/*`.
- No VPC permissions needed since Lambda connects over public HTTPS endpoints to MongoDB Atlas and Stripe.

