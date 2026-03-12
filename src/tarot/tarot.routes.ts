import express, { Router } from "express";
import { TarotController } from "./tarot.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";

const router: Router = express.Router();

// Public routes (no auth required)
router.get("/cards", verifyAdminJWT, TarotController.getAllCards);
router.get("/cards/:code", verifyAdminJWT, TarotController.getCardByCode);

// Protected routes (auth required)
router.use(verifyJWT);

// Free card draw - once per day
router.post("/draw-free-card", TarotController.drawFreeCard);

// Premium spreads
router.post("/spread/three-card", TarotController.drawThreeCardSpread);
router.post("/spread/celtic-cross", TarotController.drawCelticCross);
router.post("/spread/relationship", TarotController.drawRelationshipSpread);
router.post("/spread/career-path", TarotController.drawCareerPathSpread);

// Reading history
router.get("/readings", TarotController.getUserReadings);
router.get("/readings/:readingId", TarotController.getReadingById);

export default router;
