import { Request, Response } from "express";
import apiResponse from "../utility/api-response.js";
import asyncHandler from "../utility/async-handler.js";
import legalDocService from "./legal-doc.service.js";

const updateLegalDocument = asyncHandler(
  async (req: Request, res: Response) => {
    const { type } = req.params;
    const { content } = req.body;
    return await legalDocService.updateLegalDocument(type, content, res);
  },
);

const getLegalDocument = asyncHandler(async (req: Request, res: Response) => {
  const { type } = req.params;
  return await legalDocService.getLegalDocument(type, res);
});

const getAllLegalDocuments = asyncHandler(
  async (_req: Request, res: Response) => {
    return await legalDocService.getAllLegalDocuments(res);
  },
);

const getPrivacyPolicy = asyncHandler(async (_req: Request, res: Response) => {
  return await legalDocService.getPrivacyPolicy(res);
});

const getTermsAndConditions = asyncHandler(
  async (_req: Request, res: Response) => {
    return await legalDocService.getTermsAndConditions(res);
  },
);

const getAboutUs = asyncHandler(async (_req: Request, res: Response) => {
  return await legalDocService.getAboutUs(res);
});

export {
  getAboutUs,
  getAllLegalDocuments,
  getLegalDocument,
  getPrivacyPolicy,
  getTermsAndConditions,
  updateLegalDocument,
};
