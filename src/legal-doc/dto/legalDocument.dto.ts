import { LegalDocType } from "../schema/legalDocument.model.js";

export interface UpdateLegalDocumentDTO {
  type: LegalDocType;
  content: string;
}
