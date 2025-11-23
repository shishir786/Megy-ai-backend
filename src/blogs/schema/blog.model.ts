import mongoose, { Schema } from "mongoose";

interface IBlog extends mongoose.Document {
  title: string;
  body: string;
  coverImage: string;
  publishedBy: mongoose.Types.ObjectId;
  publishedDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const blogSchema = new Schema<IBlog>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    body: {
      type: String,
      required: true,
    },
    coverImage: {
      type: String,
      default: "",
    },
    publishedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    publishedDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

const Blog = mongoose.model<IBlog>("Blog", blogSchema);

export { Blog, IBlog };
