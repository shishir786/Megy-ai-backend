import { Router } from "express";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
import {
  getAboutUs,
  getAllLegalDocuments,
  getLegalDocument,
  getPrivacyPolicy,
  getTermsAndConditions,
  updateLegalDocument,
} from "./legal-doc.controller.js";

const router: Router = Router();

// Public routes
router.get("/", getAllLegalDocuments);
router.get("/privacy-policy", getPrivacyPolicy);
router.get("/terms-conditions", getTermsAndConditions);
router.get("/about-us", getAboutUs);
router.get("/:type", getLegalDocument);

// Admin-only update
router.patch("/:type", verifyAdminJWT, updateLegalDocument);

export default router;
