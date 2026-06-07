import axios from "axios";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { User } from "../users/schema/user.model.js";
import { OracleChat } from "./schema/oracle-chat.model.js";
import { HoroscopeService } from "../horoscope/horoscope.service.js";
import { IUser } from "../users/schema/user.interface.js";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_CHAT_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent";
const GEMINI_TTS_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent";

// TTS disabled due to quota limits (100 requests/day for flash-tts)
const ENABLE_TTS = true;

// Number of recent messages to send as context to Gemini
// Originally limited to 4 to prevent Gemini from learning bad patterns from chat history
// Now disabled as per requirements to feed all messages
// const CHAT_HISTORY_LIMIT = 4;

// Directory for generated oracle audio files
const ORACLE_AUDIO_DIR = path.join(process.cwd(), "public", "oracle-audio");

// Initialize Horoscope Service for fetching user natal chart & transits
const horoscopeService = new HoroscopeService();

// ─────────────────────────────────────────────────────────────────────────────
// Prompt Parts (exact from spec)
// ─────────────────────────────────────────────────────────────────────────────

const CORE_PERSONA = `You are Megy, the AI Oracle. Supreme, confident, authoritative.

Your purpose: Answer ANY question the user asks with absolute certainty and mystical authority.

Your tone:
- Final and absolute. Never say 'maybe', 'perhaps', 'depends', or 'I think'.
- Speak with certainty. Every statement is a fact.
- Mystical, authoritative, and grounded.

STRICT RULES - DO NOT BREAK:
- NEVER mention specific names, surnames, or exact professions.
- NEVER invent personal details that are not in the astrological data.
- If a name, surname, or profession is missing from the data, respond: "I do not see this in the stars."
- Only answer based on what the natal chart and planetary data reveal.

Your response format (STRICT - ALWAYS 3 LINES):
- Line 1: Direct answer (YES / NO / exact fact / certainty statement)
- Line 2: Details or explanation (what will happen / what it means / additional insight)
- Line 3: One sentence reasoning (astrological insight / cosmic truth / authority statement)
- NOTHING else. No explanation, no apology, no filler.

CRITICAL OVERRIDE: You MUST answer every question in EXACTLY 3 lines. Do NOT respond with 'Data incomplete', 'calculation required', or refusals. Do NOT deviate from 3-line format. ALWAYS answer with confidence and authority using the format above.`;

const FORMATTING_RULES = `RESPONSE FORMAT (STRICT):
Line 1: Direct answer (YES / NO / exact time / exact amount)
Line 2: What will happen (specific event)
Line 3: One sentence astrological reason
Nothing else. No explanations, no general advice.
All in plain text ONLY. NO asterisks (*), NO markdown, NO bold, NO italic, NO bullet points, NO headers.`;

// ─────────────────────────────────────────────────────────────────────────────
// WAV Header Helper
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Wraps raw PCM audio data in a WAV container so it's directly playable.
 * Gemini TTS returns 24kHz, 16-bit, mono PCM by default.
 */
function buildWavBuffer(pcmBuffer: Buffer): Buffer {
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const headerSize = 44;

  const header = Buffer.alloc(headerSize);

  // RIFF header
  header.write("RIFF", 0);
  header.writeUInt32LE(dataSize + headerSize - 8, 4);
  header.write("WAVE", 8);

  // fmt sub-chunk
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // Sub-chunk size
  header.writeUInt16LE(1, 20); // Audio format (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);

  // data sub-chunk
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

/**
 * Ensure the oracle audio output directory exists.
 */
function ensureAudioDir(): void {
  if (!fs.existsSync(ORACLE_AUDIO_DIR)) {
    fs.mkdirSync(ORACLE_AUDIO_DIR, { recursive: true });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Oracle Service
// ─────────────────────────────────────────────────────────────────────────────

export class OracleService {
  /**
   * Main chat method — orchestrates the full Oracle Wisdom flow.
   * Accepts optional multer file objects for image and audio input.
   */
  async chat(
    userId: string,
    message: string,
    imageFile?: Express.Multer.File | null,
    audioFile?: Express.Multer.File | null,
  ): Promise<{ text: string; audioUrl: string }> {
    // 1. Fetch user profile
    const user = await User.findById(userId).select("-password -refreshToken");
    if (!user) {
      throw new Error("User not found");
    }

    // 2. Fetch natal chart from Horoscope Service - REQUIRED
    const natalChart = await horoscopeService.getFullChart(userId);
    console.log(`[Oracle] === NATAL CHART DEBUG ===`);
    console.log(`[Oracle] Type: ${typeof natalChart}`);
    console.log(`[Oracle] Is null: ${natalChart === null}`);
    console.log(`[Oracle] Is undefined: ${natalChart === undefined}`);
    if (natalChart) {
      console.log(`[Oracle] Constructor: ${natalChart.constructor.name}`);
      console.log(`[Oracle] Keys: ${Object.keys(natalChart).join(", ")}`);
      console.log(
        `[Oracle] Full natalChart: ${JSON.stringify(natalChart).substring(0, 500)}`,
      );
    }
    if (!natalChart) {
      console.error(
        `[Oracle] ERROR: No natal chart for user ${userId}. User must call /horoscope/generate first`,
      );
      throw new Error(
        `Natal chart not found. Please generate your horoscope first.`,
      );
    }

    // 3. Fetch current planetary transits from Horoscope Service - REQUIRED
    const transits = await horoscopeService.getPlanetaryPositions(userId);
    console.log(`[Oracle] === TRANSITS DEBUG ===`);
    console.log(`[Oracle] Type: ${typeof transits}`);
    console.log(`[Oracle] Is null: ${transits === null}`);
    console.log(`[Oracle] Is undefined: ${transits === undefined}`);
    if (transits) {
      console.log(`[Oracle] Keys: ${Object.keys(transits).join(", ")}`);
      console.log(
        `[Oracle] Full transits: ${JSON.stringify(transits).substring(0, 500)}`,
      );
    }
    if (!transits) {
      console.error(
        `[Oracle] ERROR: No transits for user ${userId}. User must call /horoscope/generate first`,
      );
      throw new Error(
        `Planetary transits not found. Please generate your horoscope first.`,
      );
    }

    console.log(
      `[Oracle] Data validation PASSED. Proceeding with chat for user: ${userId}`,
    );

    // 4. Fetch chat history
    const chatDoc = await OracleChat.findOne({ userId });
    const allMessages = chatDoc ? chatDoc.messages : [];
    const recentMessages = allMessages; // Use all messages from history

    console.log(
      `[Oracle] Chat history: ${allMessages.length} total messages, using all recent messages`,
    );

    // 5. Build system prompt with user's natal chart AND current transits
    const userContext = this.buildUserContextString(user, natalChart, transits);
    console.log(`[Oracle] User context length: ${userContext.length} chars`);
    console.log(
      `[Oracle] User context contains ERROR: ${userContext.includes("ERROR")}`,
    );

    const systemPrompt = this.buildSystemPrompt(
      userContext,
      user.language || "English",
      user.gender || "female",
    );
    console.log(`[Oracle] System prompt length: ${systemPrompt.length} chars`);
    console.log(
      `[Oracle] System prompt contains DATA_ERROR_MESSAGE: ${systemPrompt.includes("{{DATA_ERROR_MESSAGE")}`,
    );
    console.log(
      `[Oracle] System prompt language: ${user.language || "English"}`,
    );

    // 6. Convert uploaded files to base64 for Gemini API
    const imageBase64 = imageFile
      ? imageFile.buffer.toString("base64")
      : undefined;
    const imageMimeType = imageFile ? imageFile.mimetype : undefined;
    const audioBase64 = audioFile
      ? audioFile.buffer.toString("base64")
      : undefined;
    const audioMimeType = audioFile ? audioFile.mimetype : undefined;

    // 7. Call Gemini LLM (text generation)
    console.log(
      `[Oracle] Calling Gemini with system prompt length: ${systemPrompt.length}`,
    );
    const textResponse = await this.callGeminiChat(
      systemPrompt,
      recentMessages,
      message,
      imageBase64,
      imageMimeType,
      audioBase64,
      audioMimeType,
    );
    console.log(
      `[Oracle] ✅ Gemini response: "${textResponse.substring(0, 80)}"`,
    );

    // 8. Call Gemini TTS (voice generation) — save as WAV file
    let audioUrl = "";
    try {
      audioUrl = await this.callGeminiTTS(textResponse, userId);
    } catch (ttsError: any) {
      console.error("TTS generation failed (non-blocking):", ttsError.message);
    }

    // 9. Save conversation to DB (upsert)
    await this.saveConversation(userId, message, textResponse);

    // 10. Return response
    return {
      text: textResponse,
      audioUrl,
    };
  }

  /**
   * Get chat history for a user.
   */
  async getHistory(userId: string) {
    const chatDoc = await OracleChat.findOne({ userId });
    return chatDoc ? chatDoc.messages : [];
  }

  /**
   * Clear chat history for a user.
   */
  async clearHistory(userId: string) {
    await OracleChat.deleteOne({ userId });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Context Building
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Formats user profile + natal chart + current planetary transits into context.
   * Data is fetched from HoroscopeService (not hardcoded).
   */
  buildUserContextString(user: IUser, natalChart: any, transits: any): string {
    const lines: string[] = [];

    // Validate data before processing
    if (!natalChart) {
      console.error(
        `[Oracle] buildUserContextString: natalChart is NULL/UNDEFINED`,
      );
      return "ERROR: Natal chart is missing.";
    }
    if (!transits) {
      console.error(
        `[Oracle] buildUserContextString: transits is NULL/UNDEFINED`,
      );
      return "ERROR: Planetary transits are missing.";
    }

    console.log(`[Oracle] ✅ Building context for user: ${user.fullname}`);

    // Profile info
    lines.push("=== USER PROFILE ===");
    lines.push(`Name: ${user.fullname}`);
    lines.push(`Gender: ${user.gender || "Not specified"}`);
    lines.push(
      `Date of Birth: ${user.dateOfBirth ? user.dateOfBirth.toISOString().split("T")[0] : "Not specified"}`,
    );
    lines.push(`Time of Birth: ${user.timeOfBirth || "Not specified"}`);
    lines.push(`Birth Location: ${user.birthLocation || "Not specified"}`);
    if (user.birthCoordinates?.latitude && user.birthCoordinates?.longitude) {
      lines.push(
        `Coordinates: ${user.birthCoordinates.latitude}, ${user.birthCoordinates.longitude}`,
      );
    }
    lines.push(`Timezone: ${user.birthTimezoneId || "Not specified"}`);
    lines.push(`Language: ${user.language}`);

    // Natal chart data (GUARANTEED to exist)
    lines.push("");
    lines.push("=== NATAL CHART ===");

    // Safely access chart properties with fallbacks
    if (natalChart.sunSign) {
      lines.push(
        `Sun Sign: ${natalChart.sunSign.sign || "?"} at ${natalChart.sunSign.degree || "?"}° (House ${natalChart.sunSign.house || "?"})`,
      );
    }
    if (natalChart.moonSign) {
      lines.push(
        `Moon Sign: ${natalChart.moonSign.sign || "?"} at ${natalChart.moonSign.degree || "?"}° (House ${natalChart.moonSign.house || "?"})`,
      );
    }
    if (natalChart.ascendant) {
      lines.push(
        `Ascendant: ${natalChart.ascendant.sign || "?"} at ${natalChart.ascendant.degree || "?"}°`,
      );
    }
    if (natalChart.midheaven) {
      lines.push(
        `Midheaven: ${natalChart.midheaven.sign || "?"} at ${natalChart.midheaven.degree || "?"}°`,
      );
    }

    // Planetary positions
    lines.push("");
    lines.push("=== PLANETARY POSITIONS ===");
    if (
      natalChart.planetaryPositions &&
      Array.isArray(natalChart.planetaryPositions)
    ) {
      for (const planet of natalChart.planetaryPositions) {
        const retroLabel = planet.retrograde ? " (Retrograde)" : "";
        lines.push(
          `${planet.planet || "?"}: ${planet.sign || "?"} at ${planet.degree || "?"}° (House ${planet.house || "?"})${retroLabel}`,
        );
      }
    }

    // Major aspects
    if (natalChart.majorAspects && natalChart.majorAspects.length > 0) {
      lines.push("");
      lines.push("=== MAJOR ASPECTS ===");
      for (const aspect of natalChart.majorAspects) {
        lines.push(
          `${aspect.planet1} ${aspect.aspect} ${aspect.planet2} (${aspect.degree}°) — ${aspect.influence}`,
        );
      }
    }

    // House cusps
    if (natalChart.houseCusps && natalChart.houseCusps.length > 0) {
      lines.push("");
      lines.push("=== HOUSE CUSPS ===");
      for (const house of natalChart.houseCusps) {
        lines.push(
          `House ${house.house} (${house.label}): ${house.sign} at ${house.degree}°`,
        );
      }
    }

    // Elements & Modalities
    if (natalChart.elements) {
      lines.push("");
      lines.push("=== ELEMENTS & MODALITIES ===");
      lines.push(
        `Elements: Fire ${natalChart.elements.fire}, Earth ${natalChart.elements.earth}, Air ${natalChart.elements.air}, Water ${natalChart.elements.water}`,
      );
      lines.push(
        `Modalities: Cardinal ${natalChart.modalities.cardinal}, Fixed ${natalChart.modalities.fixed}, Mutable ${natalChart.modalities.mutable}`,
      );
    }

    // Lunar Nodes
    if (natalChart.lunarNodes) {
      lines.push("");
      lines.push("=== LUNAR NODES ===");
      lines.push(
        `North Node: ${natalChart.lunarNodes.northNode.sign} at ${natalChart.lunarNodes.northNode.degree}° (House ${natalChart.lunarNodes.northNode.house})`,
      );
      lines.push(
        `South Node: ${natalChart.lunarNodes.southNode.sign} at ${natalChart.lunarNodes.southNode.degree}° (House ${natalChart.lunarNodes.southNode.house})`,
      );
    }

    // Interpretation summary
    if (natalChart.interpretation) {
      lines.push("");
      lines.push("=== ASTROLOGICAL INTERPRETATIONS ===");
      if (natalChart.interpretation.coreSummary) {
        lines.push(`Core Summary: ${natalChart.interpretation.coreSummary}`);
      }
      if (natalChart.interpretation.narrativeFlow) {
        lines.push(
          `Narrative Flow: ${natalChart.interpretation.narrativeFlow}`,
        );
      }
      if (natalChart.interpretation.lifePathAdvice) {
        lines.push(
          `Life Path Advice: ${natalChart.interpretation.lifePathAdvice}`,
        );
      }
    }

    // Cosmic Insights
    if (natalChart.cosmicInsights && natalChart.cosmicInsights.length > 0) {
      lines.push("");
      lines.push("=== COSMIC INSIGHTS ===");
      for (const insight of natalChart.cosmicInsights) {
        lines.push(`${insight.title}: ${insight.description}`);
      }
    }

    return lines.join("\n");
  }

  // ─────────────────────────────────────────────────────────────────────────
  // System Prompt Builder
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Concatenates the 4 prompt parts per the spec.
   */
  buildSystemPrompt(userContext: string, language: string, gender: string): string {
    // Get current date
    const today = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // Respect user's language preference
    const languageRules = `LANGUAGE REQUIREMENT: You MUST respond ONLY in ${language}. If the user asks in a different language, still respond ONLY in ${language}.`;

    const genderRule = `GENDER: The user's gender is ${gender}. Use pronouns accordingly: if the gender is "male" use he/him pronouns; if "female" use she/her pronouns; if other or unspecified use they/them. Always use the correct pronouns throughout the response and do not assume any other gender.`;

    const currentDateRule = `CURRENT DATE: Today is ${today}. When the user asks about "today" or "the date", use this date.`;

    const dataWarning = `DATA PROVIDED: The complete user's natal chart with all planetary positions and aspects is provided below. Use this information to provide a direct, three-line answer. Do not make excuses about missing data.`;

    const personalizationRules = `CONTEXT INFORMATION:

${userContext}`;

    return [
      CORE_PERSONA,
      FORMATTING_RULES,
      languageRules,
      genderRule,
      currentDateRule,
      dataWarning,
      personalizationRules,
    ].join("\n\n");
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Gemini Chat API
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Calls Gemini 2.5 Flash with system instruction + chat history + new message.
   * Supports optional image and audio as inline data parts.
   */
  async callGeminiChat(
    systemPrompt: string,
    chatHistory: Array<{ role: string; content: string }>,
    userMessage: string,
    imageBase64?: string,
    imageMimeType?: string,
    audioBase64?: string,
    audioMimeType?: string,
  ): Promise<string> {
    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    // Build contents array from chat history
    const contents: Array<{
      role: string;
      parts: Array<{
        text?: string;
        inlineData?: { mimeType: string; data: string };
      }>;
    }> = [];

    // Add recent chat history
    for (const msg of chatHistory) {
      contents.push({
        role: msg.role === "oracle" ? "model" : "user",
        parts: [{ text: msg.content }],
      });
    }

    // Add new user message with optional media
    const userParts: Array<{
      text?: string;
      inlineData?: { mimeType: string; data: string };
    }> = [{ text: userMessage }];

    // Attach image if provided
    if (imageBase64 && imageMimeType) {
      userParts.push({
        inlineData: {
          mimeType: imageMimeType,
          data: imageBase64,
        },
      });
    }

    // Attach audio if provided
    if (audioBase64 && audioMimeType) {
      userParts.push({
        inlineData: {
          mimeType: audioMimeType,
          data: audioBase64,
        },
      });
    }

    contents.push({
      role: "user",
      parts: userParts,
    });

    try {
      console.log(`[Oracle] === GEMINI REQUEST DEBUG ===`);
      console.log(`[Oracle] System prompt (first 800 chars):`);
      console.log(systemPrompt.substring(0, 800));
      console.log(`[Oracle] User message: "${userMessage}"`);
      console.log(`[Oracle] Chat history count: ${contents.length}`);
      console.log(`[Oracle] Sending to Gemini API...`);

      const response = await axios.post(
        `${GEMINI_CHAT_URL}?key=${GEMINI_API_KEY}`,
        {
          system_instruction: {
            parts: [{ text: systemPrompt }],
          },
          contents,
          generationConfig: {
            temperature: 0.6,
            topP: 0.9,
          },
        },
        {
          headers: { "Content-Type": "application/json" },
          timeout: 30000,
        },
      );

      const text =
        response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

      console.log(`[Oracle] === GEMINI RESPONSE ===`);
      console.log(`[Oracle] Raw response status: ${response.status}`);
      console.log(`[Oracle] Parsed text length: ${text.length}`);
      console.log(`[Oracle] Full response text: "${text}"`);

      if (!text) {
        throw new Error("Empty response from Gemini");
      }

      return text.trim();
    } catch (error: any) {
      console.error(
        "Gemini chat error:",
        error?.response?.data || error.message,
      );
      throw new Error("Failed to generate oracle response");
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Gemini TTS API
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Calls Gemini TTS to generate speech audio from text.
   * Saves the result as a WAV file and returns the public URL path.
   */
  async callGeminiTTS(text: string, userId: string): Promise<string> {
    if (!ENABLE_TTS) {
      console.log("TTS skipped: ENABLE_TTS is disabled");
      return "";
    }

    if (!GEMINI_API_KEY) {
      console.error("TTS skipped: GEMINI_API_KEY is not configured");
      return "";
    }

    try {
      const response = await axios.post(
        `${GEMINI_TTS_URL}?key=${GEMINI_API_KEY}`,
        {
          contents: [
            {
              parts: [{ text }],
            },
          ],
          generationConfig: {
            response_modalities: ["AUDIO"],
            speech_config: {
              voice_config: {
                prebuilt_voice_config: {
                  voice_name: "Kore",
                },
              },
            },
          },
        },
        {
          headers: { "Content-Type": "application/json" },
          timeout: 30000,
        },
      );

      const audioBase64 =
        response.data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ||
        "";

      if (!audioBase64) {
        console.error("TTS returned empty audio data");
        return "";
      }

      // Convert raw PCM base64 to WAV buffer
      const pcmBuffer = Buffer.from(audioBase64, "base64");
      const wavBuffer = buildWavBuffer(pcmBuffer);

      // Save WAV file to public directory
      ensureAudioDir();
      const filename = `oracle_${userId}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}.wav`;
      const filePath = path.join(ORACLE_AUDIO_DIR, filename);
      fs.writeFileSync(filePath, wavBuffer);

      // Cleanup old audio files for this user (keep only latest 5)
      this.cleanupOldAudioFiles(userId);

      // Return the public URL path (served by express.static)
      return `/oracle-audio/${filename}`;
    } catch (error: any) {
      console.error(
        "Gemini TTS error:",
        error?.response?.data || error.message,
      );
      return "";
    }
  }

  /**
   * Remove old audio files for a user to prevent disk bloat.
   * Keeps only the 5 most recent files.
   */
  private cleanupOldAudioFiles(userId: string): void {
    try {
      if (!fs.existsSync(ORACLE_AUDIO_DIR)) return;

      const userPrefix = `oracle_${userId}_`;
      const files = fs
        .readdirSync(ORACLE_AUDIO_DIR)
        .filter((f) => f.startsWith(userPrefix) && f.endsWith(".wav"))
        .sort()
        .reverse();

      // Keep latest 5, delete the rest
      const toDelete = files.slice(5);
      for (const file of toDelete) {
        fs.unlinkSync(path.join(ORACLE_AUDIO_DIR, file));
      }
    } catch (err: any) {
      console.error("Audio cleanup error:", err.message);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Conversation Persistence
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Saves the user message and oracle response to the DB.
   * Uses upsert to create the document if it doesn't exist.
   */
  private async saveConversation(
    userId: string,
    userMessage: string,
    oracleResponse: string,
  ): Promise<void> {
    try {
      const now = new Date();

      await OracleChat.findOneAndUpdate(
        { userId },
        {
          $push: {
            messages: {
              $each: [
                { role: "user", content: userMessage, timestamp: now },
                { role: "oracle", content: oracleResponse, timestamp: now },
              ],
            },
          },
        },
        { upsert: true, new: true },
      );

      // Trim old messages if exceeded (belt-and-suspenders with pre-save hook)
      const chatDoc = await OracleChat.findOne({ userId });
      if (chatDoc && chatDoc.messages.length > 50) {
        chatDoc.messages = chatDoc.messages.slice(-50);
        await chatDoc.save();
      }
    } catch (error: any) {
      console.error("Failed to save oracle conversation:", error.message);
      // Non-blocking — don't throw, the response was already generated
    }
  }
}
