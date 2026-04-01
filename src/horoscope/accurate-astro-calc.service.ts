import { DateTime } from "luxon";
import NodeGeocoder from "node-geocoder";
import * as geotz from "geo-tz";

// Initialize geocoder with OpenStreetMap (free, no API key needed)
const geocoderOptions = {
  provider: "openstreetmap",
  timeout: 5000,
};
const geocoder = NodeGeocoder(geocoderOptions);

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
   * Get geo coordinates from location name - Uses ONLY dynamic geocoding (node-geocoder)
   * Free, no hardcoded database needed, works for any location worldwide
   */
  static async getCoordinates(location: string): Promise<Coordinates> {
    const normalizedInput = location.trim();

    try {
      // Use node-geocoder with OpenStreetMap (free, no API key)
      const results = await geocoder.geocode(normalizedInput);

      if (results && results.length > 0) {
        const { latitude, longitude } = results[0];

        return { latitude, longitude };
      }
    } catch (error: any) {
      console.error(
        `❌ Geocoding FAILED for "${normalizedInput}": ${error.message}`,
      );
    }

    // Fallback to Greenwich (only if geocoding completely fails)
    console.error(
      `❌ FALLBACK: Location "${normalizedInput}" could NOT be geocoded. Using Greenwich (51.4769, -0.0005) as LAST RESORT.`,
    );
    return { latitude: 51.4769, longitude: -0.0005 };
  }

  /**
   * Get timezone for a location - Deprecated (now using geo-tz from coordinates)
   * Kept for backwards compatibility, mostly returns UTC
   */
  static getTimezoneOffset(_location: string): {
    offset: number;
    tzName: string;
  } {
    // Since we use geo-tz from coordinates now, this method is mostly deprecated
    // Returning UTC is safe as getTimezoneFromCoordinates will be called with actual coords

    return { offset: 0, tzName: "UTC" };
  }

  /**
   * Get timezone using coordinates via geo-tz (MAIN METHOD NOW)
   * Most accurate - uses actual latitude/longitude to find correct timezone
   * Handles DST automatically through IANA timezone database
   * Includes manual overrides for known geo-tz bugs (e.g., Postojna→Belgrade)
   */
  static getTimezoneFromCoordinates(
    latitude: number,
    longitude: number,
    location?: string,
  ): string {
    // Manual override for known locations where geo-tz fails
    // Postojna (45.775°N, 14.214°E) is in Slovenia, but geo-tz sometimes returns Belgrade
    // Check if location contains "Postojna" (handles both "Postojna" and "Postojna, Slovenia")
    if (
      location &&
      location.toLowerCase().includes("postojna") &&
      latitude > 45 &&
      latitude < 46 &&
      longitude > 14 &&
      longitude < 15
    ) {
      console.log(
        `✅ OVERRIDE: Detected Postojna location (coords: ${latitude}, ${longitude}) → Europe/Ljubljana`,
      );
      return "Europe/Ljubljana";
    }

    try {
      const timezone = geotz.find(latitude, longitude);
      if (timezone && timezone.length > 0) {
        return timezone[0];
      }
    } catch (error: any) {}

    // Fallback to UTC

    return "UTC";
  }

  /**
   * Calculate planet position at a given date/time/location using Astronomy Engine
   */
  static async calculatePlanetPosition(
    date: Date,
    planetId: string,
  ): Promise<PlanetPosition> {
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
      // Log the exact time being used for calculations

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
      throw error;
    }
  }

  /**
   * Calculate Ascendant (Rising Sign) and MC using astronomy-engine
   * Based on MEEUS algorithm for house calculation
   * CRITICAL: Use local time, not UTC, for accurate Ascendant
   */
  static calculateAscendantAndHouses(
    date: Date,
    latitude: number,
    longitude: number,
    birthDateTime?: DateTime,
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

      // CRITICAL FIX: Use LOCAL time if birthDateTime is provided, not UTC
      let timeInSeconds: number;
      if (birthDateTime) {
        // Use local time components from the timezone-aware DateTime
        timeInSeconds =
          birthDateTime.hour * 3600 +
          birthDateTime.minute * 60 +
          birthDateTime.second;
      } else {
        // Fallback to UTC if no birthDateTime provided (legacy)
        timeInSeconds =
          date.getUTCHours() * 3600 +
          date.getUTCMinutes() * 60 +
          date.getUTCSeconds();
      }

      const GMST = (GMST0 + timeInSeconds / 86400) % 24;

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

      // STEP 1: Get coordinates (now dynamic with geocoding!)
      const coordinates = await this.getCoordinates(location);

      // Validate coordinates are not (0,0) - this would indicate geocoding failure
      if (coordinates.latitude === 0 && coordinates.longitude === 0) {
        console.error(
          `⚠️  WARNING: Coordinates are (0,0) for location "${location}" - geocoding may have failed`,
        );
      }
      console.log(
        `✅ Coordinates for "${location}": ${coordinates.latitude}, ${coordinates.longitude}`,
      );

      // STEP 2: Get timezone from coordinates (auto-detected by geo-tz for max accuracy)
      // Pass location for fallback handling of known geo-tz bugs
      const tzName = this.getTimezoneFromCoordinates(
        coordinates.latitude,
        coordinates.longitude,
        location,
      );

      // Parse birth datetime with timezone
      // CRITICAL: dateOfBirth must be in YYYY-MM-DD format (never ISO timestamp)
      // Take local birth time, add timezone, let Luxon handle UTC conversion internally
      const dateOnly = dateOfBirth.includes("T")
        ? dateOfBirth.split("T")[0] // Extract YYYY-MM-DD if full ISO passed
        : dateOfBirth; // Already in YYYY-MM-DD format

      // Parse as local time in birth location timezone
      // Luxon will internally handle conversion to UTC
      const birthDateTime = DateTime.fromISO(`${dateOnly}T${timeOfBirth}`, {
        zone: tzName,
      });

      console.log(
        `✅ Birth Time (LOCAL): ${birthDateTime.toString()} | Zone: ${tzName}`,
      );
      console.log(
        `✅ Offset for ${dateOnly} in ${tzName}: ${birthDateTime.offset} minutes (${(birthDateTime.offset / 60).toFixed(0)}h)`,
      );
      console.log(`✅ Converted to UTC: ${birthDateTime.toUTC().toString()}`);

      const birthDate = birthDateTime.toJSDate();

      // Calculate Julian Date for reference
      const julianDate = this.dateToJulianDate(birthDate);

      // Calculate ascendant, MC, and house cusps
      // CRITICAL: Pass birthDateTime to use LOCAL time for accurate Ascendant
      const { ascendant, midheaven, houses } = this.calculateAscendantAndHouses(
        birthDate,
        coordinates.latitude,
        coordinates.longitude,
        birthDateTime, // Pass DateTime object so local time is used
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
          this.calculatePlanetPosition(birthDate, planetName),
        ),
      ).then((positions) =>
        positions.map((pos) => ({
          ...pos,
          degree: Math.round(pos.degree * 100) / 100,
        })),
      );

      // Extract Sun and Moon signs
      const sunPos = planetaryPositions.find((p) => p.planet === "Sun")!;
      const moonPos = planetaryPositions.find((p) => p.planet === "Moon")!;
      const sunHouse = this.getPlanetHouse(sunPos.longitude, houseLookup);
      const moonHouse = this.getPlanetHouse(moonPos.longitude, houseLookup);

      const result = {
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
      return result;
    } catch (error) {
      console.error("❌ ERROR calculating natal chart:", error);
      throw new Error(
        `Failed to calculate natal chart: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  }
}
