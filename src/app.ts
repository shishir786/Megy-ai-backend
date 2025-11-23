import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Application } from "express";
import swaggerUi from "swagger-ui-express";
import authRoutes from "./auth/auth.routes.js";
import userRouter from "./users/user.routes.js";
import adminRouter from "./admin/admin.routes.js";
import adminNotificationRouter from "./admin-notification/admin-notification.routes.js";
import contactRoutes from "./contact/contact.routes.js";
import blogRoutes from "./blogs/blogs.routes.js";
import { swaggerSpec } from "../docs/swagger/index.js";
import { globalErrorHandler } from "./utility/global-error-handler.js";
import legalDocRoutes from "./legal-doc/legal-doc.routes.js";
import faqRoutes from "./faq/faq.routes.js";

const app: Application = express();

// 🧠 CORS setup (multi-domain safe)
const allowedOrigins = process.env.CORS_ORIGIN.split(",");

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.log("❌ CORS blocked:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));

app.use(cookieParser());

const prefix = "/api/v1";

// Swagger API Documentation
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "DJ to Official API Docs",
  }),
);

// Routes declaration
app.use(`${prefix}/auth`, authRoutes);
app.use(`${prefix}/users`, userRouter);
app.use(`${prefix}/admin`, adminRouter);
app.use(`${prefix}/admin/notifications`, adminNotificationRouter);
app.use(`${prefix}/contact`, contactRoutes);
app.use(`${prefix}/blogs`, blogRoutes);
app.use(`${prefix}/legal-docs`, legalDocRoutes);
app.use(`${prefix}/faqs`, faqRoutes);

// Global error handler - MUST be after all routes
app.use(globalErrorHandler);

export default app;
