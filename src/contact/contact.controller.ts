import { Request, Response } from "express";
import asyncHandler from "../utility/async-handler.js";
import contactService from "./contact.service.js";

export const handleContact = asyncHandler(
  async (req: Request, res: Response) => {
    return await contactService.sendContactEmail(req.body, res);
  },
);
