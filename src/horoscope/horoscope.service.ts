import axios from "axios";
import { DateTime } from "luxon";
import { NatalChart } from "./schema/natal-chart.model.js";
import { DailyHoroscope } from "./schema/daily-horoscope.model.js";
import { AccurateAstroCalcService } from "./accurate-astro-calc.service.js";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

export interface HoroscopeInput {
  fullname: string;
  birthLocation: string;
  dateOfBirth: string;
  gender: string;
  timeOfBirth: string;
  language: "English" | "German" | "Slovenian";
  birthCoordinates?: {
    latitude?: number;
    longitude?: number;
  };
  birthTimezoneId?: string;
}

export class HoroscopeService {
  // Zodiac sign translations
  private zodiacTranslations: Record<string, Record<string, string>> = {
    English: {
      Aries: "Aries",
      Taurus: "Taurus",
      Gemini: "Gemini",
      Cancer: "Cancer",
      Leo: "Leo",
      Virgo: "Virgo",
      Libra: "Libra",
      Scorpio: "Scorpio",
      Sagittarius: "Sagittarius",
      Capricorn: "Capricorn",
      Aquarius: "Aquarius",
      Pisces: "Pisces",
    },
    German: {
      Aries: "Widder",
      Taurus: "Stier",
      Gemini: "Zwillinge",
      Cancer: "Krebs",
      Leo: "Löwe",
      Virgo: "Jungfrau",
      Libra: "Waage",
      Scorpio: "Skorpion",
      Sagittarius: "Schütze",
      Capricorn: "Steinbock",
      Aquarius: "Wassermann",
      Pisces: "Fische",
    },
    Slovenian: {
      Aries: "Oven",
      Taurus: "Bik",
      Gemini: "Dvojčka",
      Cancer: "Rak",
      Leo: "Lev",
      Virgo: "Devica",
      Libra: "Tehtnica",
      Scorpio: "Škorpijon",
      Sagittarius: "Strelec",
      Capricorn: "Kozorog",
      Aquarius: "Vodnar",
      Pisces: "Ribe",
    },
  };

  // Planet name translations
  private planetTranslations: Record<string, Record<string, string>> = {
    English: {
      Sun: "Sun",
      Moon: "Moon",
      Mercury: "Mercury",
      Venus: "Venus",
      Mars: "Mars",
      Jupiter: "Jupiter",
      Saturn: "Saturn",
      Uranus: "Uranus",
      Neptune: "Neptune",
      Pluto: "Pluto",
    },
    German: {
      Sun: "Sonne",
      Moon: "Mond",
      Mercury: "Merkur",
      Venus: "Venus",
      Mars: "Mars",
      Jupiter: "Jupiter",
      Saturn: "Saturn",
      Uranus: "Uranus",
      Neptune: "Neptun",
      Pluto: "Pluto",
    },
    Slovenian: {
      Sun: "Sonce",
      Moon: "Luna",
      Mercury: "Merkur",
      Venus: "Venera",
      Mars: "Mars",
      Jupiter: "Jupiter",
      Saturn: "Saturn",
      Uranus: "Uran",
      Neptune: "Neptun",
      Pluto: "Pluton",
    },
  };

  // Localize zodiac sign name
  private translateSign(sign: string, language: string): string {
    const lang = language as "English" | "German" | "Slovenian";
    return this.zodiacTranslations[lang]?.[sign] || sign;
  }

  // Localize planet name
  private translatePlanet(planet: string, language: string): string {
    const lang = language as "English" | "German" | "Slovenian";
    return this.planetTranslations[lang]?.[planet] || planet;
  }

  // Localize entire planetary positions object
  private localizePlanetaryPositions(positions: any, language: string): any {
    return {
      ascendant: {
        sign: this.translateSign(positions.ascendant.sign, language),
        degree: positions.ascendant.degree,
      },
      midheaven: {
        sign: this.translateSign(positions.midheaven.sign, language),
        degree: positions.midheaven.degree,
      },
      sunSign: {
        sign: this.translateSign(positions.sunSign.sign, language),
        degree: positions.sunSign.degree,
        house: positions.sunSign.house,
      },
      moonSign: {
        sign: this.translateSign(positions.moonSign.sign, language),
        degree: positions.moonSign.degree,
        house: positions.moonSign.house,
      },
      planetaryPositions: positions.planetaryPositions.map((p: any) => ({
        planet: this.translatePlanet(p.planet, language),
        sign: this.translateSign(p.sign, language),
        degree: p.degree,
        house: p.house,
        retrograde: p.retrograde,
      })),
    };
  }

  // Generate natal chart with accurate calculations and personalized interpretations
  async generateNatalChart(
    userId: string,
    input: HoroscopeInput,
  ): Promise<any> {
    // Check if user already has a chart
    const existing = await NatalChart.findOne({ userId });
    if (existing) {
      await NatalChart.deleteOne({ userId });
    } else {
    }

    try {
      // STEP 1: Calculate accurate natal chart using Swiss Ephemeris
      const calcResult = await AccurateAstroCalcService.calculateNatalChart(
        input.dateOfBirth,
        input.timeOfBirth,
        input.birthLocation,
        input.birthCoordinates &&
          input.birthCoordinates.latitude &&
          input.birthCoordinates.longitude
          ? {
              latitude: input.birthCoordinates.latitude,
              longitude: input.birthCoordinates.longitude,
            }
          : undefined,
        input.birthTimezoneId,
      );

      // STEP 2: Calculate elements and modalities based on planetary positions
      const elementsAndModalities =
        this.calculateElementsAndModalities(calcResult);

      // STEP 3: Calculate major aspects between planets
      const majorAspects = this.calculateMajorAspects(calcResult);

      // STEP 4: Generate personalized interpretation using Gemini (INTERPRETATION ONLY, NOT CALCULATIONS)
      const interpretation = await this.generatePersonalizedInterpretation(
        input,
        calcResult,
        elementsAndModalities,
      );

      // Build house labels with localization
      const houseLabelsByLang: Record<string, Record<number, string>> = {
        English: {
          1: "Self & Identity",
          2: "Money & Values",
          3: "Communication & Siblings",
          4: "Home & Family",
          5: "Creativity & Romance",
          6: "Health & Daily Work",
          7: "Partnerships & Marriage",
          8: "Transformation & Shared Resources",
          9: "Philosophy & Travel",
          10: "Career & Public Image",
          11: "Friends & Hopes",
          12: "Subconscious & Spirituality",
        },
        German: {
          1: "Selbst & Identität",
          2: "Geld & Werte",
          3: "Kommunikation & Geschwister",
          4: "Zuhause & Familie",
          5: "Kreativität & Romantik",
          6: "Gesundheit & Alltag",
          7: "Partnerschaften & Ehe",
          8: "Transformation & geteilte Ressourcen",
          9: "Philosophie & Reisen",
          10: "Karriere & öffentliches Bild",
          11: "Freunde & Hoffnungen",
          12: "Unbewusstes & Spiritualität",
        },
        Slovenian: {
          1: "Jaz in identiteta",
          2: "Denar in vrednosti",
          3: "Komunikacija in bratje/sestre",
          4: "Doma in družina",
          5: "Kreativnost in romantika",
          6: "Zdravje in vsakodnevno delo",
          7: "Partnerstva in poroka",
          8: "Transformacija in deljeni viri",
          9: "Filozofija in potovanja",
          10: "Kariera in javna podoba",
          11: "Prijatelji in upe",
          12: "Nezavedno in duhovnost",
        },
      };

      const houseCuspsWithLabels = calcResult.houseCusps.map((h: any) => ({
        house: h.house,
        label:
          houseLabelsByLang[input.language]?.[h.house] ||
          houseLabelsByLang["English"][h.house],
        sign: this.translateSign(h.sign, input.language),
        degree: h.degree.toString(),
        longitude: h.longitude, // Keep original numeric longitude for house calculations
      }));

      // Add planet house placements
      const planetaryPositionsWithHouse = calcResult.planetaryPositions.map(
        (p: any) => ({
          ...p,
          degree: p.degree.toString(),
          house: AccurateAstroCalcService.getPlanetHouse(
            p.longitude,
            houseCuspsWithLabels.map((h: any) => ({
              longitude: h.longitude,
              house: h.house,
            })),
          ),
        }),
      );

      // STEP 5: Localize all planetary positions and zodiac signs to user's language
      const localizedPositions = this.localizePlanetaryPositions(
        {
          ascendant: calcResult.ascendant,
          midheaven: calcResult.midheaven,
          sunSign: calcResult.sunSign,
          moonSign: calcResult.moonSign,
          planetaryPositions: planetaryPositionsWithHouse,
        },
        input.language,
      );

      // Build complete natal chart data (WITH LOCALIZED NAMES AND SIGNS)
      let chartData: any = {
        birthInfo: {
          name: input.fullname,
          gender: input.gender,
          dateOfBirth: input.dateOfBirth,
          timeOfBirth: input.timeOfBirth,
          location: input.birthLocation,
          timezone: calcResult.birthInfo.timezone,
          coordinates: {
            latitude: calcResult.birthInfo.coordinates.latitude,
            longitude: calcResult.birthInfo.coordinates.longitude,
          },
        },
        ascendant: {
          sign: localizedPositions.ascendant.sign,
          degree: localizedPositions.ascendant.degree.toString(),
        },
        midheaven: {
          sign: localizedPositions.midheaven.sign,
          degree: localizedPositions.midheaven.degree.toString(),
        },
        sunSign: {
          sign: localizedPositions.sunSign.sign,
          degree: localizedPositions.sunSign.degree.toString(),
          house: localizedPositions.sunSign.house,
        },
        moonSign: {
          sign: localizedPositions.moonSign.sign,
          degree: localizedPositions.moonSign.degree.toString(),
          house: localizedPositions.moonSign.house,
        },
        planetaryPositions: localizedPositions.planetaryPositions,
        houseCusps: houseCuspsWithLabels,
        elements: elementsAndModalities.elements,
        modalities: elementsAndModalities.modalities,
        majorAspects,
        lunarNodes: {
          northNode: {
            sign: this.translateSign(
              calcResult.lunarNodes.northNode.sign,
              input.language,
            ),
            degree: calcResult.lunarNodes.northNode.degree.toString(),
            house: AccurateAstroCalcService.getPlanetHouse(
              calcResult.lunarNodes.northNode.longitude,
              houseCuspsWithLabels.map((h: any) => ({
                longitude: h.longitude,
                house: h.house,
              })),
            ).toString(),
          },
          southNode: {
            sign: this.translateSign(
              calcResult.lunarNodes.southNode.sign,
              input.language,
            ),
            degree: calcResult.lunarNodes.southNode.degree.toString(),
            house: AccurateAstroCalcService.getPlanetHouse(
              calcResult.lunarNodes.southNode.longitude,
              houseCuspsWithLabels.map((h: any) => ({
                longitude: h.longitude,
                house: h.house,
              })),
            ).toString(),
          },
        },
        interpretation,
        cosmicInsights: [
          {
            title: this.getLocalizedString(
              "Recent Cosmic Events",
              input.language,
            ),
            description: this.getLocalizedString(
              "Your natal chart is now calculated with exact planetary positions at your birth moment.",
              input.language,
            ),
            timeAgo: this.getLocalizedString("Just now", input.language),
          },
        ],
      };

      chartData = this.normalizeInterpretationFields(chartData);

      // Save to DB (replaces any previously deleted chart)
      // Note: If two users have identical birth data (date, time, location) and gender,
      // their natal charts will be identical because:
      // - Astronomical calculations are deterministic (same inputs → same outputs)
      // - Personalized interpretation is based on the same underlying data
      const natalChart = await NatalChart.create({
        userId,
        ...chartData,
      });

      return natalChart;
    } catch (error: any) {
      console.error("Natal chart generation error:", error.message);
      throw new Error(error.message || "Failed to generate natal chart");
    }
  }

  private calculateElementsAndModalities(calcResult: any): {
    elements: { fire: number; earth: number; air: number; water: number };
    modalities: { cardinal: number; fixed: number; mutable: number };
  } {
    const elements = { fire: 0, earth: 0, air: 0, water: 0 };
    const modalities = { cardinal: 0, fixed: 0, mutable: 0 };

    const elementMap: Record<string, string> = {
      Aries: "fire",
      Taurus: "earth",
      Gemini: "air",
      Cancer: "water",
      Leo: "fire",
      Virgo: "earth",
      Libra: "air",
      Scorpio: "water",
      Sagittarius: "fire",
      Capricorn: "earth",
      Aquarius: "air",
      Pisces: "water",
    };

    const modalityMap: Record<string, string> = {
      Aries: "cardinal",
      Taurus: "fixed",
      Gemini: "mutable",
      Cancer: "cardinal",
      Leo: "fixed",
      Virgo: "mutable",
      Libra: "cardinal",
      Scorpio: "fixed",
      Sagittarius: "mutable",
      Capricorn: "cardinal",
      Aquarius: "fixed",
      Pisces: "mutable",
    };

    // Count elements and modalities from major planets (Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn)
    const majorPlanets = [
      "Sun",
      "Moon",
      "Mercury",
      "Venus",
      "Mars",
      "Jupiter",
      "Saturn",
    ];
    for (const planet of calcResult.planetaryPositions) {
      if (majorPlanets.includes(planet.planet)) {
        const element = elementMap[planet.sign];
        const modality = modalityMap[planet.sign];
        if (element) elements[element as keyof typeof elements]++;
        if (modality) modalities[modality as keyof typeof modalities]++;
      }
    }

    // Also count ascendant and midheaven
    const ascElement =
      elementMap[calcResult.ascendant.sign as keyof typeof elementMap];
    const ascModality =
      modalityMap[calcResult.ascendant.sign as keyof typeof modalityMap];
    if (ascElement) elements[ascElement as keyof typeof elements]++;
    if (ascModality) modalities[ascModality as keyof typeof modalities]++;

    return { elements, modalities };
  }

  private calculateMajorAspects(calcResult: any): Array<{
    planet1: string;
    planet2: string;
    aspect: string;
    degree: string;
    influence: string;
  }> {
    const aspects: Array<{
      planet1: string;
      planet2: string;
      aspect: string;
      degree: string;
      influence: string;
    }> = [];

    // Simplified aspect calculation (major aspects only)
    const majorPlanets = [
      "Sun",
      "Moon",
      "Mercury",
      "Venus",
      "Mars",
      "Jupiter",
      "Saturn",
    ];
    const orbs = 8; // Orb of influence in degrees

    for (let i = 0; i < majorPlanets.length; i++) {
      for (let j = i + 1; j < majorPlanets.length; j++) {
        const planet1 = calcResult.planetaryPositions.find(
          (p: any) => p.planet === majorPlanets[i],
        );
        const planet2 = calcResult.planetaryPositions.find(
          (p: any) => p.planet === majorPlanets[j],
        );

        if (!planet1 || !planet2) continue;

        const diff = Math.abs(planet1.longitude - planet2.longitude);
        const aspect = this.getAspect(diff, orbs);

        if (aspect) {
          aspects.push({
            planet1: planet1.planet,
            planet2: planet2.planet,
            aspect: aspect.name,
            degree: (Math.round(diff * 100) / 100).toString(),
            influence: aspect.influence,
          });
        }
      }
    }

    return aspects;
  }

  private getAspect(
    diff: number,
    orb: number,
  ): { name: string; influence: string } | null {
    const aspects = [
      { angle: 0, name: "Conjunction", influence: "Blending of energies" },
      { angle: 60, name: "Sextile", influence: "Harmonious support" },
      { angle: 90, name: "Square", influence: "Tension for growth" },
      { angle: 120, name: "Trine", influence: "Natural harmony" },
      { angle: 180, name: "Opposition", influence: "Polar energies" },
    ];

    for (const aspectDef of aspects) {
      const minDiff = Math.min(
        Math.abs(diff - aspectDef.angle),
        Math.abs(360 - diff + aspectDef.angle),
      );
      if (minDiff <= orb) {
        return {
          name: aspectDef.name,
          influence: aspectDef.influence,
        };
      }
    }

    return null;
  }

  private async generatePersonalizedInterpretation(
    input: HoroscopeInput,
    calcResult: any,
    elementsAndModalities: any,
  ): Promise<any> {
    // Language-specific instructions
    const languageInstructions: Record<string, string> = {
      English:
        "Write all interpretations in native, polished, professional English.",
      German:
        "Write all interpretations in native, polished, professional German. Use proper German astrological terminology.",
      Slovenian:
        "Write all interpretations in native, polished, professional Slovenian. Use proper Slovenian astrological terminology and ensure fluent natural-sounding text.",
    };

    // SYSTEM INSTRUCTION: Fixed planetary data - DO NOT ASK AI TO RECALCULATE
    // This ensures identical users (same birth date/time/location/gender) get identical interpretations
    const systemInstruction = `You are an expert astrologer. You will receive exact, pre-calculated natal chart data.
DO NOT calculate or question these positions - they are verified accurate from the Swiss Ephemeris library.
DO NOT ask the user for clarification on planetary positions.
Your ONLY task is to provide deep, poetic interpretations based on the EXACT positions provided.

AUTHORITATIVE NATAL CHART DATA (Fixed - Do Not Recalculate):
- Ascendant: ${calcResult.ascendant.sign} at exactly ${calcResult.ascendant.degree}°
- Sun: ${calcResult.sunSign.sign} at exactly ${calcResult.sunSign.degree}° (House ${calcResult.sunSign.house})
- Moon: ${calcResult.moonSign.sign} at exactly ${calcResult.moonSign.degree}° (House ${calcResult.moonSign.house})
- Mercury: ${this.getPlanetData(calcResult, "Mercury")}
- Venus: ${this.getPlanetData(calcResult, "Venus")}
- Mars: ${this.getPlanetData(calcResult, "Mars")}
- Jupiter: ${this.getPlanetData(calcResult, "Jupiter")}
- Saturn: ${this.getPlanetData(calcResult, "Saturn")}
- Uranus: ${this.getPlanetData(calcResult, "Uranus")}
- Neptune: ${this.getPlanetData(calcResult, "Neptune")}

ELEMENTS: Fire ${elementsAndModalities.elements.fire}, Earth ${elementsAndModalities.elements.earth}, Air ${elementsAndModalities.elements.air}, Water ${elementsAndModalities.elements.water}
MODALITIES: Cardinal ${elementsAndModalities.modalities.cardinal}, Fixed ${elementsAndModalities.modalities.fixed}, Mutable ${elementsAndModalities.modalities.mutable}

INTERPRETATION RULES:
- NOT generic: connect THESE specific planets and signs
- Language: ${input.language} ONLY - no code-switching
- No calculations: only interpretation based on provided data
- No generic templates or phrases like "Air Influence"
- Create a narrative about WHO THIS PERSON IS based on THESE exact positions`;

    // USER PROMPT: Task (separate from data)
    const userPrompt = `Person: ${input.fullname} (${input.gender})
Birth: ${input.dateOfBirth} at ${input.timeOfBirth} in ${input.birthLocation}

${languageInstructions[input.language]}

Generate personalized interpretations, return as JSON:
{
  "coreSummary": "2-3 sentences about who this person is",
  "ascendantInterpretation": "How their Ascendant shapes their presentation",
  "sunInterpretation": "What their Sun means for core identity",
  "moonInterpretation": "How their Moon influences emotions and inner needs",
  "strengths": ["specific strength 1", "specific strength 2"],
  "challenges": ["specific challenge 1", "specific challenge 2"],
  "narrativeFlow": "Connected paragraph explaining how all pieces work together",
  "futurePrediction": "One specific opportunity based on their chart",
  "actionAdvice": "One concrete action they should take this month",
  "lifePathAdvice": "One deep insight about their soul's direction"
}`;

    try {
      // Gemini v1beta API: system_instruction in request body
      const response = await axios.post(
        `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
        {
          // System instruction as nested object with parts
          system_instruction: {
            parts: [{ text: systemInstruction }],
          },
          // USER MESSAGE: Contains only the task
          contents: [
            {
              role: "user",
              parts: [{ text: userPrompt }],
            },
          ],
        },
        {
          headers: { "Content-Type": "application/json" },
        },
      );

      const rawText =
        response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

      let cleanedText = rawText
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/gi, "")
        .trim();

      const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanedText = jsonMatch[0];
      }

      const interpretation = JSON.parse(cleanedText);

      // Ensure all fields are in the requested language - double-check no English leakage
      return this.sanitizeLanguage(interpretation, input.language);
    } catch (error: any) {
      console.error(
        "Interpretation generation error:",
        error?.response?.data || error.message,
      );

      // Return a basic interpretation structure if Gemini fails
      return {
        coreSummary: this.getLocalizedString(
          "Chart calculated successfully.",
          input.language,
        ),
        ascendantInterpretation: this.getLocalizedString(
          "Your ascendant sign shapes your outward personality.",
          input.language,
        ),
        sunInterpretation: this.getLocalizedString(
          "Your sun sign represents your core identity.",
          input.language,
        ),
        moonInterpretation: this.getLocalizedString(
          "Your moon sign governs your emotional nature.",
          input.language,
        ),
        strengths: [],
        challenges: [],
        narrativeFlow: "",
        futurePrediction: "",
        actionAdvice: "",
        lifePathAdvice: "",
      };
    }
  }

  private getPlanetData(calcResult: any, planetName: string): string {
    const planet = calcResult.planetaryPositions.find(
      (p: any) => p.planet === planetName,
    );
    if (!planet) return "Unknown";
    return `${planet.sign} ${planet.degree}° (House ${planet.house || 1})`;
  }

  private sanitizeLanguage(obj: any, language: string): any {
    const knownEnglishPhrases = [
      "Air Influence",
      "Fire Influence",
      "Water Influence",
      "Earth Influence",
      "Passionate energy",
      "Grounded energy",
      "Communicative energy",
      "Emotional energy",
    ];

    const replacements: Record<string, Record<string, string>> = {
      German: {
        "Air Influence": "Lufteinfluss",
        "Fire Influence": "Feuereinfluss",
        "Water Influence": "Wassereinfluss",
        "Earth Influence": "Erdeinfluss",
      },
      Slovenian: {
        "Air Influence": "Vpliv zraka",
        "Fire Influence": "Vpliv ognja",
        "Water Influence": "Vpliv vode",
        "Earth Influence": "Vpliv zemlje",
      },
    };

    if (typeof obj === "string") {
      let result = obj;
      // Remove known English placeholders
      for (const phrase of knownEnglishPhrases) {
        result = result.replace(new RegExp(phrase, "gi"), "");
      }
      // Apply language-specific replacements
      if (replacements[language]) {
        for (const [en, localized] of Object.entries(replacements[language])) {
          result = result.replace(new RegExp(en, "gi"), localized);
        }
      }
      return result;
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.sanitizeLanguage(item, language));
    }

    if (typeof obj === "object" && obj !== null) {
      const result: any = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.sanitizeLanguage(value, language);
      }
      return result;
    }

    return obj;
  }

  private getLocalizedString(key: string, language: string): string {
    const translations: Record<string, Record<string, string>> = {
      English: {
        "Recent Cosmic Events": "Recent Cosmic Events",
        "Your natal chart is now calculated with exact planetary positions at your birth moment.":
          "Your natal chart is now calculated with exact planetary positions at your birth moment.",
        "Just now": "Just now",
      },
      German: {
        "Recent Cosmic Events": "Neueste kosmische Ereignisse",
        "Your natal chart is now calculated with exact planetary positions at your birth moment.":
          "Ihr Geburtshoroskop wird nun mit den exakten Planetenpositionen zum Zeitpunkt Ihrer Geburt berechnet.",
        "Just now": "Gerade eben",
      },
      Slovenian: {
        "Recent Cosmic Events": "Nedavni kosmični dogodki",
        "Your natal chart is now calculated with exact planetary positions at your birth moment.":
          "Vaš rojstni horoskop je zdaj izračunan s točnimi položaji planetov v trenutku vašega rojstva.",
        "Just now": "Ravno zdaj",
      },
    };

    return translations[language]?.[key] || key;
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

  // Generate daily horoscope based on today's transits and user's natal chart
  async generateDailyHoroscope(
    userId: string,
    language: "English" | "German" | "Slovenian" = "English",
  ): Promise<any> {
    try {
      // Get today's date in ISO format
      const today = DateTime.now().toISODate();

      // Check if daily horoscope already exists for today
      const existingHoroscope = await DailyHoroscope.findOne({
        userId,
        date: today,
      });

      if (existingHoroscope) {
        return existingHoroscope;
      }

      // Get user's natal chart
      const natalChart = await NatalChart.findOne({ userId });
      if (!natalChart) {
        throw new Error("Natal chart not found. Generate natal chart first.");
      }

      // Calculate today's planetary positions (transits)
      const todayTransits = await AccurateAstroCalcService.calculateNatalChart(
        today,
        "12:00:00", // Use noon UTC for daily transits
        "Greenwich", // Use Greenwich for transits
      );

      // Get user's language for localization
      const sunSign = natalChart.sunSign?.sign || "Unknown";
      const ascendant = natalChart.ascendant?.sign || "Unknown";
      const moonSign = natalChart.moonSign?.sign || "Unknown";

      // Generate daily horoscope using Gemini
      const dailyPrediction = await this.generateDailyPredictionWithGemini(
        {
          natalSunSign: sunSign,
          natalAscendant: ascendant,
          natalMoonSign: moonSign,
          userFullname: natalChart.birthInfo?.name || "User",
          userGender: natalChart.birthInfo?.gender || "Other",
        },
        todayTransits,
        language,
      );

      // Save to database
      const dailyHoroscope = await DailyHoroscope.create({
        userId,
        date: today,
        language,
        ...dailyPrediction,
      });

      return dailyHoroscope;
    } catch (error: any) {
      console.error("Daily horoscope generation error:", error.message);
      throw new Error(error.message || "Failed to generate daily horoscope");
    }
  }

  // Generate daily prediction with Gemini AI
  private async generateDailyPredictionWithGemini(
    natalData: {
      natalSunSign: string;
      natalAscendant: string;
      natalMoonSign: string;
      userFullname: string;
      userGender: string;
    },
    transits: any,
    language: string,
  ): Promise<{
    prediction: string;
    advice: string;
    affirmation: string;
    energy: string;
    luckyHour: string;
    challenges: string[];
    opportunities: string[];
  }> {
    const languageInstructions: Record<string, string> = {
      English:
        "You are an expert astrologer. Provide the daily horoscope in native, polished, professional English. Keep predictions uplifting and actionable.",
      German:
        "Du bist ein Experte für Astrologie. Gebe das Tageshoroskop auf nativem, poliertem, professionellem Deutsch. Halte Vorhersagen ermutigend und umsetzbar.",
      Slovenian:
        "Si strokovnjak za astrologijo. Zagotovi dnevni horoskop v domačem, ubranem, profesionalnem slovenščini. Ohrani napovedi spodbudne in izvedljive.",
    };

    const prompt = `You are an expert astrologer providing daily guidance.

TODAY'S TRANSIT POSITIONS:
${transits.planetaryPositions
  .slice(0, 5)
  .map((p: any) => `- ${p.planet}: ${p.sign} ${p.degree}°`)
  .join("\n")}

NATAL CHART (User's Birth Blueprint):
- Sun: ${natalData.natalSunSign}
- Ascendant: ${natalData.natalAscendant}
- Moon: ${natalData.natalMoonSign}
- Name: ${natalData.userFullname}

Task: ${languageInstructions[language]}

Create a personalized daily horoscope that considers HOW TODAY'S TRANSITS interact with their birth chart.

IMPORTANT - Return ONLY valid JSON (no markdown, no comments):
{
  "prediction": "2-3 sentences about the day's overall energy and opportunities",
  "advice": "One specific action to take today to maximize positive energy",
  "affirmation": "A powerful affirmation for today (must be in ${language})",
  "energy": "Energy level today (one of: High, Moderate, Low)",
  "luckyHour": "Best time of day for important actions (e.g., 10:00-11:00)",
  "challenges": ["Challenge 1 to be aware of", "Challenge 2"],
  "opportunities": ["Opportunity 1 today", "Opportunity 2"]
}`;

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

      let cleanedText = rawText
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/gi, "")
        .trim();

      // Try to extract JSON
      const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanedText = jsonMatch[0];
      }

      const dailyData = JSON.parse(cleanedText);

      // Ensure arrays are present
      if (!Array.isArray(dailyData.challenges)) dailyData.challenges = [];
      if (!Array.isArray(dailyData.opportunities)) dailyData.opportunities = [];

      return dailyData;
    } catch (error: any) {
      console.error(
        "Daily prediction generation error:",
        error?.response?.data || error.message,
      );

      // Return fallback data if Gemini fails
      return {
        prediction: this.getLocalizedString(
          "A balanced day awaits you with opportunities for growth and reflection.",
          language,
        ),
        advice: this.getLocalizedString(
          "Focus on one important task and trust your intuition.",
          language,
        ),
        affirmation: this.getLocalizedString(
          "I trust the universe to guide me today.",
          language,
        ),
        energy: "Moderate",
        luckyHour: "12:00-13:00",
        challenges: [],
        opportunities: [],
      };
    }
  }
}
