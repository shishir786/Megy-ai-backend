declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: "development" | "production" | "test";
      PORT: string;
      MONGODB_URI: string;
      ACCESS_TOKEN_SECRET: string;
      ACCESS_TOKEN_EXPIRY: string;
      REFRESH_TOKEN_SECRET: string;
      REFRESH_TOKEN_EXPIRY: string;
      RESET_TOKEN_SECRET?: string;
      CORS_ORIGIN: string;
      EMAIL_HOST?: string;
      EMAIL_PORT?: string;
      EMAIL_USER?: string;
      EMAIL_PASSWORD?: string;
      EMAIL_FROM?: string;
      // ACRCloud configuration for copyright detection
      ACR_HOST?: string;
      ACR_ACCESS_KEY?: string;
      ACR_ACCESS_SECRET?: string;
      // Stripe configuration
      STRIPE_SECRET_KEY: string;
      STRIPE_WEBHOOK_SECRET: string;
      // Payment redirect URLs
      PAYMENT_SUCCESS_URL: string;
      PAYMENT_CANCEL_URL: string;
      // Gemini AI configuration
      GEMINI_API_KEY?: string;
    }
  }
}

export {};
