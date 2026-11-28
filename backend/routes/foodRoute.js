import express from "express";
import multer from "multer";
import adminAuth from "../middleware/adminAuth.js";
import { addFood, listFood, removeFood } from "../controllers/foodController.js";

const foodRouter = express.Router();

// Use memoryStorage for Lambda and S3 upload compatibility
// Multer memoryStorage provides file.buffer directly without disk write
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB maximum file size
  },
});

foodRouter.get("/list", listFood);
foodRouter.post("/add", adminAuth, upload.single("image"), addFood);
foodRouter.post("/remove", adminAuth, removeFood);

export default foodRouter;
