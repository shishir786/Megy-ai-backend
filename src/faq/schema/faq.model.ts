import mongoose, { Schema } from "mongoose";

export interface IFaq extends mongoose.Document {
  question: string;
  answer: string;
  createdAt: Date;
  updatedAt: Date;
}

const faqSchema = new Schema<IFaq>(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

export const Faq = mongoose.model<IFaq>("Faq", faqSchema);
