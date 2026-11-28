import foodModel from "../models/foodModels.js";
import fs from "fs";
import path from "path";
import { uploadToS3, deleteFromS3, getS3Bucket } from "../config/s3.js";

// List all food items
const listFood = async (req, res) => {
  try {
    const foods = await foodModel.find({});
    res.json({ success: true, data: foods });
  } catch (error) {
    console.error("List food error:", error);
    res.json({ success: false, message: "Error" });
  }
};

// Add new food item
const addFood = async (req, res) => {
  try {
    if (!req.file) {
      return res.json({ success: false, message: "Image file is required" });
    }

    const originalName = req.file.originalname.replace(/\s+/g, "_");
    const image_filename = `${Date.now()}_${originalName}`;

    // If S3 bucket is configured, upload to S3; otherwise fallback to local uploads folder (for offline local development)
    const bucket = getS3Bucket();
    if (bucket) {
      await uploadToS3(req.file.buffer, image_filename, req.file.mimetype);
    } else {
      const uploadsDir = path.resolve("uploads");
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadsDir, image_filename), req.file.buffer);
    }

    const food = new foodModel({
      name: req.body.name,
      description: req.body.description,
      price: Number(req.body.price),
      category: req.body.category,
      image: image_filename,
    });

    await food.save();
    res.json({ success: true, message: "Food Added", image: image_filename });
  } catch (error) {
    console.error("Add food error:", error);
    res.json({ success: false, message: "Error adding food" });
  }
};

// Remove food item
const removeFood = async (req, res) => {
  try {
    const food = await foodModel.findById(req.body.id);

    if (!food) {
      return res.json({ success: false, message: "Food not found" });
    }

    // 1. Delete from S3 if configured
    const bucket = getS3Bucket();
    if (bucket) {
      await deleteFromS3(food.image);
    }

    // 2. Also attempt local delete if exists locally (backward compatibility)
    const localPath = path.resolve(`uploads/${food.image}`);
    if (fs.existsSync(localPath)) {
      fs.unlink(localPath, (err) => {
        if (err) console.log("Local image delete notice:", err.message);
      });
    }

    // 3. Delete from MongoDB
    await foodModel.findByIdAndDelete(req.body.id);

    res.json({ success: true, message: "Food Removed" });
  } catch (error) {
    console.error("Remove food error:", error);
    res.json({ success: false, message: "Error" });
  }
};

export { addFood, listFood, removeFood };
