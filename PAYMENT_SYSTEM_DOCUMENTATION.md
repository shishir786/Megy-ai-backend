# Payment & Referral System Documentation

## Overview

This backend system implements a dual payment model with a referral system:

1. **Monthly Subscription** - Recurring Stripe subscription
2. **Energy Card** - One-time €400 payment (limited to 1000 cards)

---

## Installation

### 1. Install Stripe Dependency

```bash
pnpm add stripe
pnpm add -D @types/stripe
```

### 2. Environment Variables

Add these variables to your `.env` file:

```env
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Optional: Stripe Price ID for subscription (if using)
STRIPE_SUBSCRIPTION_PRICE_ID=price_your_price_id
```

---

## Database Schema Changes

### User Model (Updated)

New fields added to User schema:

```typescript
stripeCustomerId: string           // Stripe customer ID
subscriptionStatus: enum           // "free" | "active" | "canceled"
isLifetime: boolean                // Energy Card holders
referralCode: string               // Unique referral code (auto-generated)
referredBy: ObjectId              // Reference to referrer
successfulReferrals: number       // Count of successful referrals
totalCommissionEarned: number     // Total commission (for future use)
```

### EnergyCard Model (New)

```typescript
userId: ObjectId                  // User who purchased
stripePaymentIntentId: string     // Stripe payment intent ID
amount: number                    // Always 400 (€400)
status: enum                      // "paid" | "refunded"
createdAt: Date
updatedAt: Date
```

### Referral Model (New)

```typescript
referrerId: ObjectId              // User who referred
referredUserId: ObjectId          // User who was referred
energyCardId: ObjectId            // Energy card purchase
status: enum                      // "confirmed"
createdAt: Date
updatedAt: Date
```

---

## API Endpoints

### Payment Endpoints

#### 1. Create Subscription Session

**POST** `/api/v1/payments/create-subscription-session`

**Auth Required:** Yes

**Body:**

```json
{
  "priceId": "price_1234567890",
  "successUrl": "https://yoursite.com/success",
  "cancelUrl": "https://yoursite.com/cancel"
}
```

**Response:**

```json
{
  "statusCode": 200,
  "data": {
    "sessionId": "cs_test_...",
    "url": "https://checkout.stripe.com/..."
  },
  "message": "Subscription checkout session created successfully"
}
```

---

#### 2. Create Energy Card Session

**POST** `/api/v1/payments/create-energy-card-session`

**Auth Required:** Yes

**Body:**

```json
{
  "successUrl": "https://yoursite.com/success",
  "cancelUrl": "https://yoursite.com/cancel",
  "referralCode": "ABCD1234" // Optional
}
```

**Response:**

```json
{
  "statusCode": 200,
  "data": {
    "sessionId": "cs_test_...",
    "url": "https://checkout.stripe.com/..."
  },
  "message": "Energy Card checkout session created successfully"
}
```

**Business Rules:**

- Checks if 1000 cards have been sold
- Prevents duplicate purchases
- Validates referral code if provided
- Prevents self-referral

---

#### 3. Get Remaining Energy Cards

**GET** `/api/v1/payments/energy-card/remaining`

**Auth Required:** No

**Response:**

```json
{
  "statusCode": 200,
  "data": {
    "remaining": 847,
    "total": 1000,
    "sold": 153
  },
  "message": "Remaining energy cards retrieved successfully"
}
```

---

### Referral Endpoints

#### 4. Get My Referral Stats

**GET** `/api/v1/referral/me`

**Auth Required:** Yes

**Response:**

```json
{
  "statusCode": 200,
  "data": {
    "successfulReferrals": 12,
    "milestoneReached": true,
    "totalCommissionEarned": 0,
    "extraReferralsBeyondTen": 2
  },
  "message": "Referral statistics retrieved successfully"
}
```

---

### Webhook Endpoint

#### 5. Stripe Webhook Handler

**POST** `/api/v1/webhooks/stripe`

**Auth Required:** No (uses Stripe signature verification)

**Headers:**

```
stripe-signature: t=1234567890,v1=abc123...
```

**Handled Events:**

- `checkout.session.completed` - Activates subscription or processes energy card
- `invoice.paid` - Confirms subscription payment
- `invoice.payment_failed` - Handles failed subscription payment
- `customer.subscription.deleted` - Cancels subscription

---

## Stripe Webhook Setup

### 1. Create Webhook in Stripe Dashboard

1. Go to Stripe Dashboard → Developers → Webhooks
2. Click "Add endpoint"
3. Enter webhook URL: `https://yourapi.com/api/v1/webhooks/stripe`
4. Select events:
   - `checkout.session.completed`
   - `invoice.paid`
   - `invoice.payment_failed`
   - `customer.subscription.deleted`
5. Copy the webhook signing secret

### 2. Add Webhook Secret to .env

```env
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

---

## Business Logic Flow

### Monthly Subscription Flow

1. User calls `/payments/create-subscription-session`
2. Backend creates Stripe checkout session with `type: "subscription"`
3. User completes payment on Stripe
4. Stripe sends `checkout.session.completed` webhook
5. Backend updates user:
   - `subscriptionStatus = "active"`
   - `isPremiumMember = true`

### Energy Card Flow

1. User calls `/payments/create-energy-card-session` (optional referral code)
2. Backend validates:
   - Card availability (< 1000 sold)
   - User doesn't already have a card
   - Referral code is valid (if provided)
   - Not self-referral
3. Backend creates Stripe checkout session with `type: "energy_card"`
4. User completes €400 payment
5. Stripe sends `checkout.session.completed` webhook
6. Backend (in transaction):
   - Creates EnergyCard record
   - Updates user: `isLifetime = true`, `isPremiumMember = true`
   - If referral code provided:
     - Creates Referral record
     - Increments referrer's `successfulReferrals`
     - Updates referred user's `referredBy`

### Referral Rules

- Only Energy Card purchases count as referrals
- Subscriptions do NOT count
- Self-referral is blocked
- Duplicate referrals are prevented
- Milestone at 10 referrals (exposed via API)
- No automatic refunds

---

## Security Features

✅ **Webhook signature verification** - Prevents fake webhooks
✅ **Self-referral prevention** - Users can't refer themselves
✅ **Duplicate referral prevention** - Unique index on `referredUserId`
✅ **Transaction safety** - Energy card processing uses MongoDB transactions
✅ **Card limit enforcement** - Checks availability before and during payment
✅ **One card per user** - Prevents duplicate purchases

---

## Testing

### Test Subscription Payment

```typescript
// Frontend code
const response = await fetch("/api/v1/payments/create-subscription-session", {
  method: "POST",
  headers: {
    Authorization: "Bearer YOUR_TOKEN",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    priceId: "price_1234567890",
    successUrl: "http://localhost:3000/success",
    cancelUrl: "http://localhost:3000/cancel",
  }),
});

const { data } = await response.json();
window.location.href = data.url; // Redirect to Stripe
```

### Test Energy Card with Referral

```typescript
// Frontend code
const response = await fetch("/api/v1/payments/create-energy-card-session", {
  method: "POST",
  headers: {
    Authorization: "Bearer YOUR_TOKEN",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    successUrl: "http://localhost:3000/success",
    cancelUrl: "http://localhost:3000/cancel",
    referralCode: "ABCD1234", // Optional
  }),
});

const { data } = await response.json();
window.location.href = data.url; // Redirect to Stripe
```

### Test Webhook Locally

Use Stripe CLI to forward webhooks:

```bash
stripe listen --forward-to localhost:3000/api/v1/webhooks/stripe
```

---

## Error Handling

### Common Error Responses

**Energy Card Sold Out:**

```json
{
  "statusCode": 400,
  "message": "Energy Card sold out. All 1000 founding member cards have been claimed."
}
```

**Invalid Referral Code:**

```json
{
  "statusCode": 400,
  "message": "Invalid referral code"
}
```

**Self-Referral Attempt:**

```json
{
  "statusCode": 400,
  "message": "You cannot refer yourself"
}
```

**Already Has Energy Card:**

```json
{
  "statusCode": 400,
  "message": "You have already purchased an Energy Card"
}
```

---

## Production Checklist

- [ ] Add Stripe secret keys to production environment
- [ ] Configure Stripe webhook endpoint with production URL
- [ ] Test webhook signature verification
- [ ] Set up monitoring for payment failures
- [ ] Create Stripe price for monthly subscription
- [ ] Test card limit enforcement
- [ ] Verify transaction rollback on errors
- [ ] Set up alerts for when energy cards reach 900, 950, 999, 1000
- [ ] Add logging for all payment events
- [ ] Test referral tracking end-to-end

---

## File Structure

```
src/
├── payments/
│   ├── dto/
│   │   ├── payment.dto.ts          # Payment request/response DTOs
│   │   └── referral.dto.ts         # Referral DTOs
│   ├── schema/
│   │   ├── energy-card.interface.ts
│   │   ├── energy-card.model.ts
│   │   ├── referral.interface.ts
│   │   └── referral.model.ts
│   ├── payment.controller.ts       # Payment endpoints
│   ├── payment.routes.ts           # Payment routes
│   ├── payment.service.ts          # Business logic
│   └── stripe.service.ts           # Stripe integration
├── referral/
│   └── referral.routes.ts          # Referral routes
└── users/
    └── schema/
        ├── user.interface.ts       # Updated with payment fields
        └── user.model.ts           # Updated with payment fields
```

---

## Support

For issues or questions:

- Check Stripe webhook logs in Dashboard
- Review application logs for payment processing errors
- Verify environment variables are set correctly
- Test webhook signature verification
