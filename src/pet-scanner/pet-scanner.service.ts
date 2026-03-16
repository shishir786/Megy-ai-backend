import axios from "axios";
import { PetScan } from "./schema/pet-scan.model.js";
import { NatalChart } from "../horoscope/schema/natal-chart.model.js";
import fs from "fs/promises";
import path from "path";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_VISION_API_URL =
  "https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent";

interface AnalyzePetInput {
  userId: string;
  imageBase64: string;
  petName?: string;
  language: "English" | "German" | "Slovenian";
}

export class PetScannerService {
  // Analyze pet compatibility with user's horoscope
  async analyzePet(input: AnalyzePetInput): Promise<any> {
    // Get user's natal chart
    const natalChart = await NatalChart.findOne({ userId: input.userId });
    if (!natalChart) {
      throw new Error(
        "Natal chart not found. Please generate your horoscope first.",
      );
    }

    // Prepare context about user's horoscope
    const userContext = `
User's Astrological Profile:
- Sun Sign: ${natalChart.sunSign?.sign}
- Moon Sign: ${natalChart.moonSign?.sign}
- Ascendant: ${natalChart.ascendant?.sign}
- Key Elements: Fire ${natalChart.elements?.fire || 0}, Earth ${natalChart.elements?.earth || 0}, Air ${natalChart.elements?.air || 0}, Water ${natalChart.elements?.water || 0}
`;

    const languageInstruction =
      input.language === "German"
        ? "Antworten Sie auf Deutsch."
        : input.language === "Slovenian"
          ? "Odgovorite v slovenščini."
          : "Respond in English.";

    const prompt = `${languageInstruction}

Analyze this pet image and provide astrological compatibility analysis with the user's horoscope profile.

${userContext}

Based on the pet's appearance, energy, and characteristics visible in the image, provide:
1. Pet type (dog, cat, etc.)
2. Estimated zodiac sign that best matches this pet's energy
3. Compatibility score (0-100) with the user's astrological profile
4. Compatibility verdict: MUST be exactly one of these English values: "excellent" (80-100), "good" (60-79), "neutral" (40-59), or "challenging" (0-39)
5. Detailed compatibility description (use the requested language)
6. 3-5 key personality traits of this pet (use the requested language)
7. Specific advice for the user on caring for this pet based on astrological compatibility (use the requested language)

IMPORTANT: The "verdict" field MUST be in English (excellent/good/neutral/challenging), but all text descriptions should be in ${input.language}.

Return ONLY valid JSON (no markdown, no code fences):
{
  "petType": "",
  "petHoroscope": {
    "sunSign": "",
    "traits": [""],
    "compatibility": "",
    "advice": ""
  },
  "compatibility": {
    "score": 0,
    "verdict": "",
    "description": ""
  }
}`;

    try {
      const response = await axios.post(
        `${GEMINI_VISION_API_URL}?key=${GEMINI_API_KEY}`,
        {
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: "image/jpeg",
                    data: input.imageBase64,
                  },
                },
              ],
            },
          ],
        },
        {
          headers: { "Content-Type": "application/json" },
        },
      );

      const rawText =
        response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

      // Clean up response
      let cleanedText = rawText
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/gi, "")
        .trim();

      const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanedText = jsonMatch[0];
      }

      const analysisData = JSON.parse(cleanedText);

      // Validate and ensure all required fields are present
      if (!analysisData.petType) {
        throw new Error("API response missing petType");
      }
      if (
        !analysisData.compatibility ||
        !analysisData.compatibility.verdict ||
        !analysisData.compatibility.description
      ) {
        throw new Error("API response missing compatibility data");
      }
      if (!analysisData.petHoroscope) {
        throw new Error("API response missing petHoroscope data");
      }

      // Ensure petHoroscope has all required fields
      const petHoroscope = {
        sunSign: analysisData.petHoroscope.sunSign || "Unknown",
        traits: analysisData.petHoroscope.traits || [],
        compatibility:
          analysisData.petHoroscope.compatibility ||
          "This pet brings unique energy to your life.",
        advice:
          analysisData.petHoroscope.advice ||
          "Embrace the connection with your pet.",
      };

      if (
        !petHoroscope.sunSign ||
        !petHoroscope.compatibility ||
        !petHoroscope.advice
      ) {
        console.error("Missing required petHoroscope fields:", {
          received: analysisData.petHoroscope,
          processed: petHoroscope,
        });
        throw new Error(
          "API response missing required petHoroscope fields: sunSign, compatibility, or advice",
        );
      }

      // Save compatibility score must be valid
      const compatibility = {
        score: analysisData.compatibility.score || 50,
        verdict: analysisData.compatibility.verdict,
        description: analysisData.compatibility.description,
      };

      // Save pet image to public folder
      const imageBuffer = Buffer.from(input.imageBase64, "base64");
      const timestamp = Date.now();
      const imageName = `pet_${input.userId}_${timestamp}.jpg`;
      const imagePath = path.join(process.cwd(), "public", "images", imageName);

      await fs.writeFile(imagePath, imageBuffer);

      // Save to database
      const petScan = await PetScan.create({
        userId: input.userId,
        petImageUrl: `/images/${imageName}`,
        petType: analysisData.petType,
        petName: input.petName,
        compatibility,
        petHoroscope,
        language: input.language,
      });

      return petScan;
    } catch (error: any) {
      console.error("Pet analysis error:", {
        message: error.message,
        apiResponse: error.response?.data,
        axiosError: error.isAxiosError,
      });

      if (error.message.includes("API response missing")) {
        throw new Error(error.message);
      }

      throw new Error(
        error?.response?.data?.error?.message ||
          error.message ||
          "Failed to analyze pet image",
      );
    }
  }

  // Get pet scan by ID
  async getPetScan(scanId: string, userId: string): Promise<any> {
    const scan = await PetScan.findOne({ _id: scanId, userId });
    if (!scan) {
      throw new Error("Pet scan not found");
    }
    return scan;
  }

  // Get all pet scans for a user with pagination
  async getUserPetScans(
    userId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{
    entries: any[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      pages: number;
      hasNextPage: boolean;
      hasPreviousPage: boolean;
      nextPage: number | null;
      previousPage: number | null;
    };
  }> {
    const skip = (page - 1) * limit;

    const [entries, total] = await Promise.all([
      PetScan.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit),
      PetScan.countDocuments({ userId }),
    ]);

    const pages = Math.ceil(total / limit);
    const hasNextPage = page < pages;
    const hasPreviousPage = page > 1;

    return {
      entries,
      pagination: {
        total,
        page,
        limit,
        pages,
        hasNextPage,
        hasPreviousPage,
        nextPage: hasNextPage ? page + 1 : null,
        previousPage: hasPreviousPage ? page - 1 : null,
      },
    };
  }

  // Delete pet scan
  async deletePetScan(scanId: string, userId: string): Promise<void> {
    const scan = await PetScan.findOne({ _id: scanId, userId });
    if (!scan) {
      throw new Error("Pet scan not found");
    }

    // Delete image file
    try {
      const imagePath = path.join(process.cwd(), "public", scan.petImageUrl);
      await fs.unlink(imagePath);
    } catch (error) {
      console.error("Failed to delete pet image:", error);
    }

    // Delete share image if exists
    if (scan.shareImageUrl) {
      try {
        const shareImagePath = path.join(
          process.cwd(),
          "public",
          scan.shareImageUrl,
        );
        await fs.unlink(shareImagePath);
      } catch (error) {
        console.error("Failed to delete share image:", error);
      }
    }

    await PetScan.deleteOne({ _id: scanId });
  }
}
