import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { UploadedFile } from "./dto/utility.dto.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get the root directory (go up from src/utility to root)
const rootDir = path.resolve(__dirname, "../..");

class FileHandler {
  // Ensure directories exist
  private ensureDirectoryExists(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  // Generate random filename
  generateRandomFilename(extension: string): string {
    const randomString = crypto.randomBytes(16).toString("hex");
    const timestamp = Date.now();
    return `${timestamp}_${randomString}${extension}`;
  }

  // Move file from temp to permanent storage (using copy + delete for safety)
  async moveFile(
    tempFilePath: string,
    fileType: "image" | "video" = "image",
  ): Promise<UploadedFile | null> {
    try {
      if (!tempFilePath || !fs.existsSync(tempFilePath)) {
        return null;
      }

      // Determine destination folder based on file type
      const destinationFolder = fileType === "video" ? "videos" : "images";
      const destinationDir = path.join(rootDir, "public", destinationFolder);

      // Ensure destination folder exists
      this.ensureDirectoryExists(destinationDir);

      // Get file extension from temp file
      const ext = path.extname(tempFilePath);

      // Generate completely random filename
      const randomFileName = this.generateRandomFilename(ext);
      const destinationPath = path.join(destinationDir, randomFileName);

      // Copy file from temp to destination (safer than rename)
      fs.copyFileSync(tempFilePath, destinationPath);

      // Delete the temp file after successful copy
      fs.unlinkSync(tempFilePath);

      // Return the URL path (relative to public folder)
      const relativePath = `/${destinationFolder}/${randomFileName}`;

      return {
        url: relativePath,
        path: destinationPath,
        filename: randomFileName,
      };
    } catch (error) {
      console.error("File move error:", error);
      // Clean up temp file if it exists
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
      return null;
    }
  }

  // Delete file from storage
  async deleteFile(filePath: string): Promise<boolean> {
    try {
      if (!filePath) return false;

      // Convert URL path to absolute file path
      const fullPath = filePath.startsWith("/")
        ? path.join(rootDir, "public", filePath)
        : filePath;

      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        return true;
      }
      return false;
    } catch (error) {
      console.error("File delete error:", error);
      return false;
    }
  }

  // Get file type from mimetype
  getFileType(mimetype: string | null): "image" | "video" {
    if (!mimetype) return "image";

    if (mimetype.startsWith("video/")) {
      return "video";
    } else if (mimetype.startsWith("image/")) {
      return "image";
    }

    return "image"; // default
  }

  // Upload file (move from temp to permanent storage)
  async uploadFile(
    localFilePath: string,
    mimetype: string | null = null,
  ): Promise<UploadedFile | null> {
    try {
      if (!localFilePath) return null;

      const fileType = this.getFileType(mimetype);
      const result = await this.moveFile(localFilePath, fileType);

      if (!result) {
        throw new Error("File upload failed");
      }

      return result;
    } catch (error) {
      console.error("Upload error:", error);
      // Clean up temp file on error
      if (fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath);
      }
      return null;
    }
  }
}

export default new FileHandler();
