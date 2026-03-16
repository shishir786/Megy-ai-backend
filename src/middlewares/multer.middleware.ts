import crypto from "crypto";
import fs from "fs";
import multer, { StorageEngine } from "multer";
import path from "path";
import { Request } from "express";

const storage: StorageEngine = multer.diskStorage({
  destination: function (_req: Request, _file: Express.Multer.File, cb) {
    // Ensure temp directory exists (use absolute path to avoid cwd issues)
    const tempDir = path.join(process.cwd(), "public", "temp");
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    cb(null, tempDir);
  },
  filename: function (_req: Request, file: Express.Multer.File, cb) {
    // Generate unique filename to avoid conflicts
    const ext = path.extname(file.originalname);
    const randomString = crypto.randomBytes(16).toString("hex");
    const timestamp = Date.now();
    const uniqueFilename = `temp_${timestamp}_${randomString}${ext}`;
    cb(null, uniqueFilename);
  },
});

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit for images and documents
  },
  fileFilter: function (_req: Request, file: Express.Multer.File, cb) {
    // Accept images and videos
    const allowedTypes =
      /jpeg|jpg|png|gif|bmp|webp|svg|heic|heif|mp4|avi|mov|wmv|flv|webm|mkv/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase(),
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only image and video files are allowed!"));
    }
  },
});

// Separate video upload middleware with higher file size limit
export const videoUpload = multer({
  storage: storage,
  limits: {
    fileSize: 200 * 1024 * 1024, // 200MB limit for videos
  },
  fileFilter: function (_req: Request, file: Express.Multer.File, cb) {
    // Accept only video files
    const videoTypes = /mp4|avi|mov|wmv|flv|webm|mkv|m4v|3gp/;
    const extname = videoTypes.test(
      path.extname(file.originalname).toLowerCase(),
    );
    const mimetype = videoTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only video files are allowed for this upload!"));
    }
  },
});
