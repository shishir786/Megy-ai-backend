export interface CreateFaqDTO {
  question: string;
  answer: string;
}

export interface UpdateFaqDTO {
  question?: string;
  answer?: string;
}
