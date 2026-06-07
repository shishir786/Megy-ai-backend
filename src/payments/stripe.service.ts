import Stripe from "stripe";
import ApiError from "../utility/api-error.js";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not defined in environment variables");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2026-02-25.clover",
  typescript: true,
});

type CheckoutSubscriptionPlan = {
  id: string;
  name: string;
  type: "once" | "monthly" | "yearly";
  priceCents: number;
  description: string;
};

export class StripeService {
  /**
   * Create checkout session for monthly subscription (one-time payment)
   */
  static async createSubscriptionCheckoutSession(
    plan: CheckoutSubscriptionPlan,
    successUrl: string,
    cancelUrl: string,
    userId: string,
  ): Promise<Stripe.Checkout.Session> {
    console.log("[STRIPE] Creating subscription checkout session");
    try {
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "eur",
              product_data: {
                name: plan.name,
                description: plan.description || "Subscription payment",
              },
              unit_amount: plan.priceCents,
            },
            quantity: 1,
          },
        ],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          userId: userId,
          type: "subscription",
          planId: plan.id,
          planName: plan.name,
          planType: plan.type,
        },
      });

      console.log("[STRIPE] ✅ Subscription session created:", session.id);
      return session;
    } catch (error) {
      console.error("Error creating subscription session:", error);
      throw new ApiError(500, "Failed to create subscription checkout session");
    }
  }

  /**
   * Create checkout session for Energy Card (one-time payment)
   */
  static async createEnergyCardCheckoutSession(
    successUrl: string,
    cancelUrl: string,
    userId: string,
    referralCode?: string,
  ): Promise<Stripe.Checkout.Session> {
    console.log("[STRIPE] Creating energy card checkout session");
    try {
      const metadata: Record<string, string> = {
        userId: userId,
        type: "energy_card",
      };

      if (referralCode) {
        metadata.referralCode = referralCode;
      }

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "eur",
              product_data: {
                name: "Energy Card - Founding Member",
                description:
                  "Limited edition lifetime premium access (1 of 1000)",
              },
              unit_amount: 40000, // €400.00 in cents
            },
            quantity: 1,
          },
        ],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: metadata,
      });

      console.log("[STRIPE] ✅ Energy card session created:", session.id);
      return session;
    } catch (error) {
      console.error("Error creating energy card session:", error);
      throw new ApiError(500, "Failed to create energy card checkout session");
    }
  }

  /**
   * Get Stripe balance (available and pending earnings)
   */
  static async getBalance(): Promise<Stripe.Balance> {
    console.log("[STRIPE] Fetching balance for admin earnings");
    try {
      const balance = await stripe.balance.retrieve();
      return balance;
    } catch (error) {
      console.error("Error fetching stripe balance:", error);
      throw new ApiError(500, "Failed to retrieve Stripe earnings");
    }
  }

  /**
   * Get recent Stripe charges/transactions (Admin only)
   * Formatted for easy reading
   */
  static async getTransactions(limit: number = 50) {
    console.log(`[STRIPE] Fetching last ${limit} transactions`);
    try {
      const charges = await stripe.charges.list({ limit });

      const formattedTransactions = charges.data.map(charge => ({
        id: charge.id,
        amount: charge.amount / 100, // Convert cents to Euro
        currency: charge.currency.toUpperCase(),
        status: charge.status, // "succeeded", "failed", etc.
        created: new Date(charge.created * 1000).toISOString(),
        customerEmail: charge.billing_details?.email || "Unknown",
        customerName: charge.billing_details?.name || "Unknown",
        paymentMethod: charge.payment_method_details?.card?.brand || "Unknown",
        last4: charge.payment_method_details?.card?.last4 || "****",
        receiptUrl: charge.receipt_url,
        refunded: charge.refunded,
        amountRefunded: charge.amount_refunded / 100
      }));

      return {
        transactions: formattedTransactions,
        hasMore: charges.has_more
      };
    } catch (error) {
      console.error("Error fetching stripe transactions:", error);
      throw new ApiError(500, "Failed to retrieve Stripe transactions");
    }
  }

  /**
   * Verify webhook signature
   */
  static constructWebhookEvent(
    payload: Buffer,
    signature: string,
  ): Stripe.Event {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      throw new ApiError(500, "Webhook secret not configured");
    }

    try {
      return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (error) {
      console.error("Webhook signature verification failed:", error);
      throw new ApiError(400, "Invalid webhook signature");
    }
  }
}
