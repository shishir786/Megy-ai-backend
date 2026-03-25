import { DateTime } from "luxon";

// Lazy-loaded astronomy-engine module for better compatibility with tsx
let Astronomy: any = null;

async function loadAstronomy() {
  if (!Astronomy) {
    Astronomy = await import("astronomy-engine");
  }
  return Astronomy;
}

// Zodiac signs in order
const ZODIAC_SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

interface Coordinates {
  latitude: number;
  longitude: number;
}

interface PlanetPosition {
  planet: string;
  sign: string;
  degree: number;
  retrograde: boolean;
  longitude: number;
}

interface HouseData {
  house: number;
  sign: string;
  degree: number;
  longitude: number;
}

/**
 * Accurate Astrological Calculation Service using Swiss Ephemeris
 * Handles:
 * - Precise planetary positions at birth time
 * - Ascendant (Rising) sign calculation
 * - House cusp calculations
 * - Timezone conversion
 */
export class AccurateAstroCalcService {
  /**
   * Convert degree to zodiac sign and degree within that sign
   */
  static degreeToSign(longitude: number): {
    sign: string;
    degree: number;
    signIndex: number;
  } {
    // Normalize longitude to 0-360
    let normalizedLng = longitude % 360;
    if (normalizedLng < 0) normalizedLng += 360;

    const signIndex = Math.floor(normalizedLng / 30);
    const degreeInSign = normalizedLng % 30;

    return {
      sign: ZODIAC_SIGNS[signIndex],
      degree: Math.round(degreeInSign * 100) / 100,
      signIndex,
    };
  }

  /**
   * Get geo coordinates from location name (Ljubljana, for example)
   * This uses a hardcoded database of major cities
   */
  static getCoordinates(location: string): Coordinates {
    const locationLookup: Record<string, Coordinates> = {
      // Slovenian cities
      Ljubljana: { latitude: 46.0569, longitude: 14.5058 },
      "Ljubljana, Slovenia": { latitude: 46.0569, longitude: 14.5058 },
      "Nova Gorica": { latitude: 45.4636, longitude: 13.6468 },
      Maribor: { latitude: 46.5613, longitude: 15.6426 },
      Celje: { latitude: 46.2253, longitude: 15.2634 },
      Kranj: { latitude: 46.2382, longitude: 14.3704 },
      Koper: { latitude: 45.5458, longitude: 13.7294 },
      // International cities
      London: { latitude: 51.5074, longitude: -0.1278 },
      "New York": { latitude: 40.7128, longitude: -74.006 },
      Paris: { latitude: 48.8566, longitude: 2.3522 },
      Berlin: { latitude: 52.52, longitude: 13.405 },
      Amsterdam: { latitude: 52.3676, longitude: 4.9041 },
      // Asian cities
      Bangladesh: { latitude: 23.8103, longitude: 90.4125 }, // Dhaka
      Dhaka: { latitude: 23.8103, longitude: 90.4125 },
    };

    // Try exact match first
    if (locationLookup[location]) {
      return locationLookup[location];
    }

    // Try partial match
    for (const [key, coord] of Object.entries(locationLookup)) {
      if (key.toLowerCase().includes(location.toLowerCase())) {
        return coord;
      }
    }

    // Default fallback (Greenwich)
    console.warn(
      `Location "${location}" not found, using Greenwich coordinates`,
    );
    return { latitude: 51.4769, longitude: -0.0005 };
  }

  /**
   * Get timezone offset for a location (important for accurate calculations)
   * Note: This is a simplified version - ideally use a proper timezone database
   */
  static getTimezoneOffset(
    location: string,
  ): { offset: number; tzName: string } {
    // Helper to parse and get timezone
    const timezoneMap: Record<string, string> = {
      // Slovenian cities
      Ljubljana: "Europe/Ljubljana",
      "New York": "America/New_York",
      London: "Europe/London",
      Paris: "Europe/Paris",
      Berlin: "Europe/Berlin",
      Amsterdam: "Europe/Amsterdam",
      "Nova Gorica": "Europe/Ljubljana",
      Maribor: "Europe/Ljubljana",
      Celje: "Europe/Ljubljana",
      Kranj: "Europe/Ljubljana",
      Koper: "Europe/Ljubljana",
      // Asian cities
      Bangladesh: "Asia/Dhaka",
      Dhaka: "Asia/Dhaka",
    };

    // Try exact match first
    if (timezoneMap[location]) {
      return { offset: 0, tzName: timezoneMap[location] };
    }

    // Try case-insensitive match
    for (const [key, tzName] of Object.entries(timezoneMap)) {
      if (key.toLowerCase() === location.toLowerCase()) {
        return { offset: 0, tzName };
      }
      if (key.toLowerCase().includes(location.toLowerCase())) {
        return { offset: 0, tzName };
      }
    }

    // Default to UTC
    console.warn(`Timezone for location "${location}" not found, using UTC`);
    return { offset: 0, tzName: "UTC" };
  }

  /**
   * Calculate planet position at a given date/time/location using Astronomy Engine
   */
  static async calculatePlanetPosition(date: Date, planetId: string): Promise<PlanetPosition> {
    const planetNames: Record<string, string> = {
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
    };

    try {
      // Ensure Astronomy is loaded
      await loadAstronomy();

      // Map planet names to Astronomy.Body type
      const bodyMap: Record<string, any> = {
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
      };

      const body = bodyMap[planetId];
      if (!body) {
        throw new Error(`Unknown planet: ${planetId}`);
      }

      // Calculate geocentric ecliptic position
      const position = Astronomy.GeoVector(body as any, date, true);
      const ecliptic = Astronomy.Ecliptic(position);

      // Get ecliptic longitude (0-360)
      let longitude = ecliptic.elon;
      if (longitude < 0) longitude += 360;

      // Check for retrograde by comparing with previous day
      const prevDate = new Date(date.getTime() - 24 * 60 * 60 * 1000);
      const prevPosition = Astronomy.GeoVector(body as any, prevDate, true);
      const prevEcliptic = Astronomy.Ecliptic(prevPosition);
      let prevLongitude = prevEcliptic.elon;
      if (prevLongitude < 0) prevLongitude += 360;

      // Handle day wrap-around for retrograde detection
      let retrograde = longitude < prevLongitude;
      if (Math.abs(longitude - prevLongitude) > 180) {
        retrograde = !retrograde;
      }

      const { sign, degree } = this.degreeToSign(longitude);

      return {
        planet: planetNames[planetId] || planetId,
        sign,
        degree,
        retrograde,
        longitude,
      };
    } catch (error) {
      console.error(`Error calculating planet ${planetId}:`, error);
      throw error;
    }
  }

  /**
   * Calculate Ascendant (Rising Sign) and MC using astronomy-engine
   * Based on MEEUS algorithm for house calculation
   */
  static calculateAscendantAndHouses(
    date: Date,
    latitude: number,
    longitude: number,
  ): {
    ascendant: { sign: string; degree: number; longitude: number };
    midheaven: { sign: string; degree: number; longitude: number };
    houses: HouseData[];
  } {
    try {
      // Calculate GMST (Greenwich Mean Sidereal Time)
      const jd = this.dateToJulianDate(date);
      const T = (jd - 2451545.0) / 36525;
      const GMST0 =
        18.697374558 +
        2400.051336 * T +
        0.000025862 * T * T -
        (2.6e-11 * T * T * T) / 3600;
      const GMST =
        (GMST0 +
          (date.getUTCHours() * 3600 +
            date.getUTCMinutes() * 60 +
            date.getUTCSeconds()) /
            86400) %
        24;

      // Calculate local sidereal time
      const LST = (GMST + longitude / 15) % 24;

      // Convert LST to degrees
      const LSTdeg = (LST * 15) % 360;

      // MC (Midheaven) corresponds to RAMC
      const { sign: mcSign, degree: mcDegree } = this.degreeToSign(LSTdeg);

      // Calculate Ascendant using Meeus formula
      // This is a simplified method; for production use proper house calculation
      const A = Math.atan2(
        -Math.cos(LSTdeg * (Math.PI / 180)),
        Math.sin(LSTdeg * (Math.PI / 180)) *
          Math.cos(latitude * (Math.PI / 180)),
      );
      const ascLongitude = (((A * (180 / Math.PI) + 90) % 360) + 360) % 360;

      const { sign: ascSign, degree: ascDegree } =
        this.degreeToSign(ascLongitude);

      // Build house cusps using Placidus system (simplified)
      const houses: HouseData[] = [];
      for (let i = 0; i < 12; i++) {
        const houseLongitude = (LSTdeg + i * 30) % 360;
        const { sign, degree } = this.degreeToSign(houseLongitude);
        houses.push({
          house: i + 1,
          sign,
          degree,
          longitude: houseLongitude,
        });
      }

      return {
        ascendant: {
          sign: ascSign,
          degree: ascDegree,
          longitude: ascLongitude,
        },
        midheaven: {
          sign: mcSign,
          degree: mcDegree,
          longitude: LSTdeg,
        },
        houses,
      };
    } catch (error) {
      console.error("Error calculating ascendant/houses:", error);
      throw error;
    }
  }

  /**
   * Convert JavaScript Date to Julian Date number
   */
  private static dateToJulianDate(date: Date): number {
    const ms = date.getTime();
    return ms / 86400000 + 2440587.5;
  }

  /**
   * Determine which house a planet is in
   */
  static getPlanetHouse(
    planetLongitude: number,
    houseCusps: Array<{ longitude: number; house: number }>,
  ): number {
    // Normalize both to 0-360 range
    let normPlanet = planetLongitude % 360;
    if (normPlanet < 0) normPlanet += 360;

    // Find which house the planet is in
    for (let i = 0; i < houseCusps.length; i++) {
      const currentHouse = houseCusps[i];
      const nextHouse = houseCusps[(i + 1) % 12];

      let normCurrent = currentHouse.longitude % 360;
      if (normCurrent < 0) normCurrent += 360;

      let normNext = nextHouse.longitude % 360;
      if (normNext < 0) normNext += 360;

      // Handle house wrap-around (e.g., house 12 to house 1)
      if (normCurrent < normNext) {
        if (normPlanet >= normCurrent && normPlanet < normNext) {
          return currentHouse.house;
        }
      } else {
        // Wrapping case
        if (normPlanet >= normCurrent || normPlanet < normNext) {
          return currentHouse.house;
        }
      }
    }

    return 1; // Default to 1st house
  }

  /**
   * Main calculation function - calculates entire natal chart
   */
  static async calculateNatalChart(
    dateOfBirth: string,
    timeOfBirth: string,
    location: string,
  ): Promise<{
    birthInfo: {
      timezone: string;
      coordinates: { latitude: number; longitude: number };
      julianDate: number;
    };
    ascendant: { sign: string; degree: number };
    midheaven: { sign: string; degree: number };
    sunSign: { sign: string; degree: number; house: number };
    moonSign: { sign: string; degree: number; house: number };
    planetaryPositions: PlanetPosition[];
    houseCusps: Array<{ house: number; sign: string; degree: number }>;
  }> {
    try {
      // Load astronomy module
      await loadAstronomy();

      // Get coordinates and timezone
      const coordinates = this.getCoordinates(location);
      const { offset: _timezoneOffset, tzName } = this.getTimezoneOffset(location);

      // Parse birth datetime with timezone
      // Extract just the date part (YYYY-MM-DD) in case dateOfBirth is a full ISO string
      const dateOnly = dateOfBirth.split('T')[0];
      const birthDateTime = DateTime.fromISO(`${dateOnly}T${timeOfBirth}`, {
        zone: tzName,
      });
      const birthDate = birthDateTime.toJSDate();

      // Calculate Julian Date for reference
      const julianDate = this.dateToJulianDate(birthDate);

      // Calculate ascendant, MC, and house cusps
      const { ascendant, midheaven, houses } = this.calculateAscendantAndHouses(
        birthDate,
        coordinates.latitude,
        coordinates.longitude,
      );

      // Create house lookup for planet placements
      const houseLookup = houses.map((h) => ({
        longitude: h.longitude,
        house: h.house,
      }));

      // Calculate planetary positions
      const planets = [
        "Sun",
        "Moon",
        "Mercury",
        "Venus",
        "Mars",
        "Jupiter",
        "Saturn",
        "Uranus",
        "Neptune",
        "Pluto",
      ];

      const planetaryPositions: PlanetPosition[] = await Promise.all(
        planets.map((planetName) =>
          this.calculatePlanetPosition(birthDate, planetName)
        )
      ).then((positions) =>
        positions.map((pos) => ({
          ...pos,
          degree: Math.round(pos.degree * 100) / 100,
        }))
      );

      // Extract Sun and Moon signs
      const sunPos = planetaryPositions.find((p) => p.planet === "Sun")!;
      const moonPos = planetaryPositions.find((p) => p.planet === "Moon")!;
      const sunHouse = this.getPlanetHouse(sunPos.longitude, houseLookup);
      const moonHouse = this.getPlanetHouse(moonPos.longitude, houseLookup);

      return {
        birthInfo: {
          timezone: tzName,
          coordinates,
          julianDate,
        },
        ascendant: {
          sign: ascendant.sign,
          degree: Math.round(ascendant.degree * 100) / 100,
        },
        midheaven: {
          sign: midheaven.sign,
          degree: Math.round(midheaven.degree * 100) / 100,
        },
        sunSign: {
          sign: sunPos.sign,
          degree: Math.round(sunPos.degree * 100) / 100,
          house: sunHouse,
        },
        moonSign: {
          sign: moonPos.sign,
          degree: Math.round(moonPos.degree * 100) / 100,
          house: moonHouse,
        },
        planetaryPositions: planetaryPositions.map((p) => ({
          ...p,
          house: this.getPlanetHouse(p.longitude, houseLookup),
        })),
        houseCusps: houses.map((h) => ({
          house: h.house,
          sign: h.sign,
          degree: Math.round(h.degree * 100) / 100,
        })),
      };
    } catch (error) {
      console.error("Error calculating natal chart:", error);
      throw new Error(
        `Failed to calculate natal chart: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  }
}
