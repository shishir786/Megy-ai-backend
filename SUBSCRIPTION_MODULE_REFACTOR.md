# Subscription Module - Refactored ✅

## What Changed

Moved pricing configuration from generic "settings" to dedicated **subscription module** with proper seeder file.

---

## New Structure

```
src/subscription/
├── dto/
│   └── subscription-pricing.dto.ts
├── schema/
│   ├── subscription-pricing.interface.ts
│   └── subscription-pricing.model.ts
├── subscription.controller.ts
├── subscription.routes.ts
├── subscription.service.ts
└── subscription.seeder.ts               ✅ New seeder file
```

---

## Seeder Commands

Just like admin seeder, you now have subscription seeder:

### Seed Default Pricing
```bash
npm run subscription:seed
```

Seeds:
- Subscription: €100/month (10000 cents)
- Energy Card: €400 one-time (40000 cents)
- Max Energy Cards: 1000
- Referral Milestone: 10

### Remove Pricing
```bash
npm run subscription:remove
```

### List Current Pricing
```bash
npm run subscription:list
```

---

## Updated API Endpoints

### Public Routes

**Get Pricing** (for users to see prices)
```
GET /api/v1/subscription/pricing
```

Response:
```json
{
  "subscriptionPriceEuros": 100,
  "subscriptionPriceCents": 10000,
  "energyCardPriceEuros": 400,
  "energyCardPriceCents": 40000,
  "maxEnergyCards": 1000,
  "referralMilestone": 10,
  "currency": "EUR"
}
```

### Admin Routes

**Get Pricing** (admin view)
```
GET /api/v1/admin/subscription/pricing
Authorization: Bearer ADMIN_TOKEN
```

**Update Subscription Price**
```
PUT /api/v1/admin/subscription/subscription-price
Authorization: Bearer ADMIN_TOKEN

{
  "priceInEuros": 150
}
```

**Update Energy Card Price**
```
PUT /api/v1/admin/subscription/energy-card-price
Authorization: Bearer ADMIN_TOKEN

{
  "priceInEuros": 500
}
```

---

## Setup Instructions

### 1. Run the Seeder

```bash
npm run subscription:seed
```

Output:
```
✅ Connected to MongoDB
✅ Subscription pricing seeded successfully!
   Subscription Price: €100
   Energy Card Price: €400
   Max Energy Cards: 1000
   Referral Milestone: 10
📦 Database connection closed
```

### 2. Check Seeded Data

```bash
npm run subscription:list
```

### 3. Start Server

```bash
npm run dev
```

Server will start without auto-initializing (cleaner approach using seeder).

---

## Database Model

### SubscriptionPricing Collection

```typescript
{
  subscriptionPriceCents: 10000,     // €100
  energyCardPriceCents: 40000,       // €400
  maxEnergyCards: 1000,
  referralMilestone: 10,
  updatedBy: "admin_id",             // Track who changed it
  createdAt: Date,
  updatedAt: Date
}
```

**Note:** Only ONE document exists in this collection (singleton pattern).

---

## Changes from Old System

| Old (Settings) | New (Subscription) |
|----------------|-------------------|
| `/api/v1/settings/subscription-price` | `/api/v1/subscription/pricing` |
| `/api/v1/admin/settings` | `/api/v1/admin/subscription/pricing` |
| `/api/v1/admin/settings/subscription-price` | `/api/v1/admin/subscription/subscription-price` |
| Auto-initialized in server.ts | Manual seeding with npm script |
| Generic settings for many things | Dedicated to subscription pricing |

---

## Benefits

✅ **Proper Module Organization** - subscription config in subscription module
✅ **Seeder Pattern** - consistent with admin.seeder.ts  pattern
✅ **Manual Control** - seed when you need, not auto
✅ **Cleaner Startup** - server.ts doesn't initialize data
✅ **Both Prices Managed** - subscription AND energy card prices
✅ **npm Scripts** - easy seed/remove/list commands

---

## Example Usage

### Admin Changes Subscription Price

```bash
curl -X PUT http://localhost:3000/api/v1/admin/subscription/subscription-price \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"priceInEuros": 150}'
```

### Admin Changes Energy Card Price

```bash
curl -X PUT http://localhost:3000/api/v1/admin/subscription/energy-card-price \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"priceInEuros": 500}'
```

### User Checks Pricing

```bash
curl http://localhost:3000/api/v1/subscription/pricing
```

---

## Frontend Integration

```javascript
// Display pricing to users
async function loadPricing() {
  const response = await fetch('/api/v1/subscription/pricing');
  const { data } = await response.json();

  document.getElementById('monthly-price').textContent =
    `€${data.subscriptionPriceEuros}/month`;

  document.getElementById('energy-card-price').textContent =
    `€${data.energyCardPriceEuros}`;
}

// Admin update subscription price
async function updateSubscriptionPrice(newPrice) {
  const response = await fetch('/api/v1/admin/subscription/subscription-price', {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ priceInEuros: newPrice })
  });

  if (response.ok) {
    alert('Subscription price updated!');
  }
}
```

---

## Summary

✅ **Moved** settings → subscription module
✅ **Created** subscription.seeder.ts (like admin seeder)
✅ **Added** npm scripts: subscription:seed, subscription:remove, subscription:list
✅ **Updated** all imports and references
✅ **Removed** old settings module
✅ **Both prices** now manageable by admin

**To use:** Run `npm run subscription:seed` to initialize default pricing! 🚀
