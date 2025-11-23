import { Faq } from "./schema/faq.model.js";
import apiError from "../utility/api-error.js";
import { CreateFaqDTO } from "./dto/faq.dto.js";
import ApiResponse from "../utility/api-response.js";
import { Response } from "express";

class FaqService {
  async deleteFaq(id: string, res: Response) {
    const faq = await Faq.findByIdAndDelete(id);
    if (!faq) throw new apiError(404, "FAQ not found");
    return res
      .status(200)
      .json(new ApiResponse(200, faq, "FAQ deleted successfully"));
  }

  async getAllFaqs(res: Response) {
    const faqs = await Faq.find({}).sort({ createdAt: 1 });
    return res
      .status(200)
      .json(new ApiResponse(200, faqs, "FAQs retrieved successfully"));
  }

  async createFaqs(faqs: CreateFaqDTO[], res: Response) {
    if (!Array.isArray(faqs) || faqs.length === 0) {
      throw new apiError(400, "Array of FAQs required");
    }
    for (const faq of faqs) {
      if (!faq.question || !faq.answer) {
        throw new apiError(400, "Each FAQ must have question and answer");
      }
    }
    const created = await Faq.insertMany(faqs);
    return res
      .status(201)
      .json(new ApiResponse(201, created, "FAQs created successfully"));
  }

  async deleteFaqs(ids: string[], res: Response) {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new apiError(400, "Array of ids required");
    }
    const result = await Faq.deleteMany({ _id: { $in: ids } });
    return res
      .status(200)
      .json(new ApiResponse(200, result, "FAQs deleted successfully"));
  }
}

export default new FaqService();
