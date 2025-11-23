import mongoose from "mongoose";
import { Response } from "express";
import ApiError from "../utility/api-error.js";
import ApiResponse from "../utility/api-response.js";
import fileHandler from "../utility/local-storage.js";
import { Blog } from "./schema/blog.model.js";
import { CreateBlogDTO, UpdateBlogDTO } from "./dto/blog.dto.js";

class BlogService {
  // Create blog
  async createBlog(
    adminId: string,
    body: CreateBlogDTO,
    file: Express.Multer.File | undefined,
    res: Response,
  ): Promise<Response> {
    const { title, body: content } = body;

    if (!title) {
      throw new ApiError(400, "Title is required");
    }
    if (!content) {
      throw new ApiError(400, "Body content is required");
    }

    // Handle cover image upload
    let coverImageUrl = "";
    if (file) {
      const imageUpload = await fileHandler.uploadFile(
        file.path,
        file.mimetype,
      );
      if (!imageUpload) {
        throw new ApiError(500, "Cover image upload failed");
      }
      coverImageUrl = imageUpload.url;
    }

    const blog = await Blog.create({
      title,
      body: content,
      coverImage: coverImageUrl,
      publishedBy: adminId,
    });

    const populatedBlog = await Blog.findById(blog._id).populate(
      "publishedBy",
      "fullname",
    );
    // Flatten publishedBy to just the name
    const result = populatedBlog?.toObject();
    if (
      result &&
      result.publishedBy &&
      typeof result.publishedBy === "object" &&
      "fullname" in result.publishedBy
    ) {
      (result as any).publishedBy = (result.publishedBy as any).fullname;
    }
    return res
      .status(201)
      .json(new ApiResponse(201, result, "Blog created successfully"));
  }

  // Update blog
  async updateBlog(
    blogId: string,
    body: UpdateBlogDTO,
    file: Express.Multer.File | undefined,
    res: Response,
  ): Promise<Response> {
    const { title, body: content } = body;

    if (!mongoose.isValidObjectId(blogId)) {
      throw new ApiError(400, "Invalid blog ID format");
    }

    // Prepare update object
    const updateData: any = {};
    if (title) updateData.title = title;
    if (content) updateData.body = content;

    // Handle optional cover image upload
    if (file) {
      const imageUpload = await fileHandler.uploadFile(
        file.path,
        file.mimetype,
      );
      if (!imageUpload) {
        throw new ApiError(500, "Cover image upload failed");
      }
      updateData.coverImage = imageUpload.url;
    }

    const updatedBlog = await Blog.findByIdAndUpdate(
      blogId,
      { $set: updateData },
      { new: true, runValidators: true },
    ).populate("publishedBy", "fullname");

    if (!updatedBlog) {
      throw new ApiError(404, "Blog not found");
    }
    const result = updatedBlog.toObject();
    if (
      result &&
      result.publishedBy &&
      typeof result.publishedBy === "object" &&
      "fullname" in result.publishedBy
    ) {
      (result as any).publishedBy = (result.publishedBy as any).fullname;
    }
    return res
      .status(200)
      .json(new ApiResponse(200, result, "Blog updated successfully"));
  }

  // Delete blog
  async deleteBlog(blogId: string, res: Response): Promise<Response> {
    if (!mongoose.isValidObjectId(blogId)) {
      throw new ApiError(400, "Invalid blog ID format");
    }

    const blog = await Blog.findByIdAndDelete(blogId);
    if (!blog) {
      throw new ApiError(404, "Blog not found");
    }

    // Delete cover image if exists
    if (blog.coverImage) {
      await fileHandler.deleteFile(blog.coverImage);
    }

    return res
      .status(200)
      .json(new ApiResponse(200, {}, "Blog deleted successfully"));
  }

  // Get all blogs
  async getAllBlogs(res: Response): Promise<Response> {
    const blogs = await Blog.find({})
      .populate("publishedBy", "fullname")
      .sort({ publishedDate: -1 });
    // Map publishedBy to just the name
    const result = blogs.map((b) => {
      const obj = b.toObject();
      if (
        obj.publishedBy &&
        typeof obj.publishedBy === "object" &&
        "fullname" in obj.publishedBy
      ) {
        (obj as any).publishedBy = (obj.publishedBy as any).fullname;
      }
      return obj;
    });
    return res
      .status(200)
      .json(new ApiResponse(200, result, "Blogs retrieved successfully"));
  }

  // Get blog by ID
  async getBlog(identifier: string, res: Response): Promise<Response> {
    if (!mongoose.isValidObjectId(identifier)) {
      throw new ApiError(400, "Invalid blog ID format");
    }

    const blog = await Blog.findById(identifier).populate(
      "publishedBy",
      "fullname",
    );
    if (!blog) {
      throw new ApiError(404, "Blog not found");
    }
    const result = blog.toObject();
    if (
      result &&
      result.publishedBy &&
      typeof result.publishedBy === "object" &&
      "fullname" in result.publishedBy
    ) {
      (result as any).publishedBy = (result.publishedBy as any).fullname;
    }
    return res
      .status(200)
      .json(new ApiResponse(200, result, "Blog retrieved successfully"));
  }
}

export default new BlogService();
