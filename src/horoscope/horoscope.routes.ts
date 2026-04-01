import { Router } from "express";
import {
  generateNatalChart,
  getFullChart,
  getBirthInfo,
  getPlanetaryPositions,
  getHouseCusps,
  getElementsAndModalities,
  getMajorAspects,
  getLunarNodes,
  getInterpretation,
  getCosmicInsights,
  getDailyHoroscope,
  debugNatalChart,
} from "./horoscope.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router: Router = Router();

// Generate natal chart (can be generated multiple times - old chart is replaced)
router.post("/generate", verifyJWT, generateNatalChart);

// Get full natal chart from DB
router.get("/natal", verifyJWT, getFullChart);

// Get daily horoscope (auto-generates if not exists for today)
router.get("/daily", verifyJWT, getDailyHoroscope);

// Section-based endpoints
router.get("/birth-info", verifyJWT, getBirthInfo);
router.get("/planetary-positions", verifyJWT, getPlanetaryPositions);
router.get("/house-cusps", verifyJWT, getHouseCusps);
router.get("/elements-modalities", verifyJWT, getElementsAndModalities);
router.get("/major-aspects", verifyJWT, getMajorAspects);
router.get("/lunar-nodes", verifyJWT, getLunarNodes);
router.get("/interpretation", verifyJWT, getInterpretation);
router.get("/cosmic-insights", verifyJWT, getCosmicInsights);

// Debug endpoint for verifying calculations
router.post("/debug", verifyJWT, debugNatalChart);

export default router;
