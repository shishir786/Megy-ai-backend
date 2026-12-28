# 🔮 Megy AI Backend

The backend API for **Megy AI**, a premium AI-powered astrology and spiritual wellness application that combines ancient wisdom with modern artificial intelligence.

Built with Node.js, Express.js, TypeScript, and MongoDB, the backend powers personalized horoscope calculations, AI birth chart analysis, tarot readings, Oracle Wisdom conversations, pet scanning, payments, and subscription management.

## 📱 Download the App

[![Get it on Google Play](https://img.shields.io/badge/Google_Play-Download_App-414141?style=for-the-badge&logo=googleplay&logoColor=white)](https://play.google.com/store/apps/details?id=com.official.megy)

- **Website:** [megyai.com](https://megyai.com)
- **Android App:** [Download Megy AI](https://play.google.com/store/apps/details?id=com.official.megy)

---

## ✨ Features

### 🌌 AI & Spiritual Experiences

- **AI Birth Chart Analysis** — Personalized natal chart calculations and interpretations.
- **Daily Horoscope** — Daily astrological insights based on zodiac signs.
- **Oracle Wisdom** — AI-powered spiritual conversations with text, image, and audio support.
- **Tarot Readings** — Digital tarot card readings and interpretations.
- **Pet Scanner** — AI-powered pet analysis and image generation.
- **Cosmic Insights** — Astrological information and planetary event interpretations.

### 👤 Authentication & User Management

- User registration and login.
- JWT-based authentication.
- Email OTP verification.
- Password reset functionality.
- Cookie-based authentication.
- User profile management.
- Role-based access control.

### 💳 Payments & Subscriptions

- Stripe payment integration.
- Stripe webhook processing.
- RevenueCat integration for in-app purchases.
- Subscription pricing management.
- Subscription activation and renewal.
- Subscription cancellation and expiration.
- Transaction tracking.
- Referral management.
- Energy card management.
- Wishlist functionality.

### 🛠️ Administrative Management

- Admin and super admin authentication.
- Admin account management.
- User management.
- Admin notifications.
- Blog management.
- FAQ management.
- Legal document management.
- Contact form submissions.

### 📚 API Documentation

- Swagger UI integration.
- OpenAPI documentation.
- Postman collection.
- Interactive API testing.

---

## 🧰 Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express.js | REST API framework |
| TypeScript | Type-safe development |
| MongoDB | Database |
| Mongoose | Object data modeling |
| pnpm | Package management |
| Google Gemini AI | AI-powered conversations |
| Astronomy Engine | Astronomical calculations |
| Stripe | Payment processing |
| RevenueCat | In-app purchases and subscriptions |
| JWT | Authentication |
| bcrypt | Password hashing |
| Multer | File uploads |
| Nodemailer | Email services |
| Swagger UI | API documentation |
| Jest | Testing |
| Prettier | Code formatting |
| tsx | TypeScript development runtime |

---

## 📁 Project Structure

```text
shishir786-megy-ai-backend/
├── docs/
│   └── swagger/
│       ├── admin.swagger.ts
│       ├── auth.swagger.ts
│       ├── config.ts
│       ├── copyright.swagger.ts
│       ├── express-template.postman_collection.json
│       ├── index.ts
│       └── users.swagger.ts
│
├── public/
│   ├── images/
│   ├── payment/
│   │   ├── cancel.html
│   │   └── success.html
│   ├── temp/
│   └── videos/
│
├── src/
│   ├── app.ts
│   ├── cors.ts
│   ├── server.ts
│   ├── admin/
│   ├── admin-notification/
│   ├── auth/
│   ├── blogs/
│   ├── contact/
│   ├── faq/
│   ├── horoscope/
│   ├── legal-doc/
│   ├── middlewares/
│   ├── oracle/
│   ├── payments/
│   ├── pet-scanner/
│   ├── referral/
│   ├── subscription/
│   ├── tarot/
│   ├── types/
│   ├── users/
│   ├── utility/
│   └── wishlist/
│
├── test/
│   └── README.md
├── .env-template
├── .env.example
├── jest.config.json
├── package.json
├── pnpm-workspace.yaml
├── test-direct.ts
├── test-planets.ts
└── tsconfig.json
```

---

## 🧩 Architecture

The application follows a modular, feature-based architecture with separation of concerns.

```text
Mobile App / Web Application
             │
             ▼
         Express API
             │
             ▼
         Middleware
             │
             ▼
           Routes
             │
             ▼
        Controllers
             │
             ▼
          Services
             │
             ▼
       Mongoose Models
             │
             ▼
          MongoDB
```

### Module Structure

Each feature generally follows a consistent structure:

```text
module/
├── module.controller.ts
├── module.routes.ts
├── module.service.ts
├── dto/
│   └── module.dto.ts
└── schema/
    ├── module.interface.ts
    └── module.model.ts
```

| Component | Responsibility |
|---|---|
| Routes | API route definitions |
| Controllers | Request and response handling |
| Services | Business logic |
| DTOs | Data validation and transfer |
| Models | Database schemas |
| Interfaces | TypeScript type definitions |
| Middleware | Shared request processing |
| Seeders | Initial database data |

---

## 📦 Modules

| Module | Description |
|---|---|
| Admin | Administrative account management |
| Admin Notification | Administrative notifications |
| Auth | Registration, login, OTP, and password reset |
| Users | User profile and account management |
| Blogs | Blog content management |
| Contact | Contact form submissions |
| FAQ | Frequently asked questions |
| Horoscope | Horoscope and natal chart calculations |
| Legal Documents | Legal content management |
| Oracle | AI-powered multimodal conversations |
| Payments | Stripe payments and transactions |
| Pet Scanner | AI-powered pet scanning and image generation |
| Referral | Referral management |
| Subscription | Pricing and subscription management |
| Tarot | Tarot card readings |
| Wishlist | User wishlist management |

---

## 🚀 Getting Started

### Prerequisites

Make sure the following are installed:

- Node.js
- pnpm
- MongoDB or MongoDB Atlas
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/shishir786/shishir786-megy-ai-backend.git

cd shishir786-megy-ai-backend
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

Copy the environment template:

```bash
cp .env-template .env
```

Update the `.env` file with your actual configuration.

### 4. Start the Development Server

```bash
pnpm dev
```

### 5. Verify the Server

```bash
curl http://localhost:8080/
```

Expected response:

```json
{
  "status": "server running..."
}
```

---

## ⚙️ Environment Variables

The application requires environment configuration for the following services:

| Configuration | Purpose |
|---|---|
| Server | Port and application URLs |
| MongoDB | Database connection |
| JWT | Authentication and token configuration |
| Cookies | Session and cookie configuration |
| OTP | Email verification |
| Email | Transactional email delivery |
| CORS | Allowed application origins |
| Rate Limiting | Request limits |
| Super Admin | Initial administrator configuration |
| Google Gemini | AI functionality |
| Stripe | Payment processing |
| RevenueCat | In-app subscription management |
| Cloudinary | Media storage |

Refer to `.env.example` and `.env-template` for configuration details.

> **Important:** Never commit real credentials, API keys, database connection strings, or `.env` files to GitHub.

---

## 📜 Available Scripts

### Development

```bash
pnpm dev
```

Starts the development server with automatic reload.

### Build

```bash
pnpm build
```

Compiles TypeScript into JavaScript.

### Production

```bash
pnpm start
```

Starts the compiled production server.

### Clean Build

```bash
pnpm clean
```

### Type Checking

```bash
pnpm type-check
```

### Code Formatting

```bash
pnpm format
```

```bash
pnpm format:check
```

### Testing

```bash
pnpm test
```

```bash
pnpm test:watch
```

```bash
pnpm test:coverage
```

---

## 🌱 Database Seeders

### Subscription Pricing Seeder

```bash
pnpm subscription:seed
pnpm subscription:list
pnpm subscription:remove
```

### Tarot Card Seeder

```bash
pnpm tarot:seed
pnpm tarot:list
pnpm tarot:remove
```

> Seeder removal commands modify database records. Use them carefully, especially in production.

---

## 📖 Swagger API Documentation

Start the backend server and open:

```text
http://localhost:8080/api-docs
```

Swagger UI provides an interactive interface for exploring and testing documented API functionality.

### Postman Collection

Import the collection into Postman:

```text
docs/swagger/express-template.postman_collection.json
```

---

## 🌌 Astrology & Horoscope Engine

The astrology module uses Astronomy Engine for astronomical calculations.

### Supported Calculations

- Sun sign.
- Moon sign.
- Ascendant.
- Midheaven (MC).
- Planetary positions.
- Zodiac signs and degrees.
- Retrograde planetary movement.
- Natal birth charts.
- Daily horoscopes.
- Time zone and geographical location handling.

### Planetary Position Verification

The project includes standalone verification scripts:

```bash
pnpm exec tsx test-direct.ts
```

```bash
pnpm exec tsx test-planets.ts
```

---

## 🤖 Oracle Wisdom

Oracle Wisdom provides personalized AI-powered spiritual conversations using Google Gemini.

### Supported Inputs

- Text messages.
- Image uploads.
- Audio uploads.

### Supported Outputs

- AI-generated text responses.
- Audio response URLs.
- Speaking status.
- Persistent conversation history.

---

## 🐾 Pet Scanner

The Pet Scanner module provides AI-assisted pet analysis and image generation.

### Features

- Pet scanning.
- AI-assisted pet analysis.
- Pet breed identification.
- Pet aura interpretation.
- AI-generated pet imagery.
- Pet scan history.

---

## 🃏 Tarot Readings

The Tarot module supports digital tarot card experiences.

### Features

- Daily one-card readings.
- Three-card spreads.
- Celtic Cross readings.
- Tarot card management.
- Tarot card seeding.
- Card interpretations.

---

## 💳 Payment & Subscription System

### Stripe

- Payment processing.
- Transaction management.
- Webhook handling.
- Payment success and cancellation pages.

### RevenueCat

- In-app purchase integration.
- Subscription activation.
- Subscription renewal.
- Subscription cancellation.
- Subscription expiration.
- Transaction tracking.

### Subscription Documentation

Additional implementation documentation is available at:

```text
src/subscription/IAP_IMPLEMENTATION.md
src/subscription/PRICING_TO_PURCHASE_FLOW.md
```

---

## 🛡️ Middleware

| Middleware | Purpose |
|---|---|
| `auth.middleware.ts` | User authentication |
| `admin-auth.middleware.ts` | Admin authentication |
| `role.middleware.ts` | Role-based access control |
| `superadmin.middleware.ts` | Super admin authorization |
| `multer.middleware.ts` | File upload handling |

The application also includes:

- CORS configuration.
- Request rate limiting.
- Cookie parsing.
- Centralized error handling.
- Request validation.

---

## 📂 Static File Storage

Public assets are stored in:

```text
public/
├── images/
├── videos/
├── temp/
└── payment/
```

Static files are served through Express.

---

## 🧪 Testing

The project uses Jest for testing.

### Run Tests

```bash
pnpm test
```

### Watch Mode

```bash
pnpm test:watch
```

### Coverage Report

```bash
pnpm test:coverage
```

---

## 🏗️ Production Build

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

---

## 📄 Utility Services

```text
src/utility/
├── api-error.ts
├── api-response.ts
├── async-handler.ts
├── currency-detector.ts
├── db-connect.ts
├── email-service.ts
├── global-error-handler.ts
├── local-storage.ts
├── otp-service.ts
└── dto/
```

These utilities provide reusable functionality across the application.

---

## 🛠️ Development Guidelines

- Follow the modular architecture.
- Keep business logic inside service files.
- Handle requests and responses inside controllers.
- Define routes in dedicated route files.
- Use DTOs for request validation.
- Maintain TypeScript interfaces.
- Update Swagger documentation when adding routes.
- Use centralized error handling.
- Keep environment variables outside source control.

---

## 🔗 Related Projects

- Megy AI Landing Page
- Megy AI Mobile Application
- Megy AI Admin Dashboard

---

## 🌐 Links

- **Website:** [https://megyai.com](https://megyai.com)
- **Google Play:** [Megy AI — Download App](https://play.google.com/store/apps/details?id=com.official.megy)

---

## 👨‍💻 Author

**Shishir**

- GitHub: [shishir786](https://github.com/shishir786)

---

## 📜 License

This project is licensed under the ISC License.
