# Dynamic Subscription Pricing - Feature Documentation

## Overview

The subscription pricing system is now **dynamic and configurable**. Admins can change the monthly subscription price through the API without code changes.

**Default Price:** €100/month

---

## What Changed

### 1. Settings System Created

A new settings module that stores configurable values in MongoDB:

- Subscription price
- Energy card price
- Max energy cards
- Referral milestone

### 2. Admin Can Change Price

Admins can update subscription price via API endpoint.

### 3. No More Hardcoded Price IDs

Instead of requiring Stripe Price IDs, the system dynamically creates checkout sessions with the current price from settings.

---

## API Endpoints

### For Users (Public)

#### Get Current Subscription Price

**GET** `/api/v1/settings/subscription-price`

**Auth Required:** No

**Response:**

```json
{
  "statusCode": 200,
  "data": {
    "priceInEuros": 100,
    "priceInCents": 10000,
    "currency": "EUR"
  },
  "message": "Subscription price retrieved successfully"
}
```

---

### For Admins

#### Get All Settings

**GET** `/api/v1/admin/settings`

**Auth Required:** Yes (Admin JWT)

**Response:**

```json
{
  "statusCode": 200,
  "data": [
    {
      "key": "subscription_price_cents",
      "value": 10000,
      "description": "Monthly subscription price in cents",
      "updatedBy": "admin_id",
      "updatedAt": "2026-02-17T10:30:00.000Z"
    },
    {
      "key": "energy_card_price_cents",
      "value": 40000,
      "description": "Energy Card one-time price in cents",
      "updatedBy": null,
      "updatedAt": "2026-02-17T10:00:00.000Z"
    }
  ],
  "message": "Settings retrieved successfully"
}
```

#### Update Subscription Price

**PUT** `/api/v1/admin/settings/subscription-price`

**Auth Required:** Yes (Admin JWT)

**Body:**

```json
{
  "priceInEuros": 150
}
```

**Response:**

```json
{
  "statusCode": 200,
  "data": {
    "priceInEuros": 150,
    "priceInCents": 15000
  },
  "message": "Subscription price updated successfully"
}
```

**Validation:**

- Minimum: €1.00 (100 cents)
- Maximum: €1000.00 (100,000 cents)

---

## How It Works

### Before (Old System)

```javascript
// Admin had to create Price in Stripe Dashboard
// Get Price ID: price_1234567890
// Frontend sends priceId in request

POST /api/v1/payments/create-subscription-session
{
  "priceId": "price_1234567890",  // Required!
  "successUrl": "...",
  "cancelUrl": "..."
}
```

### After (New System)

```javascript
// No priceId needed!
// System fetches current price from settings

POST /api/v1/payments/create-subscription-session
{
  "successUrl": "...",
  "cancelUrl": "..."
}

// Backend automatically:
// 1. Fetches current price from MongoDB settings
// 2. Creates Stripe checkout with that price
// 3. Price is always up-to-date
```

---

## Database Schema

### Settings Collection

```typescript
{
  key: string; // Unique setting identifier
  value: any; // Setting value (any type)
  description: string; // Human-readable description
  updatedBy: string; // Admin ID who last updated
  createdAt: Date;
  updatedAt: Date;
}
```

### Default Settings

Created automatically on server startup:

```javascript
{
  subscription_price_cents: 10000,      // €100
  energy_card_price_cents: 40000,       // €400
  max_energy_cards: 1000,
  referral_milestone: 10
}
```

---

## Example Usage

### Admin Changes Price

```bash
# Admin changes subscription from €100 to €150
curl -X PUT http://localhost:3000/api/v1/admin/settings/subscription-price \
  -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "priceInEuros": 150
  }'
```

### User Creates Subscription

```bash
# User creates subscription (automatically uses €150)
curl -X POST http://localhost:3000/api/v1/payments/create-subscription-session \
  -H "Authorization: Bearer USER_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "successUrl": "https://yoursite.com/success",
    "cancelUrl": "https://yoursite.com/cancel"
  }'

# Backend fetches €150 from settings
# Creates Stripe checkout with €150
# User pays €150
```

---

## Frontend Integration

### Display Current Price

```javascript
// Fetch and display current subscription price
async function displaySubscriptionPrice() {
  const response = await fetch("/api/v1/settings/subscription-price");
  const { data } = await response.json();

  document.getElementById("price").textContent = `€${data.priceInEuros}/month`;
}
```

### Admin Update Price

```javascript
// Admin form to update price
async function updatePrice(newPrice) {
  const response = await fetch("/api/v1/admin/settings/subscription-price", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      priceInEuros: newPrice,
    }),
  });

  const { data } = await response.json();
  alert(`Price updated to €${data.priceInEuros}`);
}
```

---

## Files Created

```
src/
├── settings/
│   ├── dto/
│   │   └── settings.dto.ts          ✅ Created
│   ├── schema/
│   │   ├── settings.interface.ts   ✅ Created
│   │   └── settings.model.ts       ✅ Created
│   ├── settings.controller.ts      ✅ Created
│   ├── settings.routes.ts          ✅ Created
│   └── settings.service.ts         ✅ Created
```

## Files Modified

```
src/
├── admin/
│   └── admin.routes.ts              ✅ Updated (added settings routes)
├── app.ts                           ✅ Updated (added settings routes)
├── server.ts                        ✅ Updated (initialize settings)
├── payments/
│   ├── dto/
│   │   └── payment.dto.ts          ✅ Updated (removed priceId)
│   ├── payment.controller.ts       ✅ Updated (no priceId required)
│   ├── payment.service.ts          ✅ Updated (fetch price from settings)
│   └── stripe.service.ts           ✅ Updated (dynamic price creation)
```

---

## Benefits

✅ **No Code Deployments** - Change price without redeploying
✅ **Instant Updates** - New price applies immediately
✅ **Audit Trail** - Track who changed price and when
✅ **Validation** - Prevents invalid prices (too low/high)
✅ **Centralized** - One place to manage all configurable values
✅ **No Stripe Dashboard** - No need to create Price objects in Stripe
✅ **Flexible** - Easy to add more configurable settings

---

## Security

✅ **Admin Only** - Only admins can change prices
✅ **Validation** - Price must be between €1 and €1000
✅ **Audit Log** - Tracks who made changes
✅ **Public Read** - Users can see current price (transparency)

---

## Migration Notes

### If You Have Existing Code

**Old API Call:**

```javascript
// BEFORE - Required priceId
{
  "priceId": "price_1234567890",
  "successUrl": "...",
  "cancelUrl": "..."
}
```

**New API Call:**

```javascript
// AFTER - No priceId needed
{
  "successUrl": "...",
  "cancelUrl": "..."
}
```

**Action Required:**

- Remove `priceId` from frontend requests
- Price is now fetched automatically from settings

---

## Testing

### Test Price Update

```bash
# 1. Check current price
curl http://localhost:3000/api/v1/settings/subscription-price

# 2. Login as admin
curl -X POST http://localhost:3000/api/v1/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "password"}'

# 3. Update price to €200
curl -X PUT http://localhost:3000/api/v1/admin/settings/subscription-price \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"priceInEuros": 200}'

# 4. Verify new price
curl http://localhost:3000/api/v1/settings/subscription-price
```

---

## Admin Dashboard Example

```html
<!-- Admin Settings Panel -->
<div class="settings-panel">
  <h3>Subscription Settings</h3>

  <div class="setting-item">
    <label>Monthly Subscription Price (€)</label>
    <input
      type="number"
      id="subscription-price"
      min="1"
      max="1000"
      step="0.01"
    />
    <button onclick="updateSubscriptionPrice()">Update Price</button>
  </div>

  <div class="current-price">
    Current: <span id="current-price">€100</span>/month
  </div>
</div>

<script>
  async function updateSubscriptionPrice() {
    const price = document.getElementById("subscription-price").value;

    const response = await fetch("/api/v1/admin/settings/subscription-price", {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${getAdminToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ priceInEuros: parseFloat(price) }),
    });

    if (response.ok) {
      alert("Price updated successfully!");
      loadCurrentPrice();
    }
  }

  async function loadCurrentPrice() {
    const response = await fetch("/api/v1/settings/subscription-price");
    const { data } = await response.json();
    document.getElementById("current-price").textContent =
      `€${data.priceInEuros}`;
  }
</script>
```

---

## Summary

🎯 **Default Price:** €100/month
🔧 **Admin Control:** Change price via API
🚀 **No Deployments:** Updates take effect immediately
📊 **Tracking:** Full audit trail of changes
✅ **Validated:** Price must be €1-€1000

**Next Steps:**

1. Server auto-initializes settings on startup
2. Default price is €100
3. Admin can change it anytime via API
4. Users always get the latest price

For complete payment system docs, see: [PAYMENT_SYSTEM_DOCUMENTATION.md](./PAYMENT_SYSTEM_DOCUMENTATION.md)
