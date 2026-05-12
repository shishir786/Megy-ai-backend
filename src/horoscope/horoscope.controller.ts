import { Request, Response } from "express";
import { HoroscopeService } from "./horoscope.service.js";
import { AccurateAstroCalcService } from "./accurate-astro-calc.service.js";
import { IUser } from "../users/schema/user.interface.js";
import { User } from "../users/schema/user.model.js";

const horoscopeService = new HoroscopeService();

const notGenerated = (res: Response) =>
  res.status(404).json({
    error:
      "Natal chart not generated yet. Call POST /horoscope/generate first.",
  });

// Generate natal chart (can be generated multiple times - old chart is replaced with new one)
export const generateNatalChart = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    // Fetch fresh user data from database (don't use cached request.user)
    // This is critical: user profile may have been updated but request.user is stale
    const freshUser = await User.findById(user._id);
    if (!freshUser) {
      return res.status(401).json({ error: "User not found in database" });
    }

    const {
      fullname,
      birthLocation,
      dateOfBirth,
      gender,
      timeOfBirth,
      language,
      birthCoordinates,
      birthTimezoneId,
    } = freshUser;

    if (
      !fullname ||
      !birthLocation ||
      !dateOfBirth ||
      !gender ||
      !timeOfBirth
    ) {
      return res.status(400).json({
        error:
          "Missing required birth details in profile. Please update your profile first.",
      });
    }

    // Extract date as YYYY-MM-DD string (use local date methods, not UTC!)
    // MongoDB stores as UTC, so getUTCDate() should work, but let's be explicit
    // that we're converting the stored UTC date back to local representation
    const isoString = dateOfBirth.toISOString(); // "1993-10-15T00:00:00.000Z"
    const dateString = isoString.split("T")[0]; // Extract "1993-10-15"

    const result = await horoscopeService.generateNatalChart(
      freshUser._id.toString(),
      {
        fullname,
        birthLocation,
        dateOfBirth: dateString,
        gender,
        timeOfBirth,
        language: language || "English",
        birthCoordinates,
        birthTimezoneId,
      },
    );
    res.status(200).json({ natalChart: result });
    return;
  } catch (error: any) {
    res
      .status(500)
      .json({ error: error.message || "Failed to generate natal chart" });
    return;
  }
};

// Get full natal chart from DB
export const getFullChart = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const chart = await horoscopeService.getFullChart(user._id.toString());
    if (!chart) return notGenerated(res);
    res.status(200).json({ natalChart: chart });
    return;
  } catch (error: any) {
    res.status(500).json({ error: error.message });
    return;
  }
};

// Get birth info section
export const getBirthInfo = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getBirthInfo(user._id.toString());
    if (!data) return notGenerated(res);
    res.status(200).json({ birthInfo: data });
    return;
  } catch (error: any) {
    res.status(500).json({ error: error.message });
    return;
  }
};

// Get planetary positions section
export const getPlanetaryPositions = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getPlanetaryPositions(
      user._id.toString(),
    );
    if (!data) return notGenerated(res);
    res.status(200).json({ planetaryPositions: data });
    return;
  } catch (error: any) {
    res.status(500).json({ error: error.message });
    return;
  }
};

// Get house cusps section
export const getHouseCusps = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getHouseCusps(user._id.toString());
    if (!data) return notGenerated(res);
    res.status(200).json({ houseCusps: data });
    return;
  } catch (error: any) {
    res.status(500).json({ error: error.message });
    return;
  }
};

// Get elements & modalities section
export const getElementsAndModalities = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getElementsAndModalities(
      user._id.toString(),
    );
    if (!data) return notGenerated(res);
    res.status(200).json(data);
    return;
  } catch (error: any) {
    res.status(500).json({ error: error.message });
    return;
  }
};

// Get major aspects section
export const getMajorAspects = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getMajorAspects(user._id.toString());
    if (!data) return notGenerated(res);
    res.status(200).json({ majorAspects: data });
    return;
  } catch (error: any) {
    res.status(500).json({ error: error.message });
    return;
  }
};

// Get lunar nodes section
export const getLunarNodes = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getLunarNodes(user._id.toString());
    if (!data) return notGenerated(res);
    res.status(200).json({ lunarNodes: data });
    return;
  } catch (error: any) {
    res.status(500).json({ error: error.message });
    return;
  }
};

// Get interpretation section
export const getInterpretation = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getInterpretation(user._id.toString());
    if (!data) return notGenerated(res);
    res.status(200).json({ interpretation: data });
    return;
  } catch (error: any) {
    res.status(500).json({ error: error.message });
    return;
  }
};

// Get cosmic insights section
export const getCosmicInsights = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getCosmicInsights(user._id.toString());
    if (data === null) return notGenerated(res);
    res.status(200).json({ cosmicInsights: data });
    return;
  } catch (error: any) {
    res.status(500).json({ error: error.message });
    return;
  }
};

// Get or generate daily horoscope
export const getDailyHoroscope = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const language = (user.language || "English") as
      | "English"
      | "German"
      | "Slovenian";

    const dailyHoroscope = await horoscopeService.generateDailyHoroscope(
      user._id.toString(),
      language,
    );

    res.status(200).json({ dailyHoroscope });
    return;
  } catch (error: any) {
    res
      .status(500)
      .json({ error: error.message || "Failed to generate daily horoscope" });
    return;
  }
};

// Debug natal chart calculation (detailed output for verification)
export const debugNatalChart = async (req: Request, res: Response) => {
  try {
    const {
      dateOfBirth,
      timeOfBirth,
      location,
      timezoneId,
      latitude,
      longitude,
    } = req.body || {};

    if (!dateOfBirth || !timeOfBirth || !location) {
      return res.status(400).json({
        error:
          "Missing required fields: dateOfBirth (YYYY-MM-DD), timeOfBirth (HH:MM), location",
      });
    }

    const preCalcCoords =
      latitude && longitude ? { latitude, longitude } : undefined;

    const calcResult = await AccurateAstroCalcService.calculateNatalChart(
      dateOfBirth,
      timeOfBirth,
      location,
      preCalcCoords,
      timezoneId,
    );

    // Build debug response
    const debugOutput = {
      input: {
        dateOfBirth,
        timeOfBirth,
        location,
        timezoneId: timezoneId || "(auto-detected)",
        latitude: preCalcCoords?.latitude || "(geocoded)",
        longitude: preCalcCoords?.longitude || "(geocoded)",
      },
      resolved: {
        timezone: calcResult.birthInfo.timezone,
        localTime: calcResult.birthInfo.localTime,
        utcTime: calcResult.birthInfo.utcTime,
        latitude: calcResult.birthInfo.coordinates.latitude,
        longitude: calcResult.birthInfo.coordinates.longitude,
        julianDate: calcResult.birthInfo.julianDate,
        engine: calcResult.birthInfo.engine,
      },
      astronomicalData: {
        obliquity: calcResult.debug.obliquity,
        gmst: calcResult.debug.gmst,
        lst: calcResult.debug.lst,
      },
      results: {
        ascendant: calcResult.ascendant,
        midheaven: calcResult.midheaven,
        sun: calcResult.sunSign,
        moon: calcResult.moonSign,
        lunarNodes: calcResult.lunarNodes,
        planets: calcResult.planetaryPositions.map((p) => ({
          planet: p.planet,
          sign: p.sign,
          degree: p.degree,
          retrograde: p.retrograde,
        })),
        houses: calcResult.houseCusps.map((h) => ({
          house: h.house,
          sign: h.sign,
          degree: h.degree,
        })),
      },
    };

    res.status(200).json({ debug: debugOutput });
    return;
  } catch (error: any) {
    res.status(500).json({
      error: error.message || "Debug calculation failed",
    });
    return;
  }
};
