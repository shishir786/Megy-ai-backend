import mongoose, { Schema } from "mongoose";

export type LegalDocType = "privacy-policy" | "terms-conditions" | "about-us";

export interface ILegalDocument extends mongoose.Document {
  type: LegalDocType;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

const legalDocumentSchema = new Schema<ILegalDocument>(
  {
    type: {
      type: String,
      required: true,
      unique: true,
      enum: ["privacy-policy", "terms-conditions", "about-us"],
    },
    content: {
      type: String,
      required: true,
    },
  },
  { timestamps: true },
);

export const LegalDocument = mongoose.model<ILegalDocument>(
  "LegalDocument",
  legalDocumentSchema,
);
