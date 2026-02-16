#!/bin/bash

# Payment & Referral System - Installation Script
# This script installs the required Stripe package for the payment system

echo "🚀 Installing Stripe package..."
echo ""

# Install Stripe and TypeScript types
pnpm add stripe
pnpm add -D @types/stripe

echo ""
echo "✅ Installation complete!"
echo ""
echo "📝 Next steps:"
echo ""
echo "1. Add environment variables to your .env file:"
echo "   STRIPE_SECRET_KEY=sk_test_your_key_here"
echo "   STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here"
echo ""
echo "2. Configure Stripe webhook:"
echo "   - Visit: https://dashboard.stripe.com/webhooks"
echo "   - Add endpoint: https://your-domain.com/api/v1/webhooks/stripe"
echo "   - Select events: checkout.session.completed, invoice.paid, invoice.payment_failed, customer.subscription.deleted"
echo ""
echo "3. Test locally with Stripe CLI:"
echo "   stripe listen --forward-to localhost:3000/api/v1/webhooks/stripe"
echo ""
echo "4. Start your server:"
echo "   pnpm dev"
echo ""
echo "📚 Documentation:"
echo "   - Quick Setup: QUICK_SETUP_PAYMENT.md"
echo "   - Full Docs: PAYMENT_SYSTEM_DOCUMENTATION.md"
echo "   - Summary: PAYMENT_IMPLEMENTATION_COMPLETE.md"
echo ""
