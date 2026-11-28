import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const getS3Bucket = () => process.env.AWS_S3_BUCKET || "";
export const getS3Region = () => process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "ap-south-1";
export const getCloudFrontImageUrl = () => (process.env.CLOUDFRONT_IMAGE_URL || "").trim().replace(/\/+$/, "");

// Helper to get or create S3 Client dynamically
let s3ClientInstance = null;
export const getS3Client = () => {
  if (!s3ClientInstance) {
    const s3Region = getS3Region();
    s3ClientInstance = new S3Client({
      region: s3Region,
      ...(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
        ? {
            credentials: {
              accessKeyId: process.env.AWS_ACCESS_KEY_ID,
              secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
              ...(process.env.AWS_SESSION_TOKEN ? { sessionToken: process.env.AWS_SESSION_TOKEN } : {}),
            },
          }
        : {}),
    });
  }
  return s3ClientInstance;
};

/**
 * Uploads a buffer or stream to Amazon S3
 * @param {Buffer} fileBuffer
 * @param {string} fileName
 * @param {string} mimeType
 * @returns {Promise<string>} S3 object key or public URL
 */
export const uploadToS3 = async (fileBuffer, fileName, mimeType) => {
  const bucket = getS3Bucket();
  if (!bucket) {
    throw new Error("AWS_S3_BUCKET environment variable is not defined");
  }

  const key = `uploads/${fileName}`;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: fileBuffer,
    ContentType: mimeType,
  });

  const client = getS3Client();
  await client.send(command);

  return fileName;
};

/**
 * Deletes an object from Amazon S3
 * @param {string} fileName
 */
export const deleteFromS3 = async (fileName) => {
  const bucket = getS3Bucket();
  if (!bucket) {
    console.warn("AWS_S3_BUCKET is not set; skipping S3 deletion.");
    return;
  }

  // Handle both bare filename and keys prefixed with uploads/
  const key = fileName.startsWith("uploads/") ? fileName : `uploads/${fileName}`;

  try {
    const command = new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    });
    const client = getS3Client();
    await client.send(command);
  } catch (error) {
    console.error("S3 Delete Error for key:", key, error);
  }
};

/**
 * Generates an image delivery URL for a given filename:
 * 1. If CLOUDFRONT_IMAGE_URL is configured, returns CloudFront URL: https://<domain>/uploads/<filename>
 * 2. If CLOUDFRONT_IMAGE_URL is not configured but AWS_S3_BUCKET is present, generates a secure,
 *    temporary S3 presigned GET URL (keeping S3 Block Public Access enabled).
 * 3. Returns null if S3 is not configured (allows local uploads static fallback).
 *
 * @param {string} fileName
 * @param {number} expiresInSeconds (default: 3600 - 1 hour)
 * @returns {Promise<string|null>}
 */
export const getImageDeliveryUrl = async (fileName, expiresInSeconds = 3600) => {
  const cloudFrontUrl = getCloudFrontImageUrl();
  if (cloudFrontUrl) {
    return `${cloudFrontUrl}/uploads/${fileName}`;
  }

  const bucket = getS3Bucket();
  if (bucket) {
    const key = fileName.startsWith("uploads/") ? fileName : `uploads/${fileName}`;
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });
    const client = getS3Client();
    return await getSignedUrl(client, command, { expiresIn: expiresInSeconds });
  }

  return null;
};
