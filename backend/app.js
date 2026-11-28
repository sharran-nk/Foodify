import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import userRouter from "./routes/userRoute.js";
import foodRouter from "./routes/foodRoute.js";
import cartRouter from "./routes/cartRoute.js";
import orderRouter from "./routes/orderRoute.js";
import { getImageDeliveryUrl } from "./config/s3.js";
import "dotenv/config";

const app = express();

// Parse CORS allowed origins strictly from environment variable
// In local development: defaults to localhost:5173, localhost:5174, localhost:3000
// In production: must be explicitly provided in ALLOWED_ORIGINS (e.g., https://customer.domain,https://admin.domain)
const getAllowedOrigins = () => {
  if (process.env.ALLOWED_ORIGINS) {
    return process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim());
  }
  return ["http://localhost:5173", "http://localhost:5174", "http://localhost:3000"];
};

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or server-to-server health checks)
      if (!origin) {
        return callback(null, true);
      }
      const allowed = getAllowedOrigins();
      if (allowed.includes("*") || allowed.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS Error: Origin ${origin} not allowed by Access-Control-Allow-Origin`));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "token", "Authorization"],
    credentials: true,
  })
);

app.use(express.json());

// Ensure Database is connected for each request (uses connection caching)
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("Database connection middleware error:", error);
    res.status(500).json({ success: false, message: "Database connection failed" });
  }
});

// API endpoints
app.use("/api/user", userRouter);
app.use("/api/food", foodRouter);
app.use("/api/cart", cartRouter);
app.use("/api/order", orderRouter);

// Images serving:
// 1. If CLOUDFRONT_IMAGE_URL is set, redirect to CloudFront URL: https://<domain>/uploads/<file>
// 2. If S3 bucket is configured without CloudFront, generate a secure temporary S3 presigned URL
//    (Strictly maintains S3 Block Public Access; never requires a public S3 bucket)
// 3. Otherwise, fall back to local uploads/ directory for offline local development
app.use(
  "/images",
  async (req, res, next) => {
    const filename = req.path.replace(/^\//, "");
    if (!filename) {
      return next();
    }

    try {
      const deliveryUrl = await getImageDeliveryUrl(filename);
      if (deliveryUrl) {
        return res.redirect(302, deliveryUrl);
      }
    } catch (err) {
      console.error("Error resolving image delivery URL:", err);
    }
    next();
  },
  express.static("uploads")
);

// Health check endpoint
app.get("/", (req, res) => {
  res.send("API Working");
});

export default app;
