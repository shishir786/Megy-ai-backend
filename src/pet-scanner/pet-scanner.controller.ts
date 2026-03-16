import { Request, Response } from "express";
import { PetScannerService } from "./pet-scanner.service.js";
import { ImageGenerationService } from "./image-generation.service.js";
import { IUser } from "../users/schema/user.interface.js";
import fs from "fs/promises";

const petScannerService = new PetScannerService();
const imageGenerationService = new ImageGenerationService();

// Analyze pet image and generate compatibility report
export const analyzePet = async (req: Request, res: Response) => {
  let tempFilePath: string | undefined;

  try {
    const user = req.user as IUser;
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { petName } = req.body;

    // Check if file is uploaded
    if (!req.file) {
      return res.status(400).json({ error: "No image file provided" });
    }

    tempFilePath = req.file.path;

    // Read file from disk and convert to base64
    const fileBuffer = await fs.readFile(req.file.path);
    const imageBase64 = fileBuffer.toString("base64");

    // Clean up temp file after reading
    try {
      await fs.unlink(req.file.path);
      tempFilePath = undefined;
    } catch (error) {
      console.error("Failed to delete temp file:", error);
    }

    // Analyze the pet
    const analysis = await petScannerService.analyzePet({
      userId: user._id.toString(),
      imageBase64,
      petName,
      language: user.language || "English",
    });

    res.status(200).json({
      success: true,
      data: {
        scanId: analysis._id,
        petType: analysis.petType,
        petName: analysis.petName,
        compatibility: analysis.compatibility,
        petHoroscope: analysis.petHoroscope,
        petImageUrl: analysis.petImageUrl,
      },
    });
    return;
  } catch (error: any) {
    console.error("Pet analysis error:", error);

    // Clean up temp file if it still exists
    if (tempFilePath) {
      try {
        await fs.unlink(tempFilePath);
      } catch (cleanupError) {
        console.error("Failed to cleanup temp file:", cleanupError);
      }
    }

    res.status(500).json({
      error: error.message || "Failed to analyze pet image",
    });
    return;
  }
};

// Generate shareable image from pet scan
export const generateShareImage = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { scanId } = req.params;
    const language =
      (req.body?.language as "English" | "German" | "Slovenian") ||
      user.language ||
      "English";

    if (!scanId) {
      return res.status(400).json({ error: "Scan ID is required" });
    }

    // Get the pet scan
    const petScan = await petScannerService.getPetScan(
      scanId,
      user._id.toString(),
    );

    if (!petScan) {
      return res.status(404).json({ error: "Pet scan not found" });
    }

    if (!petScan.petImageUrl) {
      console.warn("Pet scan missing petImageUrl:", {
        scanId,
        userId: user._id,
      });
      return res
        .status(400)
        .json({ error: "Pet image URL not found in scan data" });
    }

    console.log("Generating share image for:", {
      scanId,
      petImageUrl: petScan.petImageUrl,
      language,
    });

    // Generate share image
    const shareImageUrl = await imageGenerationService.generateShareImage({
      petImagePath: petScan.petImageUrl,
      petName: petScan.petName || "Your Pet",
      petType: petScan.petType,
      horoscopeText:
        petScan.compatibility?.description ||
        petScan.petHoroscope?.compatibility ||
        "Your pet brings joy and harmony to your life.",
      language: language as "English" | "German" | "Slovenian",
      userId: user._id.toString(),
    });

    // Update pet scan with share image URL
    petScan.shareImageUrl = shareImageUrl;
    await petScan.save();

    console.log("✓ Share image generated successfully:", shareImageUrl);

    res.status(200).json({
      shareImageUrl,
    });
    return;
  } catch (error: any) {
    console.error("Share image generation error:", error);
    res.status(500).json({
      error: error.message || "Failed to generate share image",
    });
    return;
  }
};

// Get pet scan by ID
export const getPetScan = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { scanId } = req.params;

    const petScan = await petScannerService.getPetScan(
      scanId,
      user._id.toString(),
    );

    res.status(200).json({
      success: true,
      data: petScan,
    });
    return;
  } catch (error: any) {
    console.error("Get pet scan error:", error);
    res.status(404).json({
      error: error.message || "Pet scan not found",
    });
    return;
  }
};

// Get all pet scans for user
export const getUserPetScans = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit as string) || 10, 1),
      100,
    );

    const result = await petScannerService.getUserPetScans(
      user._id.toString(),
      page,
      limit,
    );

    res.status(200).json({
      success: true,
      count: result.entries.length,
      data: result.entries,
      pagination: result.pagination,
    });
    return;
  } catch (error: any) {
    console.error("Get user pet scans error:", error);
    res.status(500).json({
      error: error.message || "Failed to fetch pet scans",
    });
    return;
  }
};

// Delete pet scan
export const deletePetScan = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { scanId } = req.params;

    await petScannerService.deletePetScan(scanId, user._id.toString());

    res.status(200).json({
      success: true,
      message: "Pet scan deleted successfully",
    });
    return;
  } catch (error: any) {
    console.error("Delete pet scan error:", error);
    res.status(500).json({
      error: error.message || "Failed to delete pet scan",
    });
    return;
  }
};
