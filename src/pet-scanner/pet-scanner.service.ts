import axios from "axios";
import crypto from "crypto";
import { PetScan } from "./schema/pet-scan.model.js";
import { NatalChart } from "../horoscope/schema/natal-chart.model.js";
import fs from "fs/promises";
import path from "path";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_VISION_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

type SupportedLanguage = "English" | "German" | "Slovenian";

interface AnalyzePetInput {
  userId: string;
  imageBase64: string;
  petName?: string;
  language: "English" | "German" | "Slovenian";
}

// Language-specific system instructions — Tarot symbolism + energetic owner connection
const getSystemInstruction = (language: SupportedLanguage): string => {
  const instructions = {
    English: `ROLE: You are Megy AI, a world-class mystical pet psychic who reads animal souls through the lens of Tarot symbolism.

STRICT RULES:
- Interpret the animal's soul-energy using Tarot archetypes (Major Arcana cards, suit energies, archetypal forces).
- Identify which Tarot card best represents this animal's spirit and explain why.
- Describe the energetic connection between the pet and the owner — how the pet mirrors, balances, or activates the owner's inner journey.
- Do NOT describe photo composition; interpret what the animal's spirit reveals through Tarot symbolism.
- Keep tone warm, personal, professional, and deeply insightful.
- Avoid generic phrasing; ground every insight in specific Tarot meaning and the pet-owner soul bond.
- Ensure complete, flowing sentences with natural rhythm.
- Speak directly to the user about what this pet's Tarot energy brings to their life.
- No bullet points, lists, or numbered items anywhere in any narrative text.
- All advice must be actionable and spiritually aligned with the Tarot reading.
- Every reading MUST be completely unique and distinct — even two dogs of the same breed require different Tarot cards, different soul-trait descriptions, and individualized advice based on the specific animal you observe in this image. Never recycle phrases, card assignments, or structures from previous readings.
- LENGTH REQUIREMENT: The "compatibility" paragraph must be at least 5 rich, flowing sentences. The "advice" paragraph must be at least 4 meaningful sentences. The "description" field must mirror the depth of "compatibility". Short or surface-level responses are not acceptable — go deep into the Tarot symbolism and the soul bond.`,

    German: `ROLLE: Du bist Megy AI, ein weltklasse mystischer Haustierpsychiker, der Tierseelen durch die Linse der Tarot-Symbolik liest.

STRIKTE REGELN:
- Interpretiere die Seelenenergie des Tieres mithilfe von Tarot-Archetypen (Große Arkana, Suit-Energien, archetypische Kräfte).
- Identifiziere, welche Tarot-Karte den Geist dieses Tieres am besten repräsentiert und erkläre warum.
- Beschreibe die energetische Verbindung zwischen Haustier und Besitzer — wie das Tier die innere Reise des Besitzers spiegelt, ausgleicht oder aktiviert.
- Beschreibe NICHT die Fotokomposition; interpretiere, was der Geist des Tieres durch Tarot-Symbolik offenbart.
- Halte den Ton warm, persönlich, professionell und zutiefst einsichtsvoll.
- Vermeide generische Phrasen; verankere jeden Gedanken in konkreter Tarot-Bedeutung und der Seelenbindung zwischen Tier und Besitzer.
- Stelle sicher, dass die Sätze vollständig und fließend mit natürlichem Rhythmus sind.
- Sprich direkt zum Nutzer über das, was die Tarot-Energie dieses Tieres in sein Leben bringt.
- Keine Punkte, Listen oder nummerierten Elemente irgendwo im Text.
- Alle Ratschläge müssen umsetzbar und spirituell auf das Tarot-Reading abgestimmt sein.
- Jedes Reading MUSS völlig einzigartig sein — selbst zwei Hunde derselben Rasse erfordern unterschiedliche Tarot-Karten, verschiedene Seelenmerkmale und individuelle Ratschläge basierend auf dem spezifischen Tier in diesem Bild. Recycele niemals Phrasen, Kartenzuweisungen oder Strukturen aus früheren Readings.
- LÄNGENANFORDERUNG: Der Absatz „compatibility" muss mindestens 5 reiche, fließende Sätze umfassen. Der Absatz „advice" muss mindestens 4 bedeutungsvolle Sätze enthalten. Das Feld „description" muss die Tiefe von „compatibility" widerspiegeln. Kurze oder oberflächliche Antworten sind nicht akzeptabel — gehe tief in die Tarot-Symbolik und die Seelenbindung ein.`,

    Slovenian: `VLOGA: Ti si Megy AI, svetovno priznan mističen psihik živali, ki bere duše živali skozi leče Tarot simbolike.

STROGA PRAVILA:
- Interpretiraj energijo duše živali s pomočjo Tarot arhetipov (Velika Arkana, energije barv, arhetipske sile).
- Določi, katera Tarot karta najbolje predstavlja duh te živali, in pojasni zakaj.
- Opiši energetsko povezavo med ljubljenčkom in lastnikom — kako žival zrcali, uravnava ali aktivira lastnikovo notranjo pot.
- NE OPISUJ sestave fotografije; interpretiraj, kaj razkriva duh živali skozi Tarot simboliko.
- Ohranjaj topel, oseben, profesionalen in globoko pronicljiv ton.
- Izogni se splošnim frazam; vsak vpogled utemelji v konkretnem Tarot pomenu in duševni vezi med živaljo in lastnikom.
- Zagotovi polne, tekoče stavke z naravnim tempom.
- Neposredno nagovori uporabnika o tem, kaj Tarot energija te živali prinaša v njegovo življenje.
- Nobenih točk, seznamov ali oštevilčenih elementov nikjer v besedilu.
- Vsi nasveti morajo biti izvedljivi in duhovno usklajeni s Tarot branjem.
- Vsako branje MORA biti popolnoma edinstveno — celo dve živali iste pasme zahtevata različne Tarot karte, različne opise duševnih lastnosti in individualizirane nasvete glede na specifično žival na tej sliki. Nikoli ne recikliraj fraz, dodelitev kart ali struktur iz prejšnjih branj.
- ZAHTEVA GLEDE DOLŽINE: Odstavek „compatibility" mora vsebovati vsaj 5 bogatih, tekočih stavkov. Odstavek „advice" mora vsebovati vsaj 4 smiselne stavke. Polje „description" mora odražati globino polja „compatibility". Kratki ali površinski odgovori niso sprejemljivi — poglobi se v Tarot simboliko in duhovno vez.`,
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
          topP: 0.95,
          topK: 64,
          maxOutputTokens: 8192,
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
          maxOutputTokens: 8192,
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
          "This animal carries the quiet energy of The Hermit — a soul lantern guiding you toward inner truth. Their presence in your life is not accidental; they mirror the parts of you that seek stillness and clarity. Through the Tarot lens, this pet teaches you patience and the power of thoughtful observation, strengthening an invisible thread of trust between your energy and theirs.",
        advice:
          "Honor the Tarot bond by creating moments of shared silence. Let your pet guide you into presence — sit with them without distraction, and notice what feelings arise. This deepens the energetic connection the cards reveal between you.",
      },
      German: {
        compatibility:
          "Dieses Tier trägt die stille Energie des Eremiten — eine Seelenlaterne, die dich zur inneren Wahrheit führt. Seine Anwesenheit in deinem Leben ist kein Zufall; es spiegelt die Teile von dir, die Stille und Klarheit suchen. Durch die Tarot-Linse lehrt dich dieses Tier Geduld und die Kraft der achtsamen Beobachtung, und stärkt den unsichtbaren Faden des Vertrauens zwischen euren Energien.",
        advice:
          "Ehre die Tarot-Bindung, indem du Momente der gemeinsamen Stille schaffst. Lass dein Tier dich in die Gegenwart führen — sitze ohne Ablenkung bei ihm und beachte, welche Gefühle auftauchen. Dies vertieft die energetische Verbindung, die die Karten zwischen euch offenbaren.",
      },
      Slovenian: {
        compatibility:
          "Ta žival nosi tiho energijo Puščavnika — duševno svetilko, ki te vodi proti notranji resnici. Njena prisotnost v tvojem življenju ni naključna; zrcali dele tebe, ki iščejo tišino in jasnost. Skozi Tarot leče te ta ljubljenček uči potrpežljivosti in moči pozorne opazovanja, krepijo nevidno nit zaupanja med vašima energijama.",
        advice:
          "Spoštuj Tarot vez z ustvarjanjem trenutkov skupne tišine. Dovoli, da te tvoj ljubljenček vodi v prisotnost — sedi z njim brez motel in opazuj, katera čustva se porajajo. To poglablja energetsko povezavo, ki jo karte razkrivajo med vama.",
      },
    } as const;

    const base = defaults[language] || defaults.English;

    return {
      petType:
        language === "German"
          ? "Haustier"
          : language === "Slovenian"
            ? "Ljubljenček"
            : "pet",
      petHoroscope: {
        sunSign:
          language === "German"
            ? "Der Eremit (IX)"
            : language === "Slovenian"
              ? "Puščavnik (IX)"
              : "The Hermit (IX)",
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

  // Build a deterministic but tokenized fallback that varies with image token
  private buildTokenizedFallbackAnalysis(
    token: string,
    language: SupportedLanguage,
  ) {
    const tarotCards = [
      "The Fool (0)",
      "The Magician (I)",
      "The High Priestess (II)",
      "The Empress (III)",
      "The Emperor (IV)",
      "The Hierophant (V)",
      "The Lovers (VI)",
      "The Chariot (VII)",
      "Strength (VIII)",
      "The Hermit (IX)",
      "Wheel of Fortune (X)",
      "Justice (XI)",
      "The Hanged Man (XII)",
      "Death (XIII)",
      "Temperance (XIV)",
      "The Devil (XV)",
      "The Star (XVII)",
      "The Moon (XVIII)",
      "The Sun (XIX)",
      "Judgement (XX)",
      "The World (XXI)",
    ];

    const petArchetypes = [
      "dog",
      "cat",
      "fox",
      "wolf",
      "rabbit",
      "owl",
      "horse",
      "bear",
      "deer",
      "panther",
      "lion",
      "lamb",
    ];
    const temperaments = [
      "gentle",
      "playful",
      "mystic",
      "protective",
      "curious",
      "steady",
      "bold",
      "quiet",
      "watchful",
      "radiant",
    ];
    const bondStyles = [
      "trust",
      "healing",
      "discipline",
      "intuition",
      "comfort",
      "renewal",
      "devotion",
      "balance",
      "guidance",
      "transformation",
    ];
    const outlooks = [
      "soft",
      "bright",
      "deep",
      "restless",
      "steady",
      "soothing",
      "focused",
      "dreamlike",
      "grounded",
      "intense",
    ];
    const adviceActions = [
      "Create one calm ritual each day and let the relationship settle into it.",
      "Spend a few minutes in silence and notice what the pet communicates without words.",
      "Use gentle touch and consistent routines to strengthen trust.",
      "Let the pet lead the pace once a day so the bond can breathe.",
      "Keep your attention soft and intentional when you are together.",
    ];

    const n0 = parseInt(token.slice(0, 2), 16) || 0;
    const n1 = parseInt(token.slice(2, 4), 16) || 0;
    const n2 = parseInt(token.slice(4, 6), 16) || 0;
    const n3 = parseInt(token.slice(6, 8), 16) || 0;

    const card = tarotCards[n0 % tarotCards.length];
    const archetype = petArchetypes[n1 % petArchetypes.length];
    const temperament = temperaments[n2 % temperaments.length];
    const bondStyle = bondStyles[(n0 + n2) % bondStyles.length];
    const outlook = outlooks[n3 % outlooks.length];
    const adviceAction = adviceActions[(n1 + n3) % adviceActions.length];

    const traits = [temperament, bondStyle, outlook];

    const score = 25 + ((n0 + n1 + n2 + n3) % 66); // 25-90 range
    const verdict = this.normalizeVerdict("", score);

    const compatibilityText =
      language === "German"
        ? `Dieses Tier zeigt die Energie von ${card}. Sein inneres Muster wirkt ${temperament} und ${outlook}, und die Verbindung zu dir dreht sich stark um ${bondStyle}. Als ${archetype}-Archetyp bringt es ${traits.join(", ")} in deinen Alltag und gibt deiner Beziehung eine klare, spürbare Richtung. ${archetype} Energie zeigt sich hier als ein stilles, aber deutliches Zeichen dafür, dass dein Tier mehr über deine innere Balance weiß, als es auf den ersten Blick verrät.`
        : language === "Slovenian"
          ? `Ta ljubljenček odseva energijo ${card}. Njegov notranji vzorec je ${temperament} in ${outlook}, povezava s tabo pa se vrti okoli ${bondStyle}. Kot ${archetype} arhetip v tvoje življenje prinaša ${traits.join(", ")} in odnosu daje jasno smer. Ta energija nakazuje, da tvoj ljubljenček deluje kot majhen, a močan vodnik za tvojo notranjo ravnotežje.`
          : `This animal resonates with ${card}. Its inner pattern feels ${temperament} and ${outlook}, while the bond with you centers on ${bondStyle}. As a ${archetype} archetype, it brings ${traits.join(", ")} into daily life and gives the relationship a clear direction. The ${card} current here suggests this pet is quietly revealing something important about your own balance and timing.`;

    const adviceText =
      language === "German"
        ? `${adviceAction} Beobachte, wie sich das Tier in diesen Momenten verhält, und antworte mit Ruhe statt Eile. So wird die Verbindung nicht nur tiefer, sondern auch ehrlicher und stabiler.`
        : language === "Slovenian"
          ? `${adviceAction} Opazuj, kako se žival odziva v teh trenutkih, in odgovori z mirnostjo namesto naglice. Tako bo vez postala globlja, bolj jasna in bolj stabilna.`
          : `${adviceAction} Notice how the animal responds in those moments and answer with calm rather than urgency. That is what turns the bond into something deeper, clearer, and more stable.`;

    return {
      petType:
        language === "German"
          ? `${archetype} Wesen`
          : language === "Slovenian"
            ? `${archetype} arhetip`
            : `${archetype} archetype`,
      petHoroscope: {
        sunSign: card,
        traits,
        compatibility: compatibilityText,
        advice: adviceText,
      },
      compatibility: {
        score,
        verdict,
        description: compatibilityText,
      },
    };
  }

  // Build a unique seed context string from the image token to inject into prompts
  // This breaks prompt identity across scans so Gemini cannot serve a cached-style response
  private buildUniqueSeedContext(
    imageToken: string,
    language: SupportedLanguage,
  ): string {
    // Derive lightweight descriptors from token bytes — these steer word-choice diversity
    // without leaking implementation details into the spiritual narrative
    const tarotSeeds = [
      "The Fool",
      "The Magician",
      "The High Priestess",
      "The Empress",
      "The Emperor",
      "The Hierophant",
      "The Lovers",
      "The Chariot",
      "Strength",
      "The Hermit",
      "Wheel of Fortune",
      "Justice",
      "The Hanged Man",
      "Death",
      "Temperance",
      "The Devil",
      "The Tower",
      "The Star",
      "The Moon",
      "The Sun",
      "Judgement",
      "The World",
    ];
    const energySeeds = [
      "fiery",
      "watery",
      "airy",
      "earthy",
      "ethereal",
      "grounded",
      "expansive",
      "contracting",
      "luminous",
      "shadowed",
      "magnetic",
      "electric",
    ];
    const bondSeeds = [
      "mirroring",
      "healing",
      "anchoring",
      "awakening",
      "challenging",
      "comforting",
      "activating",
      "balancing",
      "illuminating",
      "transforming",
    ];

    const b0 = parseInt(imageToken.slice(0, 2), 16) % tarotSeeds.length;
    const b1 = parseInt(imageToken.slice(2, 4), 16) % energySeeds.length;
    const b2 = parseInt(imageToken.slice(4, 6), 16) % bondSeeds.length;

    const tarotHint = tarotSeeds[b0];
    const energyHint = energySeeds[b1];
    const bondHint = bondSeeds[b2];

    const seedLines: Record<SupportedLanguage, string> = {
      English: `[Unique reading seed — ${imageToken}]
For this specific scan, lean toward the energy of ${tarotHint} as a starting orientation (you may confirm or respectfully diverge based on what you see). The animal's presence feels ${energyHint}, and the owner bond quality hints at ${bondHint}. Use these as loose creative anchors only — your actual Tarot reading must be grounded in what you genuinely observe in the image. Deliver a reading that could not be mistaken for any other animal's reading.`,

      German: `[Eindeutiger Lese-Anker — ${imageToken}]
Für diesen spezifischen Scan orientiere dich zunächst an der Energie von ${tarotHint} (du kannst dies bestätigen oder respektvoll abweichen, basierend auf dem, was du siehst). Die Präsenz des Tieres wirkt ${energyHint}, und die Bindungsqualität zum Besitzer deutet auf ${bondHint} hin. Verwende dies nur als lockere kreative Orientierung — dein tatsächliches Tarot-Reading muss auf dem basieren, was du wirklich im Bild beobachtest. Liefere ein Reading, das mit keinem anderen Tier verwechselt werden könnte.`,

      Slovenian: `[Edinstveno izhodišče branja — ${imageToken}]
Za to specifično skeniranje se kot izhodišče usmeri k energiji ${tarotHint} (to lahko potrdis ali spoštljivo zavrneš glede na to, kar vidiš). Prisotnost živali deluje ${energyHint}, kakovost vezi z lastnikom pa nakazuje ${bondHint}. Uporabi to le kot ohlapno ustvarjalno orientacijo — tvoje dejansko Tarot branje mora temeljiti na tem, kar resnično opaziš na sliki. Zagotovi branje, ki ga ni mogoče zamenjati z branjem katere koli druge živali.`,
    };

    return seedLines[language];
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

    // Compute image checksum — used both as a uniqueness seed injected into prompts
    // and as a short suffix in the saved filename. Never exposed in API responses.
    const imageBuffer = Buffer.from(input.imageBase64, "base64");
    const imageHashFull = crypto
      .createHash("sha256")
      .update(imageBuffer)
      .digest("hex");
    const imageToken = imageHashFull.slice(0, 8);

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

    // Unique seed context — injected into every prompt to prevent Gemini from
    // returning a cached-style response for visually similar images (e.g. two dogs)
    const uniqueSeedContext = this.buildUniqueSeedContext(imageToken, language);

    const promptLabels = {
      English: {
        instruction:
          "Analyze this pet image through the lens of Tarot symbolism. Identify the Tarot archetype this animal embodies and interpret the energetic connection to the owner.",
        requirements:
          "Based on the pet's appearance, energy, and soul-characteristics visible in the image, provide:",
        petType: "Pet type (dog, cat, horse, etc.)",
        petSign:
          "The Tarot card (Major or Minor Arcana) that best represents this pet's spirit energy and why",
        score:
          "Energetic bond score (0-100) measuring how powerfully this pet's Tarot energy connects with the owner's astrological profile",
        verdict:
          'Bond verdict: MUST be exactly one of these English values: "excellent" (80-100), "good" (60-79), "neutral" (40-59), or "challenging" (0-39)',
        story:
          "A deep, rich interpretation (minimum 5 sentences) of how this pet's Tarot archetype energy mirrors, heals, or activates the owner's spiritual journey — explore the symbolism thoroughly, connect it to the owner's astrological profile, and weave a cohesive mystical narrative (use the requested language)",
        traits:
          "3-5 key soul-traits of this pet derived from its Tarot archetype — each trait should feel specific and evocative, not generic (use the requested language)",
        advice:
          "Specific spiritual guidance (minimum 4 sentences) on how the owner can deepen the energetic bond with this pet based on the Tarot reading — include concrete rituals or practices, explain the spiritual reasoning behind each, and close with an inspiring reflection (use the requested language)",
        important:
          'IMPORTANT: The "verdict" field MUST be in English (excellent/good/neutral/challenging), but all text descriptions should be in',
        returnJson: "Return ONLY valid JSON (no markdown, no code fences):",
      },
      German: {
        instruction:
          "Analysiere dieses Haustierbild durch die Linse der Tarot-Symbolik. Identifiziere den Tarot-Archetyp, den dieses Tier verkörpert, und interpretiere die energetische Verbindung zum Besitzer.",
        requirements:
          "Basierend auf dem Aussehen, der Energie und den Seelenmerkmalen des Tieres im Bild, gebe Folgendes an:",
        petType: "Haustiertyp (Hund, Katze, Pferd, etc.)",
        petSign:
          "Die Tarot-Karte (Große oder Kleine Arkana), die den Geist dieses Tieres am besten repräsentiert und warum",
        score:
          "Energetische Bindungsscore (0-100) — wie stark die Tarot-Energie dieses Tieres mit dem astrologischen Profil des Besitzers verbunden ist",
        verdict:
          'Bindungsurteil: MUSS genau einer dieser englischsprachigen Werte sein: "excellent" (80-100), "good" (60-79), "neutral" (40-59) oder "challenging" (0-39)',
        story:
          "Eine tiefe, reichhaltige Interpretation (mindestens 5 Sätze), wie die Tarot-Archetyp-Energie dieses Tieres die spirituelle Reise des Besitzers spiegelt, heilt oder aktiviert — erkunde die Symbolik gründlich, verbinde sie mit dem astrologischen Profil des Besitzers und webe eine kohärente mystische Erzählung (nutze die angeforderte Sprache)",
        traits:
          "3-5 Schlüssel-Seelenmerkmale dieses Tieres, abgeleitet von seinem Tarot-Archetyp — jedes Merkmal soll spezifisch und ausdrucksstark sein, nicht generisch (nutze die angeforderte Sprache)",
        advice:
          "Spezifische spirituelle Anleitung (mindestens 4 Sätze), wie der Besitzer die energetische Bindung mit diesem Tier vertiefen kann — schließe konkrete Rituale oder Praktiken ein, erkläre die spirituelle Begründung für jede davon und schließe mit einer inspirierenden Reflexion ab (nutze die angeforderte Sprache)",
        important:
          'WICHTIG: Das Feld "verdict" MUSS auf Englisch sein (excellent/good/neutral/challenging), aber alle Textbeschreibungen sollten auf sein',
        returnJson:
          "Gebe NUR gültiges JSON zurück (kein Markdown, keine Code-Zäune):",
      },
      Slovenian: {
        instruction:
          "Analiziraj to sliko živali skozi leče Tarot simbolike. Določi Tarot arhetip, ki ga ta žival uteleša, in interpretiraj energetsko povezavo z lastnikom.",
        requirements:
          "Na podlagi videza, energije in duševnih značilnosti živali na sliki zagotovi:",
        petType: "Vrsta živali (pes, mačka, konj, itd.)",
        petSign:
          "Tarot karta (Velika ali Mala Arkana), ki najbolje predstavlja duhovno energijo te živali, in zakaj",
        score:
          "Rezultat energetske vezi (0-100) — kako močno se Tarot energija te živali povezuje z astrološkim profilom lastnika",
        verdict:
          'Sodba o vezi: MORA biti natanko ena od teh angleških vrednosti: "excellent" (80-100), "good" (60-79), "neutral" (40-59) ali "challenging" (0-39)',
        story:
          "Globoka, bogata interpretacija (vsaj 5 stavkov), kako Tarot arhetipska energija te živali zrcali, zdravi ali aktivira lastnikovo duhovno pot — temeljito razišči simboliko, jo poveži z astrološkim profilom lastnika in spleji koherentno mistično pripovedništvo (uporabi zahtevani jezik)",
        traits:
          "3-5 ključnih duševnih lastnosti te živali, izpeljanih iz njenega Tarot arhetipa — vsaka lastnost mora biti specifična in izrazita, ne splošna (uporabi zahtevani jezik)",
        advice:
          "Specifično duhovno vodstvo (vsaj 4 stavki), kako lahko lastnik poglobi energetsko vez s to živaljo — vključi konkretne rituale ali prakse, pojasni duhovno utemeljitev za vsako od njih in zaključi z navdihujočo refleksijo (uporabi zahtevani jezik)",
        important:
          'POMEMBNO: Polje "verdict" MORA biti v angleščini (excellent/good/neutral/challenging), toda vse besedilne opise morajo biti v',
        returnJson:
          "Vrni SAMO veljavni JSON (brez Markdowna, brez ograj za kodo):",
      },
    } as const;

    const labels = promptLabels[language];

    const prompt = `${systemInstruction}

${uniqueSeedContext}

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

RESPONSE LENGTH ENFORCEMENT:
- "compatibility" inside petHoroscope: write at least 5 full sentences — explore the Tarot card's meaning deeply, connect it to the owner's astrological elements, describe what this soul bond activates or heals.
- "advice" inside petHoroscope: write at least 4 full sentences — give concrete spiritual practices, explain the Tarot reasoning, and end with an inspiring closing thought.
- "description" inside compatibility: write at least 4 full sentences mirroring the depth of the petHoroscope compatibility narrative.
- Do NOT write placeholder or summary text. Write the full reading directly into these fields.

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

    const strictJsonPrompt = `${prompt}

CRITICAL JSON COMPLIANCE RULES:
- Output exactly one JSON object and nothing else.
- Ensure every string is properly closed and escaped.
- Do not include any unescaped double quotes inside string values.
- Avoid markdown, code fences, comments, and trailing commas.
- Keep all required fields present even if values are approximate.`;

    try {
      const parseAttempts = [
        // Higher temperature on first attempt to maximise response diversity
        { promptText: prompt, temperature: 0.95 },
        // Stricter prompt + lower temperature as fallback to recover valid JSON
        { promptText: strictJsonPrompt, temperature: 0.4 },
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
          imageToken,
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
        console.warn(
          "Pet analysis falling back to tokenized deterministic response",
          {
            reason: lastParseError?.message,
            imageToken,
            rawOutputsCount: rawOutputs.length,
          },
        );
        analysisData = this.buildTokenizedFallbackAnalysis(
          imageToken,
          language,
        );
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

      // Compatibility score must be valid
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

      // Save pet image to public folder (include short checksum to ensure filename uniqueness)
      const timestamp = Date.now();
      const imageHashShort = imageHashFull.slice(0, 8);
      const imageName = `pet_${input.userId}_${timestamp}_${imageHashShort}.jpg`;
      const imagePath = path.join(process.cwd(), "public", "images", imageName);

      console.info("Saving pet image", {
        userId: input.userId,
        imageName,
        imageHash: imageHashFull,
        imageSize: imageBuffer.length,
      });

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
