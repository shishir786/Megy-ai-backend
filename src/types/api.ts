// Common API Response Types
export interface ApiErrorResponse {
  statusCode: number;
  data: null;
  message: string;
  success: false;
  errors: string[];
}

export interface ApiSuccessResponse<T = any> {
  statusCode: number;
  data: T;
  message: string;
  success: true;
}
