import { Router } from "express";
import {
  analyzePet,
  generateShareImage,
  getPetScan,
  getUserPetScans,
  deletePetScan,
} from "./pet-scanner.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router: Router = Router();

// Analyze pet image
router.post("/analyze", verifyJWT, upload.single("petImage"), analyzePet);

// Generate shareable image for pet scan
router.post("/share/:scanId", verifyJWT, generateShareImage);

// Get all pet scans for user (must be before :scanId)
router.get("/", verifyJWT, getUserPetScans);

// Get specific pet scan
router.get("/:scanId", verifyJWT, getPetScan);

// Delete pet scan
router.delete("/:scanId", verifyJWT, deletePetScan);

export default router;
