# Foodify – Environment Setup Reference

This document describes all environment variables across `backend`, `frontend`, and `admin`.

---

## 1. Backend (`/backend/.env`)

| Variable Name | Required | Default / Example | Purpose | Security Notes |
| :--- | :---: | :--- | :--- | :--- |
| `MONGODB_URI` | Yes | `mongodb+srv://user:pass@cluster.mongodb.net/food-del` | MongoDB Atlas connection string. | Store in Lambda Environment Variables. |
| `JWT_SECRET` | Yes | `your_secure_secret_key` | Secret used to sign and verify user authentication tokens. | Never commit or expose to frontend. |
| `STRIPE_SECRET_KEY` | Yes | `sk_test_51...` (test) or `sk_live_...` (prod) | Secret API key for Stripe payment session creation. | Test mode uses `sk_test_...`. Never expose to client. |
| `FRONTEND_URL` | Yes | `http://localhost:5173` (local) or `https://d123.cloudfront.net` | Base URL used by Stripe checkout redirects (`/verify?success=...`). | Ensures users return to Foodify after payment. |
| `AWS_REGION` | Yes | `ap-south-1` | AWS region (Mumbai). | Matches S3 and Lambda deployment region. |
| `AWS_S3_BUCKET` | Yes | `foodify-images-sharran-2026` | Amazon S3 bucket name for food image uploads. | **S3 Block Public Access is kept enabled**. |
| `CLOUDFRONT_IMAGE_URL` | No | `https://d1234abcd.cloudfront.net` | Custom CloudFront distribution URL for image delivery. | If omitted, S3 presigned URLs are generated automatically. |
| `ALLOWED_ORIGINS` | Yes (Prod) | `http://localhost:5173,http://localhost:5174` | Comma-separated CORS allowed origins. | **Do not use wildcard `*` in production.** |
| `PORT` | No | `4000` | Port for local standalone development (`npm run server`). | Local only. |

---

## 2. Customer Frontend (`/frontend/.env`)

| Variable Name | Required | Example | Purpose |
| :--- | :---: | :--- | :--- |
| `VITE_API_URL` | Yes | `https://xxxxxx.lambda-url.ap-south-1.on.aws` | Target base URL for all backend API calls (`/api/food/list`, `/api/cart/add`, `/api/order/place`, etc.) and image fallbacks. |

---

## 3. Admin Frontend (`/admin/.env`)

| Variable Name | Required | Example | Purpose |
| :--- | :---: | :--- | :--- |
| `VITE_API_URL` | Yes | `https://xxxxxx.lambda-url.ap-south-1.on.aws` | Target base URL for admin APIs (`/api/food/add`, `/api/food/remove`, `/api/order/list`, `/api/order/status`). |

---

## 4. Image Delivery Strategy Matrix

| Scenario | S3 Bucket Public Access | Delivery Route (`/images/:filename`) | Result |
| :--- | :--- | :--- | :--- |
| **A. CloudFront Configured** | Block Public Access **ON** (Private) | Redirects (`302`) to `https://<domain>/uploads/<filename>` | Fast CDN caching via CloudFront Origin Access Control (OAC). |
| **B. CloudFront Blocked / Pending** | Block Public Access **ON** (Private) | Redirects (`302`) to temporary **S3 Presigned GET URL** (Expires in 1 hr) | **Zero public bucket exposure**. Images render securely in browser. |
| **C. Offline Local Development** | N/A (S3 env unset) | Served directly from `backend/uploads/` via Express static | Offline development without AWS connection. |
