import serverless from "serverless-http";
import app from "./app.js";

// Wrap Express app with serverless-http for AWS Lambda & Lambda Function URL compatibility
export const handler = serverless(app, {
  binary: ["image/*", "application/octet-stream"],
});

