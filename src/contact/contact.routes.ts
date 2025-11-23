import { Router } from "express";
import { handleContact } from "./contact.controller.js";

const router: Router = Router();

// Public route - no authentication required
router.route("/").post(handleContact);

export default router;
