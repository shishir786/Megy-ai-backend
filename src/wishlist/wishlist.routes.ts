import express, { Router } from "express";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
import { WishlistController } from "./wishlist.controller.js";

const router: Router = express.Router();

// Public route - anyone can join wishlist
router.post("/join", WishlistController.joinWishlist);

// Admin routes - require admin authentication
router.get("/all", verifyAdminJWT, WishlistController.getAllWishlist);
router.get("/stats", verifyAdminJWT, WishlistController.getWishlistStats);

export default router;
