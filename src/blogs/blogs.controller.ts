import { Request, Response } from "express";
import asyncHandler from "../utility/async-handler.js";
import blogService from "./blogs.service.js";

// Create blog (Admin only)
export const createBlog = asyncHandler(async (req: Request, res: Response) => {
  return await blogService.createBlog(
    req.user!._id.toString(),
    req.body,
    req.file,
    res,
  );
});

// Update blog (Admin only)
export const updateBlog = asyncHandler(async (req: Request, res: Response) => {
  return await blogService.updateBlog(req.params.id, req.body, req.file, res);
});

// Delete blog (Admin only)
export const deleteBlog = asyncHandler(async (req: Request, res: Response) => {
  return await blogService.deleteBlog(req.params.id, res);
});

// Get all blogs (Public)
export const getAllBlogs = asyncHandler(
  async (_req: Request, res: Response) => {
    return await blogService.getAllBlogs(res);
  },
);

// Get blog by ID or slug (Public)
export const getBlog = asyncHandler(async (req: Request, res: Response) => {
  return await blogService.getBlog(req.params.identifier, res);
});
