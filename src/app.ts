import cookieParser from "cookie-parser";
import express, { Application } from "express";
import path from "path";
import swaggerUi from "swagger-ui-express";
import authRoutes from "./auth/auth.routes.js";
import userRouter from "./users/user.routes.js";
import adminRouter from "./admin/admin.routes.js";
import adminNotificationRouter from "./admin-notification/admin-notification.routes.js";
import contactRoutes from "./contact/contact.routes.js";
import blogRoutes from "./blogs/blogs.routes.js";
import paymentRoutes from "./payments/payment.routes.js";
import referralRoutes from "./referral/referral.routes.js";
import subscriptionRoutes from "./subscription/subscription.routes.js";
import wishlistRoutes from "./wishlist/wishlist.routes.js";
import { swaggerSpec } from "../docs/swagger/index.js";
import { globalErrorHandler } from "./utility/global-error-handler.js";
import legalDocRoutes from "./legal-doc/legal-doc.routes.js";
import faqRoutes from "./faq/faq.routes.js";
import { setupCors } from "./cors.js";
import petScannerRouter from "./pet-scanner/index.js";
import { rateLimit } from "express-rate-limit";
import { PaymentController } from "./payments/payment.controller.js";
import horoscopeRouter from "./horoscope/index.js";
import tarotRouter from "./tarot/index.js";
import oracleRouter from "./oracle/index.js";

// Helper function to convert time strings to milliseconds
const parseTimeToMs = (timeStr: string): number => {
  const match = timeStr.match(/^(\d+)([smh])$/);
  if (!match) return parseInt(timeStr) || 900000;

  const value = parseInt(match[1]);
  const unit = match[2];

  switch (unit) {
    case "s":
      return value * 1000;
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    default:
      return 900000;
  }
};

const app: Application = express();

setupCors(app);

// rate limiting
const limiter = rateLimit({
  windowMs: parseTimeToMs(process.env.RATE_LIMIT_WINDOW_MS ?? "15m"),
  limit: parseInt(process.env.RATE_LIMIT_MAX ?? "100"),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  ipv6Subnet: 56,
});
// Apply the rate limiting middleware to all requests.
app.use(limiter);

// Stripe webhook route MUST be before express.json() to get raw body
app.post(
  "/api/v1/webhooks/stripe",
  express.raw({ type: "application/json" }),
  PaymentController.handleWebhook,
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));

// Ensure req.body is at least an empty object if no parser populated it
app.use((req, _res, next) => {
  req.body = req.body || {};
  next();
});

app.use(express.static("public"));

// Payment callback pages (mobile/web fallback)
app.get("/payment/success", (_req, res) => {
  res.sendFile(path.resolve(process.cwd(), "public/payment/success.html"));
});

app.get("/payment/cancel", (_req, res) => {
  res.sendFile(path.resolve(process.cwd(), "public/payment/cancel.html"));
});

app.use(cookieParser());

const prefix = "/api/v1";

// Swagger API Documentation
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "API Docs",
  }),
);

// API root health check
app.get(`/`, (_req, res) => {
  res.status(200).json({ status: "server running..." });
});
app.get(`${prefix}/`, (_req, res) => {
  res.status(200).json({ status: " server running..." });
});

// Routes declaration
app.use(`${prefix}/auth`, authRoutes);
app.use(`${prefix}/users`, userRouter);
app.use(`${prefix}/admin`, adminRouter);
app.use(`${prefix}/admin/notifications`, adminNotificationRouter);
app.use(`${prefix}/contact`, contactRoutes);
app.use(`${prefix}/blogs`, blogRoutes);
app.use(`${prefix}/legal-docs`, legalDocRoutes);
app.use(`${prefix}/faqs`, faqRoutes);
app.use(`${prefix}/payments`, paymentRoutes);
app.use(`${prefix}/referral`, referralRoutes);
app.use(`${prefix}/subscription`, subscriptionRoutes);
app.use(`${prefix}/wishlist`, wishlistRoutes);
app.use(`${prefix}/pet-scanner`, petScannerRouter);
app.use(`${prefix}/horoscope`, horoscopeRouter);
app.use(`${prefix}/tarot`, tarotRouter);
app.use(`${prefix}/oracle`, oracleRouter);

// Global error handler - MUST be after all routes
app.use(globalErrorHandler);

export default app;
