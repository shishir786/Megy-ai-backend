import { Router } from "express";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
import {
  getAllFaqs,
  deleteFaq,
  createFaqs,
  deleteFaqs,
} from "./faq.controller.js";

const router: Router = Router();

// Public
router.get("/", getAllFaqs);

// Admin only
router.post("/", verifyAdminJWT, createFaqs);
router.delete("/", verifyAdminJWT, deleteFaqs);
router.delete("/:id", verifyAdminJWT, deleteFaq);

export default router;
