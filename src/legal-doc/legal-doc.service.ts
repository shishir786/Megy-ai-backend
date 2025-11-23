import apiError from "../utility/api-error.js";
import apiResponse from "../utility/api-response.js";
import { Response } from "express";
import { LegalDocument, LegalDocType } from "./schema/legalDocument.model.js";

const VALID_DOC_TYPES: LegalDocType[] = [
  "privacy-policy",
  "terms-conditions",
  "about-us",
];

class LegalDocService {
  async updateLegalDocument(type: string, content: string, res: Response) {
    if (!content) throw new apiError(400, "Content is required");
    if (!VALID_DOC_TYPES.includes(type as LegalDocType)) {
      throw new apiError(
        400,
        "Invalid document type. Must be 'privacy-policy', 'terms-conditions', or 'about-us'",
      );
    }
    const document = await LegalDocument.findOneAndUpdate(
      { type },
      { type, content },
      { upsert: true, new: true },
    );
    return res
      .status(200)
      .json(
        new apiResponse(200, document, "Legal document updated successfully"),
      );
  }

  async getLegalDocument(type: string, res: Response) {
    if (!VALID_DOC_TYPES.includes(type as LegalDocType)) {
      throw new apiError(
        400,
        "Invalid document type. Must be 'privacy-policy', 'terms-conditions', or 'about-us'",
      );
    }
    const document = await LegalDocument.findOne({ type });
    if (!document)
      throw new apiError(404, `Document of type '${type}' not found.`);
    return res
      .status(200)
      .json(
        new apiResponse(
          200,
          document,
          `${type.replace("-", " ")} retrieved successfully`,
        ),
      );
  }

  async getAllLegalDocuments(res: Response) {
    const documents = await LegalDocument.find({
      type: { $in: VALID_DOC_TYPES },
    });
    return res
      .status(200)
      .json(
        new apiResponse(
          200,
          documents,
          "Legal documents retrieved successfully",
        ),
      );
  }

  async getPrivacyPolicy(res: Response) {
    const document = await LegalDocument.findOne({ type: "privacy-policy" });
    if (!document) throw new apiError(404, "Privacy policy not found.");
    return res
      .status(200)
      .json(
        new apiResponse(200, document, "Privacy policy retrieved successfully"),
      );
  }

  async getTermsAndConditions(res: Response) {
    const document = await LegalDocument.findOne({ type: "terms-conditions" });
    if (!document) throw new apiError(404, "Terms and conditions not found.");
    return res
      .status(200)
      .json(
        new apiResponse(
          200,
          document,
          "Terms and conditions retrieved successfully",
        ),
      );
  }

  async getAboutUs(res: Response) {
    const document = await LegalDocument.findOne({ type: "about-us" });
    if (!document) throw new apiError(404, "About Us document not found.");
    return res
      .status(200)
      .json(new apiResponse(200, document, "About Us retrieved successfully"));
  }
}

export default new LegalDocService();
