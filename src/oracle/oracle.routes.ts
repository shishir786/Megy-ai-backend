import { Router } from "express";
import { chat, getHistory, clearHistory } from "./oracle.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { oracleUpload } from "../middlewares/multer.middleware.js";

const router: Router = Router();

// Oracle Wisdom chat endpoint (multipart: message text + optional image/audio files)
router.post(
  "/chat",
  verifyJWT,
  oracleUpload.fields([
    { name: "image", maxCount: 1 },
    { name: "audio", maxCount: 1 },
  ]),
  chat,
);

// Get chat history
router.get("/history", verifyJWT, getHistory);

// Clear chat history
router.delete("/history", verifyJWT, clearHistory);

export default router;
