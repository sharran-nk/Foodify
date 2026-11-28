import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import "dotenv/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const region = process.env.AWS_REGION || "ap-south-1";
const bucketName = process.env.AWS_S3_BUCKET;

if (!bucketName) {
  console.error("❌ ERROR: AWS_S3_BUCKET is not specified in backend/.env!");
  console.log("Please define AWS_S3_BUCKET=<your-bucket-name> and run this script again.");
  process.exit(1);
}

const s3Client = new S3Client({
  region: region,
  ...(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
    ? {
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      }
    : {}),
});

const uploadsDir = path.resolve(__dirname, "../uploads");

const getMimeType = (file) => {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".svg") return "image/svg+xml";
  return "application/octet-stream";
};

async function migrateImages() {
  console.log(`Starting image migration to S3 Bucket: ${bucketName}...`);

  if (!fs.existsSync(uploadsDir)) {
    console.error(`Uploads directory not found at: ${uploadsDir}`);
    return;
  }

  const files = fs.readdirSync(uploadsDir);
  console.log(`Found ${files.length} file(s) in local uploads directory.`);

  let successCount = 0;
  let failCount = 0;

  for (const file of files) {
    const filePath = path.join(uploadsDir, file);
    const stat = fs.statSync(filePath);

    if (stat.isFile()) {
      try {
        const fileContent = fs.readFileSync(filePath);
        const s3Key = `uploads/${file}`;

        console.log(`Uploading ${file} -> s3://${bucketName}/${s3Key} (${(stat.size / 1024).toFixed(1)} KB)...`);

        await s3Client.send(
          new PutObjectCommand({
            Bucket: bucketName,
            Key: s3Key,
            Body: fileContent,
            ContentType: getMimeType(file),
          })
        );

        console.log(`✓ Uploaded: ${file}`);
        successCount++;
      } catch (err) {
        console.error(`✗ Failed to upload ${file}:`, err.message);
        failCount++;
      }
    }
  }

  console.log("\n==============================");
  console.log("Migration Summary:");
  console.log(`Total Files Checked: ${files.length}`);
  console.log(`Successfully Uploaded: ${successCount}`);
  console.log(`Failed: ${failCount}`);
  console.log("Note: Local files in backend/uploads have been preserved safely.");
  console.log("==============================\n");
}

migrateImages();

