import axios from "axios";
import { PetScan } from "./schema/pet-scan.model.js";
import { NatalChart } from "../horoscope/schema/natal-chart.model.js";
import fs from "fs/promises";
import path from "path";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_VISION_API_URL =
  "https://generativelanguage.googleapis.com/v1/models/gemini-2.5-pro:generateContent";

const PET_SCAN_SYSTEM_INSTRUCTION = `ROLE: You are Megy AI, a mystical advisor with deep emotional intelligence.

STRICT RULES:
- Write one cohesive spiritual paragraph, not a list.
- Do not describe photo composition; interpret the animal's soul-energy.
- Keep tone warm, personal, and professional.
- Avoid generic phrasing; ground insight in emotional direction and practical spiritual advice.
- Ensure complete sentences with natural flow.`;

interface AnalyzePetInput {
  userId: string;
  imageBase64: string;
  petName?: string;
  language: "English" | "German" | "Slovenian";
}

export class PetScannerService {
  private async requestGeminiPetAnalysis(
    prompt: string,
    imageBase64: string,
    temperature: number,
  ): Promise<string> {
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
                  data: imageBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature,
          topP: 0.9,
          topK: 40,
          maxOutputTokens: 1200,
        },
      },
      {
        headers: { "Content-Type": "application/json" },
      },
    );

    return response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  }

  private async repairMalformedJsonWithAI(
    malformedText: string,
  ): Promise<string> {
    const repairPrompt = `You are a strict JSON repair engine.

Your task: convert the malformed content into ONE valid JSON object.
Return ONLY JSON with this exact shape and keys:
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
    "verdict": "excellent|good|neutral|challenging",
    "description": ""
  }
}

Rules:
- Keep original meaning as much as possible.
- Ensure valid escaping and closed strings.
- No markdown, no comments, no explanations.

Malformed content:
${malformedText}`;

    const response = await axios.post(
      `${GEMINI_VISION_API_URL}?key=${GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: repairPrompt }] }],
        generationConfig: {
          temperature: 0,
          topP: 0.9,
          topK: 40,
          maxOutputTokens: 900,
        },
      },
      {
        headers: { "Content-Type": "application/json" },
      },
    );

    return response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  }

  private extractFirstBalancedJsonObject(text: string): string | null {
    const source = text || "";
    const start = source.indexOf("{");
    if (start === -1) return null;

    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let index = start; index < source.length; index++) {
      const char = source[index];

      if (inString) {
        if (escaped) {
          escaped = false;
          continue;
        }
        if (char === "\\") {
          escaped = true;
          continue;
        }
        if (char === '"') {
          inString = false;
        }
        continue;
      }

      if (char === '"') {
        inString = true;
        continue;
      }

      if (char === "{") {
        depth += 1;
      } else if (char === "}") {
        depth -= 1;
        if (depth === 0) {
          return source.slice(start, index + 1);
        }
      }
    }

    return null;
  }

  private parseGeminiJsonResponse(rawText: string): any {
    const strippedText = (rawText || "")
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/gi, "")
      .replace(/^\uFEFF/, "")
      .trim();

    const parseAttempts: string[] = [];

    if (strippedText) {
      parseAttempts.push(strippedText);
    }

    const greedyMatch = strippedText.match(/\{[\s\S]*\}/);
    if (greedyMatch?.[0]) {
      parseAttempts.push(greedyMatch[0].trim());
    }

    const firstBrace = strippedText.indexOf("{");
    const lastBrace = strippedText.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      parseAttempts.push(strippedText.slice(firstBrace, lastBrace + 1).trim());
    }

    const balancedObject = this.extractFirstBalancedJsonObject(strippedText);
    if (balancedObject) {
      parseAttempts.push(balancedObject.trim());
    }

    const uniqueAttempts = [...new Set(parseAttempts)];
    let lastError: Error | null = null;

    for (const candidate of uniqueAttempts) {
      try {
        return JSON.parse(candidate);
      } catch (error: any) {
        lastError = error;
      }
    }

    throw new Error(
      `Invalid JSON returned by AI${lastError?.message ? `: ${lastError.message}` : ""}`,
    );
  }

  private normalizeParagraph(text: string): string {
    const cleaned = (text || "")
      .replace(/\bCard\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/\bKarta\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/\bKarte\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/(^|\n)\s*[-*•]\s+/g, "$1")
      .replace(/(^|\n)\s*\d+[\.)]\s+/g, "$1")
      .replace(/\n+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();

    if (!cleaned) {
      return "";
    }

    return /[.!?…]$/.test(cleaned) ? cleaned : `${cleaned}.`;
  }

  private clampCompatibilityScore(score: any): number {
    const value = Number(score);
    if (!Number.isFinite(value)) {
      return 50;
    }
    return Math.max(0, Math.min(100, Math.round(value)));
  }

  private normalizeVerdict(
    verdict: any,
    score: number,
  ): "excellent" | "good" | "neutral" | "challenging" {
    const normalized = String(verdict || "")
      .trim()
      .toLowerCase();

    if (
      normalized === "excellent" ||
      normalized === "good" ||
      normalized === "neutral" ||
      normalized === "challenging"
    ) {
      return normalized;
    }

    if (score >= 80) return "excellent";
    if (score >= 60) return "good";
    if (score >= 40) return "neutral";
    return "challenging";
  }

  private buildDeterministicFallbackAnalysis(
    language: AnalyzePetInput["language"],
  ) {
    const defaults = {
      English: {
        compatibility:
          "Your pet's energy is gentle but sensitive, and this bond grows stronger through consistent emotional presence.",
        advice:
          "Create a calm routine, respond with patience, and reinforce trust through daily affection and clear boundaries.",
      },
      German: {
        compatibility:
          "Die Energie Ihres Tieres ist feinfühlig und zugleich stabil; diese Verbindung vertieft sich durch verlässliche emotionale Präsenz.",
        advice:
          "Schaffen Sie einen ruhigen Alltag, reagieren Sie geduldig und stärken Sie das Vertrauen durch tägliche Zuwendung und klare Grenzen.",
      },
      Slovenian: {
        compatibility:
          "Energija vašega ljubljenčka je nežna, a občutljiva, ta vez pa se krepi skozi dosledno čustveno prisotnost.",
        advice:
          "Vzpostavite mirno rutino, odzivajte se potrpežljivo in gradite zaupanje z vsakodnevno toplino ter jasnimi mejami.",
      },
    } as const;

    const base = defaults[language] || defaults.English;

    return {
      petType: "pet",
      petHoroscope: {
        sunSign: "Unknown",
        traits: [],
        compatibility: base.compatibility,
        advice: base.advice,
      },
      compatibility: {
        score: 50,
        verdict: "neutral" as const,
        description: base.compatibility,
      },
    };
  }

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
        ? "Antworten Sie auf Deutsch in natürlicher, professioneller Sprache."
        : input.language === "Slovenian"
          ? "Odgovorite v slovenščini v naravnem, profesionalnem in tekočem jeziku."
          : "Respond in polished, professional English.";

    const prompt = `${languageInstruction}

  SYSTEM INSTRUCTIONS:
  ${PET_SCAN_SYSTEM_INSTRUCTION}

Analyze this pet image and provide astrological compatibility analysis with the user's horoscope profile.

${userContext}

System storytelling requirements:
- Write like a real spiritual reader, not a checklist generator.
- Use cohesive narrative synthesis: connect the pet's energy, the user's chart, current emotional dynamic, and near-future trajectory.
- The interpretation must be engaging and read as one fluid story.
- No bullet points, no numbered lists, and no headers in any narrative text fields.
- All narrative fields must be complete sentences with no cut-offs.

Based on the pet's appearance, energy, and characteristics visible in the image, provide:
- Pet type (dog, cat, etc.)
- Estimated zodiac sign that best matches this pet's energy
- Compatibility score (0-100) with the user's astrological profile
- Compatibility verdict: MUST be exactly one of these English values: "excellent" (80-100), "good" (60-79), "neutral" (40-59), or "challenging" (0-39)
- Detailed compatibility story in one cohesive paragraph (use the requested language)
- 3-5 key personality traits of this pet (use the requested language)
- Specific advice in one cohesive paragraph (use the requested language)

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
      const strictJsonPrompt = `${prompt}

CRITICAL JSON COMPLIANCE RULES:
- Output exactly one JSON object and nothing else.
- Ensure every string is properly closed and escaped.
- Do not include any unescaped double quotes inside string values.
- Avoid markdown, code fences, comments, and trailing commas.
- Keep all required fields present even if values are approximate.`;

      const parseAttempts = [
        { promptText: prompt, temperature: 0.7 },
        { promptText: strictJsonPrompt, temperature: 0.2 },
      ];

      let analysisData: any = null;
      let lastParseError: Error | null = null;
      const rawOutputs: string[] = [];
      let recoveredAfterRetry = false;

      for (let index = 0; index < parseAttempts.length; index++) {
        const attempt = parseAttempts[index];
        const rawText = await this.requestGeminiPetAnalysis(
          attempt.promptText,
          input.imageBase64,
          attempt.temperature,
        );
        rawOutputs.push(rawText);

        try {
          analysisData = this.parseGeminiJsonResponse(rawText);
          if (index > 0) {
            recoveredAfterRetry = true;
          }
          break;
        } catch (parseError: any) {
          lastParseError = parseError;
        }
      }

      if (analysisData && recoveredAfterRetry) {
        console.info("Pet analysis recovered after JSON retry", {
          previousError: lastParseError?.message,
        });
      }

      if (!analysisData) {
        for (let index = rawOutputs.length - 1; index >= 0; index--) {
          const rawOutput = rawOutputs[index];
          if (!rawOutput?.trim()) {
            continue;
          }

          try {
            const repaired = await this.repairMalformedJsonWithAI(rawOutput);
            analysisData = this.parseGeminiJsonResponse(repaired);
            console.info("Pet analysis recovered via JSON repair");
            break;
          } catch (repairError: any) {
            lastParseError = repairError;
          }
        }
      }

      if (!analysisData) {
        console.warn("Pet analysis falling back to deterministic response", {
          reason: lastParseError?.message,
        });
        analysisData = this.buildDeterministicFallbackAnalysis(input.language);
      }

      analysisData = analysisData || {};
      analysisData.petHoroscope = analysisData.petHoroscope || {};
      analysisData.compatibility = analysisData.compatibility || {};

      const fallbackAnalysis = this.buildDeterministicFallbackAnalysis(
        input.language,
      );

      const resolvedPetType =
        analysisData.petType || fallbackAnalysis.petType || "pet";

      // Ensure petHoroscope has all required fields
      const petHoroscope = {
        sunSign:
          analysisData.petHoroscope.sunSign ||
          fallbackAnalysis.petHoroscope.sunSign ||
          "Unknown",
        traits: Array.isArray(analysisData.petHoroscope.traits)
          ? analysisData.petHoroscope.traits
          : [],
        compatibility: this.normalizeParagraph(
          analysisData.petHoroscope.compatibility ||
            analysisData.compatibility.description ||
            fallbackAnalysis.petHoroscope.compatibility ||
            "This pet brings unique energy to your life.",
        ),
        advice: this.normalizeParagraph(
          analysisData.petHoroscope.advice ||
            fallbackAnalysis.petHoroscope.advice ||
            "Embrace the connection with your pet.",
        ),
      };

      // Save compatibility score must be valid
      const clampedScore = this.clampCompatibilityScore(
        analysisData.compatibility.score,
      );
      const compatibility = {
        score: clampedScore,
        verdict: this.normalizeVerdict(
          analysisData.compatibility.verdict,
          clampedScore,
        ),
        description: this.normalizeParagraph(
          analysisData.compatibility.description ||
            petHoroscope.compatibility ||
            petHoroscope.advice ||
            fallbackAnalysis.compatibility.description,
        ),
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
        petType: resolvedPetType,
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
