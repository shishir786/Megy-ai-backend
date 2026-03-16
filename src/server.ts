import "dotenv/config";
import app from "./app.js";
import connectDB from "./utility/db-connect.js";
import fs from "fs/promises";
import path from "path";

// Ensure necessary directories exist
async function initializeDirectories() {
  try {
    const directories = [
      path.join(process.cwd(), "public"),
      path.join(process.cwd(), "public/images"),
      path.join(process.cwd(), "public/images"),
      path.join(process.cwd(), "public/cards"),
      path.join(process.cwd(), "public/videos"),
      path.join(process.cwd(), "public/payment"),
      path.join(process.cwd(), "public/temp"),
    ];

    for (const dir of directories) {
      try {
        await fs.mkdir(dir, { recursive: true });
      } catch (error) {
        console.error(`Failed to create directory ${dir}:`, error);
      }
    }
    console.log("✓ Directory initialization completed");
  } catch (error) {
    console.error("Failed to initialize directories:", error);
  }
}

// Initialize database
connectDB()
  .then(async () => {
    // Initialize directories
    await initializeDirectories();

    app.listen(process.env.PORT, () => {
      console.log(`Server is running on port ${process.env.PORT}`);
      console.log(`server url: http://localhost:${process.env.PORT}`);
    });
  })
  .catch((error: Error) => {
    console.log("Error during initialization:", error);
    process.exit(1);
  });
