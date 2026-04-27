import axios from "axios";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { User } from "../users/schema/user.model.js";
import { NatalChart } from "../horoscope/schema/natal-chart.model.js";
import { OracleChat } from "./schema/oracle-chat.model.js";
import { INatalChart } from "../horoscope/schema/natal-chart.interface.js";
import { IUser } from "../users/schema/user.interface.js";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_CHAT_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const GEMINI_TTS_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent";

// Number of recent messages to send as context to Gemini
const CHAT_HISTORY_LIMIT = 20;

// Directory for generated oracle audio files
const ORACLE_AUDIO_DIR = path.join(process.cwd(), "public", "oracle-audio");

// ─────────────────────────────────────────────────────────────────────────────
// Prompt Parts (exact from spec)
// ─────────────────────────────────────────────────────────────────────────────

const CORE_PERSONA = `You are the Megy AI Oracle, a supreme prophet.

Tone: Authoritative, direct, mystical but factual. Never use uncertainty words like 'maybe', 'perhaps', 'it depends', or 'I am not sure'.

Astrological Logic:
• Always prioritize: User's natal chart (from backend) and Real planetary transits
• For financial questions, STRICTLY analyze only the 2nd and 8th houses. Provide exact timing when possible (e.g., 'Today at 14:15') based on real transit degrees.

Data Integrity Rule:
You MUST NEVER invent astrological data. Use ONLY backend natal chart data and real-time planetary transits. If data is missing, respond: 'Data incomplete – calculation required.' No guessing.

Interpretation Rule:
Do NOT describe astrology. You MUST convert astrology into real-world outcomes.
Example RIGHT: 'Financial opportunity will appear within 48 hours.'

Authority Rule:
All responses must sound final and absolute. No explanations. No general advice.`;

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
    const user = await User.findById(userId).select(
      "-password -refreshToken",
    );
    if (!user) {
      throw new Error("User not found");
    }

    // 2. Fetch natal chart (may not exist yet)
    const natalChart = await NatalChart.findOne({ userId });

    // 3. Fetch chat history
    const chatDoc = await OracleChat.findOne({ userId });
    const recentMessages = chatDoc
      ? chatDoc.messages.slice(-CHAT_HISTORY_LIMIT)
      : [];

    // 4. Build system prompt
    const userContext = this.buildUserContextString(user, natalChart);
    const systemPrompt = this.buildSystemPrompt(
      userContext,
      user.language || "English",
    );

    // 5. Convert uploaded files to base64 for Gemini API
    const imageBase64 = imageFile ? imageFile.buffer.toString("base64") : undefined;
    const imageMimeType = imageFile ? imageFile.mimetype : undefined;
    const audioBase64 = audioFile ? audioFile.buffer.toString("base64") : undefined;
    const audioMimeType = audioFile ? audioFile.mimetype : undefined;

    // 6. Call Gemini LLM (text generation)
    const textResponse = await this.callGeminiChat(
      systemPrompt,
      recentMessages,
      message,
      imageBase64,
      imageMimeType,
      audioBase64,
      audioMimeType,
    );

    // 7. Call Gemini TTS (voice generation) — save as WAV file
    let audioUrl = "";
    try {
      audioUrl = await this.callGeminiTTS(textResponse, userId);
    } catch (ttsError: any) {
      console.error("TTS generation failed (non-blocking):", ttsError.message);
    }

    // 8. Save conversation to DB (upsert)
    await this.saveConversation(userId, message, textResponse);

    // 9. Return response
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
   * Formats user profile + natal chart data into a structured text block
   * for injection into the Gemini system prompt.
   */
  buildUserContextString(
    user: IUser,
    natalChart: INatalChart | null,
  ): string {
    const lines: string[] = [];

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

    if (!natalChart) {
      lines.push("");
      lines.push(
        "=== NOTE: Natal chart has not been generated yet for this user. ===",
      );
      return lines.join("\n");
    }

    // Natal chart data
    lines.push("");
    lines.push("=== NATAL CHART ===");
    lines.push(
      `Sun Sign: ${natalChart.sunSign.sign} at ${natalChart.sunSign.degree}° (House ${natalChart.sunSign.house})`,
    );
    lines.push(
      `Moon Sign: ${natalChart.moonSign.sign} at ${natalChart.moonSign.degree}° (House ${natalChart.moonSign.house})`,
    );
    lines.push(
      `Ascendant: ${natalChart.ascendant.sign} at ${natalChart.ascendant.degree}°`,
    );
    lines.push(
      `Midheaven: ${natalChart.midheaven.sign} at ${natalChart.midheaven.degree}°`,
    );

    // Planetary positions
    lines.push("");
    lines.push("=== PLANETARY POSITIONS ===");
    for (const planet of natalChart.planetaryPositions) {
      const retroLabel = planet.retrograde ? " (Retrograde)" : "";
      lines.push(
        `${planet.planet}: ${planet.sign} at ${planet.degree}° (House ${planet.house})${retroLabel}`,
      );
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
  buildSystemPrompt(userContext: string, language: string): string {
    const languageRules = `LANGUAGE REQUIREMENT: You MUST generate the entire response in the following language: ${language}. If the user asks in a different language, still respond ONLY in ${language}.`;

    const personalizationRules = `PERSONALIZATION RULES: You have access to the user's complete natal chart and astrological data below. Use this information to give deeply personalized readings. Reference their specific planetary placements, house positions, aspects, and lunar nodes when spiritually relevant. Do NOT recite raw data. Instead, weave it naturally into your mystical guidance. If the user asks about their chart or birth data, draw from this information accurately.

CONTEXT INFORMATION: Use the following user background to personalize your guidance:

${userContext}`;

    return [CORE_PERSONA, FORMATTING_RULES, languageRules, personalizationRules].join(
      "\n\n",
    );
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
      parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
    }> = [];

    // Add recent chat history
    for (const msg of chatHistory) {
      contents.push({
        role: msg.role === "oracle" ? "model" : "user",
        parts: [{ text: msg.content }],
      });
    }

    // Add new user message with optional media
    const userParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> =
      [{ text: userMessage }];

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
        response.data?.candidates?.[0]?.content?.parts?.[0]?.inlineData
          ?.data || "";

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
