# Quick Setup Guide - Payment & Referral System

## Step 1: Install Dependencies

```bash
pnpm add stripe
pnpm add -D @types/stripe
```

## Step 2: Add Environment Variables

Add to your `.env` file:

```env
# Stripe Keys (Get from: https://dashboard.stripe.com/apikeys)
STRIPE_SECRET_KEY=sk_test_your_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Optional: If you have a fixed subscription price
STRIPE_SUBSCRIPTION_PRICE_ID=price_your_price_id
```

## Step 3: Set Up Stripe Webhook

1. Go to: https://dashboard.stripe.com/webhooks
2. Click "Add endpoint"
3. URL: `https://your-api-domain.com/api/v1/webhooks/stripe`
4. Select these events:
   - ✅ checkout.session.completed
   - ✅ invoice.paid
   - ✅ invoice.payment_failed
   - ✅ customer.subscription.deleted
5. Copy the "Signing secret" and add to `.env` as `STRIPE_WEBHOOK_SECRET`

## Step 4: Test Locally with Stripe CLI

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks to your local server
stripe listen --forward-to localhost:3000/api/v1/webhooks/stripe
```

## Step 5: Create Subscription Product in Stripe (Optional)

If you want to offer monthly subscriptions:

1. Go to: https://dashboard.stripe.com/products
2. Click "Add product"
3. Name: "Monthly Premium Subscription"
4. Set recurring price (e.g., €9.99/month)
5. Copy the Price ID (starts with `price_...`)
6. Use this Price ID when calling `/payments/create-subscription-session`

## Step 6: Test the System

### Test Energy Card Purchase

```bash
# Get JWT token first by logging in
curl -X POST http://localhost:3000/api/v1/payments/create-energy-card-session \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "successUrl": "http://localhost:3000/success",
    "cancelUrl": "http://localhost:3000/cancel",
    "referralCode": "OPTIONAL_CODE"
  }'
```

### Check Remaining Cards

```bash
curl http://localhost:3000/api/v1/payments/energy-card/remaining
```

### Check Referral Stats

```bash
curl http://localhost:3000/api/v1/referral/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## API Endpoints Summary

| Endpoint                                       | Method | Auth | Description                          |
| ---------------------------------------------- | ------ | ---- | ------------------------------------ |
| `/api/v1/payments/create-subscription-session` | POST   | ✅   | Create monthly subscription checkout |
| `/api/v1/payments/create-energy-card-session`  | POST   | ✅   | Create €400 energy card checkout     |
| `/api/v1/payments/energy-card/remaining`       | GET    | ❌   | Get remaining cards (public)         |
| `/api/v1/webhooks/stripe`                      | POST   | ❌   | Stripe webhook handler               |
| `/api/v1/referral/me`                          | GET    | ✅   | Get user's referral stats            |

## Important Notes

⚠️ **Webhook Route Order:** The webhook route is registered BEFORE `express.json()` in `app.ts` to receive raw body for signature verification.

⚠️ **Card Limit:** The system enforces a hard limit of 1000 Energy Cards. Check availability before offering purchase.

⚠️ **Referral Rules:**

- Only Energy Card purchases count as referrals
- Monthly subscriptions DO NOT count
- Self-referral is blocked
- Each user can only use one referral code

⚠️ **Testing:** Use Stripe test mode keys (start with `sk_test_`) for development

## Troubleshooting

**Webhook fails with "Invalid signature":**

- Make sure `STRIPE_WEBHOOK_SECRET` is correct
- Verify the webhook route receives raw body
- Check webhook endpoint is registered before `express.json()`

**"Energy Card sold out" but count is < 1000:**

- Check database for EnergyCard records
- Run: `db.energycards.countDocuments({ status: "paid" })`

**Referral not counting:**

- Referrals only count for Energy Card purchases (€400)
- Monthly subscriptions don't count as referrals
- Check logs for transaction errors

## Next Steps

1. ✅ Install Stripe package
2. ✅ Add environment variables
3. ✅ Set up webhook in Stripe Dashboard
4. ✅ Test with Stripe test cards: `4242 4242 4242 4242`
5. ✅ Monitor first purchases
6. ✅ Switch to live mode for production

For detailed documentation, see: [PAYMENT_SYSTEM_DOCUMENTATION.md](./PAYMENT_SYSTEM_DOCUMENTATION.md)
