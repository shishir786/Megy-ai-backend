import { Router } from "express";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import {
  createBlog,
  updateBlog,
  deleteBlog,
  getAllBlogs,
  getBlog,
} from "./blogs.controller.js";

const router: Router = Router();

// Public routes
router.route("/").get(getAllBlogs);
router.route("/:identifier").get(getBlog);

// Protected routes (Admin only)
router.use(verifyAdminJWT);

router.route("/").post(upload.single("coverImage"), createBlog);

router
  .route("/:id")
  .patch(upload.single("coverImage"), updateBlog)
  .delete(deleteBlog);

export default router;
