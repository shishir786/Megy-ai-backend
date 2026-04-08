import { Router } from "express";
import { chat, getHistory, clearHistory } from "./oracle.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router: Router = Router();

// Oracle Wisdom chat endpoint
router.post("/chat", verifyJWT, chat);

// Get chat history
router.get("/history", verifyJWT, getHistory);

// Clear chat history
router.delete("/history", verifyJWT, clearHistory);

export default router;
