import { Request, Response } from "express";
import { HoroscopeService } from "./horoscope.service.js";
import { IUser } from "../users/schema/user.interface.js";

const horoscopeService = new HoroscopeService();

const notGenerated = (res: Response) =>
  res.status(404).json({
    error:
      "Natal chart not generated yet. Call POST /horoscope/generate first.",
  });

// Generate natal chart (one-time, saves to DB)
export const generateNatalChart = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { fullname, birthLocation, dateOfBirth, gender, timeOfBirth } = user;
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

    const result = await horoscopeService.generateNatalChart(
      user._id.toString(),
      {
        fullname,
        birthLocation,
        dateOfBirth: dateOfBirth.toString(),
        gender,
        timeOfBirth,
      },
    );
    res.status(200).json({ natalChart: result });
  } catch (error: any) {
    res
      .status(500)
      .json({ error: error.message || "Failed to generate natal chart" });
  }
};

// Get full natal chart from DB
export const getFullChart = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const chart = await horoscopeService.getFullChart(user._id.toString());
    if (!chart) return notGenerated(res);
    res.status(200).json({ natalChart: chart });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get birth info section
export const getBirthInfo = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getBirthInfo(user._id.toString());
    if (!data) return notGenerated(res);
    res.status(200).json({ birthInfo: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get house cusps section
export const getHouseCusps = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getHouseCusps(user._id.toString());
    if (!data) return notGenerated(res);
    res.status(200).json({ houseCusps: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get major aspects section
export const getMajorAspects = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getMajorAspects(user._id.toString());
    if (!data) return notGenerated(res);
    res.status(200).json({ majorAspects: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get lunar nodes section
export const getLunarNodes = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getLunarNodes(user._id.toString());
    if (!data) return notGenerated(res);
    res.status(200).json({ lunarNodes: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get interpretation section
export const getInterpretation = async (req: Request, res: Response) => {
  try {
    const user = req.user as IUser;
    const data = await horoscopeService.getInterpretation(user._id.toString());
    if (!data) return notGenerated(res);
    res.status(200).json({ interpretation: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
