import axios from "axios";
import { PetScan } from "./schema/pet-scan.model.js";
import { NatalChart } from "../horoscope/schema/natal-chart.model.js";
import fs from "fs/promises";
import path from "path";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_VISION_API_URL =
  "https://generativelanguage.googleapis.com/v1/models/gemini-2.5-pro:generateContent";

type SupportedLanguage = "English" | "German" | "Slovenian";

interface AnalyzePetInput {
  userId: string;
  imageBase64: string;
  petName?: string;
  language: "English" | "German" | "Slovenian";
}

// Language-specific system instructions
const getSystemInstruction = (language: SupportedLanguage): string => {
  const instructions = {
    English: `ROLE: You are Megy AI, a world-class mystical pet psychic with profound emotional intelligence.

STRICT RULES:
- Write ONE cohesive spiritual paragraph interpreting the animal's soul-energy.
- Do NOT describe photo composition; interpret what the animal's spirit reveals.
- Keep tone warm, personal, professional, and deeply insightful.
- Avoid generic phrasing; ground every insight in emotional direction and practical spiritual guidance.
- Ensure complete, flowing sentences with natural rhythm.
- Speak directly to the user about what this pet brings to their life.
- No bullet points, lists, or numbered items anywhere in any narrative text.
- All advice must be actionable and spiritually aligned.`,
    German: `ROLLE: Du bist Megy AI, ein weltklasse mystischer Haustierpsychiker mit profunder emotionaler Intelligenz.

STRIKTE REGELN:
- Schreibe EINEN kohärenten spirituellen Absatz, der die Seelenenergie des Tieres interpretiert.
- Beschreibe NICHT die Fotokomposition; interpretiere, was der Geist des Tieres offenbart.
- Halte den Ton warm, persönlich, professionell und zutiefst einsichtsvoll.
- Vermeide generische Phrasen; verankere jeden Gedanken in emotionaler Richtung und praktischer spiritueller Anleitung.
- Stelle sicher, dass die Sätze vollständig und fließend mit natürlichem Rhythmus sind.
- Sprich direkt zum Nutzer über das, was dieses Tier in sein Leben bringt.
- Keine Punkte, Listen oder nummerierten Elemente irgendwo im Text.
- Alle Ratschläge müssen umsetzbar und spirituell ausgerichtet sein.`,
    Slovenian: `VLOGA: Ti si Megy AI, svetovni razreda mističen psihik hišnih živali s profundno čustveno inteligenco.

STROGA PRAVILA:
- Napiši ENAEN kohereuten duhovni odstavek, ki interpretira energijo duše živali.
- NE OPISUJ sestave fotografije; interpretiraj, kaj razkriva duh živali.
- Ohranjaj topel, oseben, profesionalen in globoko pronicljiv ton.
- Izogni se splošnim frazam; vsak vpogled preukladi v čustveno smer in praktično duhovni vodnik.
- Zagotovi polne, tekoče stavke z naravnim tempom.
- Neposredno nagovori uporabnika o tem, kaj ta živali prinaša v njegovo življenje.
- Nobenih točk, seznamov ali oštevilčenih elementov nikjer v besedilu.
- Vsi nasveti morajo biti izvedljivi in duhovnorealizirani.`,
  };

  return instructions[language];
};

export class PetScannerService {
  private static normalizeLanguage(language?: string): SupportedLanguage {
    const normalized = language?.trim().toLowerCase();

    if (normalized === "german") {
      return "German";
    }

    if (normalized === "slovenian") {
      return "Slovenian";
    }

    return "English";
  }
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

  private buildDeterministicFallbackAnalysis(language: SupportedLanguage) {
    const defaults = {
      English: {
        compatibility:
          "Your pet's energy is gentle but sensitive, and this bond grows stronger through consistent emotional presence. They reflect your inner peace and encourage you to trust the natural rhythm of life.",
        advice:
          "Create a calm routine, respond with patience, and reinforce trust through daily affection and clear boundaries. Honor the quiet wisdom your pet brings.",
      },
      German: {
        compatibility:
          "Die Energie deines Haustieres ist sanft aber empfindlich, und diese Bindung wächst durch beständige emotionale Präsenz. Es spiegelt deinen inneren Frieden und ermutigt dich, dem natürlichen Rhythmus des Lebens zu vertrauen.",
        advice:
          "Schaffe eine ruhige Routine, reagiere mit Geduld und stärke das Vertrauen durch tägliche Zuneigung und klare Grenzen. Ehre die stille Weisheit, die dein Haustier bringt.",
      },
      Slovenian: {
        compatibility:
          "Energija tvojega ljubljenčka je nežna, a občutljiva, in ta vez se krepi skozi dosledno čustveno prisotnost. Odraža tvoj notranji mir in te spodbuja, da zaupašti naravnemu ritmu življenja.",
        advice:
          "Vzpostavi mirno rutino, odzivaj se s potrpežljivostjo in gradite zaupanje z vsakodnevno toplino in jasnimi mejami. Spoštuj tiho modrost, ki jo prinaša tvoj ljubljenček.",
      },
    } as const;

    const base = defaults[language] || defaults.English;

    return {
      petType:
        language === "German"
          ? "Haustier"
          : language === "Slovenian"
            ? "Ljubimec"
            : "pet",
      petHoroscope: {
        sunSign:
          language === "German"
            ? "Unbekannt"
            : language === "Slovenian"
              ? "Neznan"
              : "Unknown",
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

    const language = PetScannerService.normalizeLanguage(input.language);

    // Prepare context about user's horoscope
    const userContextLabel =
      language === "German"
        ? "Astrologisches Profil des Nutzers"
        : language === "Slovenian"
          ? "Astrologični profil uporabnika"
          : "User's Astrological Profile";

    const userContext = `
${userContextLabel}:
- Sun Sign: ${natalChart.sunSign?.sign}
- Moon Sign: ${natalChart.moonSign?.sign}
- Ascendant: ${natalChart.ascendant?.sign}
- Key Elements: Fire ${natalChart.elements?.fire || 0}, Earth ${natalChart.elements?.earth || 0}, Air ${natalChart.elements?.air || 0}, Water ${natalChart.elements?.water || 0}
`;

    const systemInstruction = getSystemInstruction(language);

    const promptLabels = {
      English: {
        instruction:
          "Analyze this pet image and provide astrological compatibility analysis with the user's horoscope profile.",
        requirements:
          "Based on the pet's appearance, energy, and characteristics visible in the image, provide:",
        petType: "Pet type (dog, cat, etc.)",
        petSign: "Estimated zodiac sign that best matches this pet's energy",
        score:
          "Compatibility score (0-100) with the user's astrological profile",
        verdict:
          'Compatibility verdict: MUST be exactly one of these English values: "excellent" (80-100), "good" (60-79), "neutral" (40-59), or "challenging" (0-39)',
        story:
          "Detailed compatibility story in one cohesive paragraph (use the requested language)",
        traits:
          "3-5 key personality traits of this pet (use the requested language)",
        advice:
          "Specific advice in one cohesive paragraph (use the requested language)",
        important:
          'IMPORTANT: The "verdict" field MUST be in English (excellent/good/neutral/challenging), but all text descriptions should be in',
        returnJson: "Return ONLY valid JSON (no markdown, no code fences):",
      },
      German: {
        instruction:
          "Analysiere dieses Haustierbild und gebe eine astrologische Kompatibilitätsanalyse mit dem Horoskopprofil des Nutzers.",
        requirements:
          "Basierend auf dem Aussehen, der Energie und den Charakteristika des Tieres im Bild, gebe Folgendes an:",
        petType: "Haustiertyp (Hund, Katze, etc.)",
        petSign:
          "Geschätztes Tierkreiszeichen, das beste zu Energieausstrahlung des Tieres passt",
        score:
          "Kompatibilitätston (0-100) mit dem astrologischen Profil des Nutzers",
        verdict:
          'Kompatibilitätsurteil: MUSS genau einer dieser englischsprachigen Werte sein: "excellent" (80-100), "good" (60-79), "neutral" (40-59) oder "challenging" (0-39)',
        story:
          "Detaillierte Kompatibilitätsgeschichte in einem eingesponnenen Absatz (nutze die angeforderte Sprache)",
        traits:
          "3-5 Schlüsselpersönlichkeitsmerkmale dieses Tieres (nutze die angeforderte Sprache)",
        advice:
          "Spezifische Ratschläge in einem eingesponnenen Absatz (nutze die angeforderte Sprache)",
        important:
          'WICHTIG: Das Feld "verdict" MUSS auf Englisch sein (excellent/good/neutral/challenging), aber alle Textbeschreibungen sollten auf sein',
        returnJson:
          "Gebe NUR gültiges JSON zurück (kein Markdown, keine Code-Zäune):",
      },
      Slovenian: {
        instruction:
          "Analiziraj to sliko hišnega ljubljenca in zagotovi astrologično analizo kompatibilnosti s profilom horoskopa uporabnika.",
        requirements:
          "Na podlagi videza, energije in značilnosti živali na sliki zagotovi:",
        petType: "Vrsta hišnega živali (pes, mačka, itd.)",
        petSign:
          "Ocenjeni zodiakalni znak, ki najbolje ustreza energiji živali",
        score:
          "Rezultat kompatibilnosti (0-100) z astrologičnim profilom uporabnika",
        verdict:
          'Sodba o kompatibilnosti: MORA biti natančno ena od teh angleškomovalnih vrednosti: "excellent" (80-100), "good" (60-79), "neutral" (40-59) ali "challenging" (0-39)',
        story:
          "Podrobna zgodba kompatibilnosti v enem koherentnem odstavku (uporabi zahtevano jezikov)",
        traits:
          "3-5 ključnih značilnosti osebnosti te živali (uporabi zahtevano jezikov)",
        advice:
          "Specifičen nasvet v enem koherentnem odstavku (uporabi zahtevano jezikov)",
        important:
          'POMEMBNO: Polje "verdict" MORA biti v angleščini (excellent/good/neutral/challenging), toda vse besedilne opise morajo biti v',
        returnJson:
          "Vrni SAMO veljavni JSON (brez Markdowna, brez ograj za kodo):",
      },
    } as const;

    const labels = promptLabels[language];

    const prompt = `${systemInstruction}

${labels.instruction}

${userContext}

${labels.requirements}
- ${labels.petType}
- ${labels.petSign}
- ${labels.score}
- ${labels.verdict}
- ${labels.story}
- ${labels.traits}
- ${labels.advice}

${labels.important} ${language}.

${labels.returnJson}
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
        analysisData = this.buildDeterministicFallbackAnalysis(language);
      }

      analysisData = analysisData || {};
      analysisData.petHoroscope = analysisData.petHoroscope || {};
      analysisData.compatibility = analysisData.compatibility || {};

      const fallbackAnalysis =
        this.buildDeterministicFallbackAnalysis(language);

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
            (language === "German"
              ? "Dieses Haustier bringt einzigartige Energie in dein Leben."
              : language === "Slovenian"
                ? "Ta ljubimec prinaša edinstveno energijo v tvoje življenje."
                : "This pet brings unique energy to your life."),
        ),
        advice: this.normalizeParagraph(
          analysisData.petHoroscope.advice ||
            fallbackAnalysis.petHoroscope.advice ||
            (language === "German"
              ? "Umarme die Connection mit deinem Haustier."
              : language === "Slovenian"
                ? "Objemi povezavo s svojim ljubljenčkom."
                : "Embrace the connection with your pet."),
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
