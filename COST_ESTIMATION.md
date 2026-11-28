# Foodify – Monthly AWS Cost Estimation & Free Tier Breakdown

## 1. Cost Objective

The primary requirement for Foodify is keeping monthly hosting costs as close to **₹0 ($0.00 USD)** as possible by strictly utilizing AWS Free Tier allowances, avoiding always-on servers (EC2), and eliminating costly managed network infrastructure (such as NAT Gateways and Application Load Balancers).

---

## 2. Monthly Service Cost Breakdown (Low-to-Medium Traffic)

| AWS Service | Architecture Role | AWS Free Tier Allowance | Anticipated Foodify Usage | Estimated Monthly Cost |
| :--- | :--- | :--- | :--- | :--- |
| **AWS Lambda** | Express Backend execution | **1,000,000 requests/month** & 3.2M seconds compute (always free) | ~20,000 requests / month | **$0.00 (₹0)** |
| **AWS Lambda Function URL** | Public HTTPS Endpoint | Free (included with Lambda) | ~20,000 invocations | **$0.00 (₹0)** |
| **Amazon CloudFront** | CDN for Customer & Admin SPAs | **1 TB data transfer out** & 10,000,000 HTTP/HTTPS requests (always free) | ~5 GB / month | **$0.00 (₹0)** |
| **Amazon S3 (Web Buckets)** | Customer & Admin static build hosting | 5 GB Standard Storage & 20,000 GET requests (first 12 months free) | < 50 MB total build storage | **$0.00 (₹0)** |
| **Amazon S3 (Image Bucket)** | Uploaded food image storage | 5 GB Standard Storage | ~20 MB (11-100 food items) | **$0.00 (₹0)** |
| **Amazon CloudWatch** | Backend logging & error metrics | **5 GB log data ingestion** & 5 GB archive storage (always free) | < 200 MB / month (with 7-day retention) | **$0.00 (₹0)** |
| **MongoDB Atlas (M0)** | User, food, cart, and order storage | **512 MB storage** & shared RAM (forever free) | < 10 MB | **$0.00 (₹0)** |
| **Stripe** | Payment Processing | No monthly hosting fee (standard transaction fee on successful transactions only) | Per transaction fee | **$0.00 (₹0)** hosting fee |

---

## 3. Total Estimated Monthly Infrastructure Cost

- **During AWS 12-Month Free Tier**: **$0.00 / month (₹0)**
- **After 12 Months (Ongoing Free Tier Services)**:
  - Lambda: **$0.00** (Always free under 1M requests/mo)
  - CloudFront: **$0.00** (Always free under 1TB/mo)
  - CloudWatch: **$0.00** (Always free under 5GB/mo)
  - S3 (Storage for ~100MB static files + images): ~$0.0023 / month (~₹0.20 / month)
  - Total Ongoing Cost: **< ₹5.00 / month**

---

## 4. Architectural Decisions Protecting You from Charges

1. **No NAT Gateway**: A NAT Gateway in an AWS VPC costs ~$32.40/month plus data processing fees even if zero requests are sent. Foodify Lambda runs outside a VPC and accesses Atlas and Stripe securely via public HTTPS endpoints.
2. **No API Gateway REST / HTTP API**: API Gateway costs $1.00 - $3.50 per million calls after month 12. Lambda Function URLs are built into Lambda and have zero additional surcharge.
3. **No Elastic Load Balancer (ALB)**: Application Load Balancers cost ~$16.20/month plus LCU charges. CloudFront + Lambda Function URL completely bypasses this.
4. **CloudWatch Log Retention**: Log groups should be capped to 7 days retention (`aws logs put-retention-policy --log-group-name /aws/lambda/foodify-backend --retention-in-days 7`), guaranteeing you never exceed the 5GB storage tier.

