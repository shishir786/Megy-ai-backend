import { Request, Response } from "express";
import asyncHandler from "../utility/async-handler.js";
import faqService from "./faq.service.js";

export const deleteFaq = asyncHandler(async (req: Request, res: Response) => {
  return await faqService.deleteFaq(String(req.params.id), res);
});

export const getAllFaqs = asyncHandler(async (_req: Request, res: Response) => {
  return await faqService.getAllFaqs(res);
});

export const createFaqs = asyncHandler(async (req: Request, res: Response) => {
  return await faqService.createFaqs(req.body, res);
});

export const deleteFaqs = asyncHandler(async (req: Request, res: Response) => {
  return await faqService.deleteFaqs(req.body, res);
});
