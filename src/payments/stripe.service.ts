import Stripe from "stripe";
import ApiError from "../utility/api-error.js";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not defined in environment variables");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2026-01-28.clover",
  typescript: true,
});

export class StripeService {
  /**
   * Get or create Stripe customer for user
   */
  static async getOrCreateCustomer(
    userId: string,
    email: string,
    name: string,
  ): Promise<string> {
    try {
      // Check if customer already exists
      const customers = await stripe.customers.list({
        email: email,
        limit: 1,
      });

      if (customers.data.length > 0) {
        return customers.data[0].id;
      }

      // Create new customer
      const customer = await stripe.customers.create({
        email: email,
        name: name,
        metadata: {
          userId: userId,
        },
      });

      return customer.id;
    } catch (error) {
      console.error("Error in getOrCreateCustomer:", error);
      throw new ApiError(500, "Failed to create Stripe customer");
    }
  }

  /**
   * Create checkout session for monthly subscription
   */
  static async createSubscriptionCheckoutSession(
    customerId: string,
    priceId: string,
    successUrl: string,
    cancelUrl: string,
    userId: string,
  ): Promise<Stripe.Checkout.Session> {
    try {
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: "subscription",
        payment_method_types: ["card"],
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          userId: userId,
          type: "subscription",
        },
      });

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
    customerId: string,
    successUrl: string,
    cancelUrl: string,
    userId: string,
    referralCode?: string,
  ): Promise<Stripe.Checkout.Session> {
    try {
      const metadata: Record<string, string> = {
        userId: userId,
        type: "energy_card",
      };

      if (referralCode) {
        metadata.referralCode = referralCode;
      }

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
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

      return session;
    } catch (error) {
      console.error("Error creating energy card session:", error);
      throw new ApiError(500, "Failed to create energy card checkout session");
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

  /**
   * Cancel a subscription
   */
  static async cancelSubscription(
    subscriptionId: string,
  ): Promise<Stripe.Subscription> {
    try {
      return await stripe.subscriptions.cancel(subscriptionId);
    } catch (error) {
      console.error("Error canceling subscription:", error);
      throw new ApiError(500, "Failed to cancel subscription");
    }
  }

  /**
   * Get subscription details
   */
  static async getSubscription(
    subscriptionId: string,
  ): Promise<Stripe.Subscription> {
    try {
      return await stripe.subscriptions.retrieve(subscriptionId);
    } catch (error) {
      console.error("Error retrieving subscription:", error);
      throw new ApiError(500, "Failed to retrieve subscription");
    }
  }
}
