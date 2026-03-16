import axios from "axios";
import { NatalChart } from "./schema/natal-chart.model.js";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent";

export interface HoroscopeInput {
  fullname: string;
  birthLocation: string;
  dateOfBirth: string;
  gender: string;
  timeOfBirth: string;
  language: "English" | "German" | "Slovenian";
}

export class HoroscopeService {
  // Generate natal chart via Gemini and save to DB (one-time per user)
  async generateNatalChart(
    userId: string,
    input: HoroscopeInput,
  ): Promise<any> {
    // Check if already generated
    const existing = await NatalChart.findOne({ userId });
    if (existing) {
      const currentInterpretation = existing.toObject()?.interpretation || {};
      const normalized = this.normalizeInterpretationFields(
        existing.toObject(),
      );
      const normalizedInterpretation = normalized.interpretation || {};

      if (
        JSON.stringify(currentInterpretation) !==
        JSON.stringify(normalizedInterpretation)
      ) {
        existing.set("interpretation", normalizedInterpretation);
        await existing.save();
      }

      return existing;
    }

    const languageStyleInstruction =
      input.language === "German"
        ? "Write all narrative text in native, polished, professional German. Never use literal machine-translation phrasing."
        : input.language === "Slovenian"
          ? "Write all narrative text in native, polished, professional Slovenian. Sentences must flow naturally and sound like an expert astrologer, never like a machine translation."
          : "Write all narrative text in native, polished, professional English.";

    const prompt = `Generate a detailed natal chart and horoscope for the following user:
Name: ${input.fullname}
Gender: ${input.gender}
Birth Location: ${input.birthLocation}
Date of Birth: ${input.dateOfBirth}
Time of Birth: ${input.timeOfBirth}

IMPORTANT: Generate all interpretations, descriptions, and text content in ${input.language}. All text fields including coreSummary, interpretations, strengths, challenges, lifePathAdvice, and influence descriptions must be in ${input.language}.
${languageStyleInstruction}

Narrative quality requirements:
- Do not produce isolated definitions.
- Build connected interpretation: explain how placements interact and what sequence of events they create.
- Use synthesis language (e.g., "because X combines with Y, Z is likely to unfold").
- End with a clear "So what?": one concrete future prediction and one practical advice statement.
- Keep tone mystical, warm, and professional.

You MUST return the result as valid JSON only (no markdown, no code fences, no extra text). Use this exact structure:
{
  "birthInfo": {
    "name": "",
    "gender": "",
    "dateOfBirth": "",
    "timeOfBirth": "",
    "location": "",
    "timezone": "",
    "coordinates": { "latitude": "", "longitude": "" }
  },
  "ascendant": { "sign": "", "degree": "" },
  "midheaven": { "sign": "", "degree": "" },
  "sunSign": { "sign": "", "degree": "", "house": "" },
  "moonSign": { "sign": "", "degree": "", "house": "" },
  "planetaryPositions": [
    { "planet": "", "sign": "", "degree": "", "house": "", "retrograde": false }
  ],
  "houseCusps": [
    { "house": 1, "label": "Self & Identity", "sign": "", "degree": "" },
    { "house": 2, "label": "Money & Values", "sign": "", "degree": "" },
    { "house": 3, "label": "Communication & Siblings", "sign": "", "degree": "" },
    { "house": 4, "label": "Home & Family", "sign": "", "degree": "" },
    { "house": 5, "label": "Creativity & Romance", "sign": "", "degree": "" },
    { "house": 6, "label": "Health & Daily Work", "sign": "", "degree": "" },
    { "house": 7, "label": "Partnerships & Marriage", "sign": "", "degree": "" },
    { "house": 8, "label": "Transformation & Shared Resources", "sign": "", "degree": "" },
    { "house": 9, "label": "Philosophy & Travel", "sign": "", "degree": "" },
    { "house": 10, "label": "Career & Public Image", "sign": "", "degree": "" },
    { "house": 11, "label": "Friends & Hopes", "sign": "", "degree": "" },
    { "house": 12, "label": "Subconscious & Spirituality", "sign": "", "degree": "" }
  ],
  "elements": {
    "fire": 0,
    "earth": 0,
    "air": 0,
    "water": 0
  },
  "modalities": {
    "cardinal": 0,
    "fixed": 0,
    "mutable": 0
  },
  "majorAspects": [
    { "planet1": "", "planet2": "", "aspect": "", "degree": "", "influence": "" }
  ],
  "lunarNodes": {
    "northNode": { "sign": "", "degree": "", "house": "" },
    "southNode": { "sign": "", "degree": "", "house": "" }
  },
  "interpretation": {
    "coreSummary": "",
    "ascendantInterpretation": "",
    "sunInterpretation": "",
    "moonInterpretation": "",
    "strengths": [],
    "challenges": [],
    "narrativeFlow": "",
    "futurePrediction": "",
    "actionAdvice": "",
    "lifePathAdvice": ""
  },
  "cosmicInsights": [
    {
      "title": "",
      "description": "",
      "timeAgo": ""
    }
  ]
}
`;

    try {
      const response = await axios.post(
        `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
        {
          contents: [{ parts: [{ text: prompt }] }],
        },
        {
          headers: { "Content-Type": "application/json" },
        },
      );

      const rawText =
        response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

      // Clean up: remove markdown code fences and extract JSON
      let cleanedText = rawText
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/gi, "")
        .trim();

      // Try to extract JSON object from the text if there's extra content
      const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanedText = jsonMatch[0];
      }

      let chartData: any;
      try {
        chartData = JSON.parse(cleanedText);
      } catch (parseError) {
        console.error("Raw Gemini response:", rawText);
        console.error("Cleaned text:", cleanedText);
        throw new Error("Failed to parse Gemini response as JSON");
      }

      chartData = this.normalizeInterpretationFields(chartData);

      // Save to DB
      const natalChart = await NatalChart.create({
        userId,
        ...chartData,
      });

      return natalChart;
    } catch (error: any) {
      console.error(
        "Gemini API error:",
        error?.response?.status,
        error?.response?.data || error.message,
      );
      throw new Error(
        error?.response?.data?.error?.message ||
          error.message ||
          "Gemini API call failed",
      );
    }
  }

  private normalizeInterpretationFields(chartData: any): any {
    chartData = chartData || {};
    chartData.interpretation = chartData.interpretation || {};

    chartData.interpretation.coreSummary =
      chartData.interpretation.coreSummary || "";
    chartData.interpretation.ascendantInterpretation =
      chartData.interpretation.ascendantInterpretation || "";
    chartData.interpretation.sunInterpretation =
      chartData.interpretation.sunInterpretation || "";
    chartData.interpretation.moonInterpretation =
      chartData.interpretation.moonInterpretation || "";
    chartData.interpretation.strengths = Array.isArray(
      chartData.interpretation.strengths,
    )
      ? chartData.interpretation.strengths
      : [];
    chartData.interpretation.challenges = Array.isArray(
      chartData.interpretation.challenges,
    )
      ? chartData.interpretation.challenges
      : [];

    chartData.interpretation.narrativeFlow =
      chartData.interpretation.narrativeFlow ||
      chartData.interpretation.coreSummary ||
      "";
    chartData.interpretation.futurePrediction =
      chartData.interpretation.futurePrediction ||
      chartData.interpretation.lifePathAdvice ||
      "";
    chartData.interpretation.actionAdvice =
      chartData.interpretation.actionAdvice ||
      chartData.interpretation.lifePathAdvice ||
      "";
    chartData.interpretation.lifePathAdvice =
      chartData.interpretation.lifePathAdvice ||
      chartData.interpretation.actionAdvice ||
      chartData.interpretation.futurePrediction ||
      "";

    return chartData;
  }

  // Get full natal chart from DB
  async getFullChart(userId: string): Promise<any> {
    return await NatalChart.findOne({ userId });
  }

  // Get birth info section
  async getBirthInfo(userId: string): Promise<any> {
    const chart = await NatalChart.findOne({ userId }).select("birthInfo");
    return chart?.birthInfo || null;
  }

  // Get planetary positions section
  async getPlanetaryPositions(userId: string): Promise<any> {
    const chart = await NatalChart.findOne({ userId }).select(
      "planetaryPositions ascendant midheaven sunSign moonSign -_id",
    );
    if (!chart) return null;
    const obj = chart.toObject();
    return {
      ascendant: obj.ascendant,
      midheaven: obj.midheaven,
      sunSign: obj.sunSign,
      moonSign: obj.moonSign,
      planetaryPositions: obj.planetaryPositions?.map(
        ({ _id, ...rest }: any) => rest,
      ),
    };
  }

  // Get house cusps section
  async getHouseCusps(userId: string): Promise<any> {
    const chart = await NatalChart.findOne({ userId }).select("houseCusps");
    return chart?.houseCusps || null;
  }

  // Get elements & modalities section
  async getElementsAndModalities(userId: string): Promise<any> {
    const chart = await NatalChart.findOne({ userId }).select(
      "elements modalities",
    );
    if (!chart) return null;
    return { elements: chart.elements, modalities: chart.modalities };
  }

  // Get major aspects section
  async getMajorAspects(userId: string): Promise<any> {
    const chart = await NatalChart.findOne({ userId }).select("majorAspects");
    return chart?.majorAspects || null;
  }

  // Get lunar nodes section
  async getLunarNodes(userId: string): Promise<any> {
    const chart = await NatalChart.findOne({ userId }).select("lunarNodes");
    return chart?.lunarNodes || null;
  }

  // Get interpretation section
  async getInterpretation(userId: string): Promise<any> {
    const chart = await NatalChart.findOne({ userId }).select("interpretation");
    return chart?.interpretation || null;
  }

  // Get cosmic insights section
  async getCosmicInsights(userId: string): Promise<any> {
    const chart = await NatalChart.findOne({ userId }).select("cosmicInsights");
    if (!chart) return null;
    return chart.cosmicInsights || [];
  }
}
