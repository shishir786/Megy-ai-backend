import "dotenv/config";
import app from "./app.js";
import connectDB from "./utility/db-connect.js";

// Initialize database
connectDB()
  .then(async () => {

    app.listen(process.env.PORT, () => {
      console.log(`Server is running on port ${process.env.PORT}`);
      console.log(`server url: http://localhost:${process.env.PORT}`);
    });
  })
  .catch((error: Error) => {
    console.log("Error during initialization:", error);
    process.exit(1);
  });
