/**
 * RevenueCat Integration Service
 * Handles subscription validation and management using RevenueCat's unified API
 */

import axios, { AxiosError } from "axios";
import ApiError from "../utility/api-error.js";

export interface RevenueCatCustomer {
  subscriberAttributes: Record<string, string>;
  subscriptions: Record<string, any>;
  entitlements: Record<string, any>;
  requestDateMs: number;
  firstSeen: string;
  originalAppUserId: string;
  managementUrl?: string;
}

export interface RevenueCatSubscription {
  expiresDate: string;
  purchaseDate: string;
  productIdentifier: string;
  isSandbox: boolean;
  originalTransactionId: string;
  isActive: boolean;
  periodType: string; // "trial", "normal", etc.
}

export interface RevenueCatEntitlement {
  expiresDate: string | null;
  purchaseDate: string;
  productIdentifier: string;
  isActive: boolean;
}

/**
 * Service for RevenueCat integration
 * Uses RevenueCat's unified API instead of direct App Store/Play Store calls
 */
export class RevenueCatService {
  private static readonly API_KEY = process.env.REVENUECAT_API_KEY || "";
  private static readonly API_URL = "https://api.revenuecat.com/v1";
  private static readonly HEADERS = {
    "X-Platform": "stripe",
    "X-Revenue-Cat-Client-Version": "3.0.0",
  };

  /**
   * Create or get customer in RevenueCat
   * Should be called when user first registers
   */
  static async initializeCustomer(
    userId: string,
    appUserId?: string,
  ): Promise<RevenueCatCustomer> {
    if (!this.API_KEY) {
      throw new ApiError(
        500,
        "REVENUECAT_API_KEY environment variable not set",
      );
    }

    try {
      const customerId = appUserId || userId;

      // RevenueCat automatically creates customer on first API call
      const response = await axios.get<{ subscriber: RevenueCatCustomer }>(
        `${this.API_URL}/subscribers/${customerId}`,
        {
          headers: {
            Authorization: `Bearer ${this.API_KEY}`,
            ...this.HEADERS,
          },
        },
      );

      return response.data.subscriber;
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 404) {
        // Customer doesn't exist yet, will be created on first purchase
        return {
          subscriberAttributes: {},
          subscriptions: {},
          entitlements: {},
          requestDateMs: Date.now(),
          firstSeen: new Date().toISOString(),
          originalAppUserId: appUserId || userId,
        };
      }

      if (error instanceof AxiosError) {
        throw new ApiError(400, `RevenueCat error: ${error.message}`);
      }

      throw new ApiError(400, "Failed to initialize customer with RevenueCat");
    }
  }

  /**
   * Get customer info from RevenueCat
   * Call this after mobile app sends RevenueCat customer ID
   */
  static async getCustomer(
    appUserId: string,
  ): Promise<RevenueCatCustomer> {
    if (!this.API_KEY) {
      throw new ApiError(
        500,
        "REVENUECAT_API_KEY environment variable not set",
      );
    }

    if (!appUserId) {
      throw new ApiError(400, "appUserId is required");
    }

    try {
      const response = await axios.get<{ subscriber: RevenueCatCustomer }>(
        `${this.API_URL}/subscribers/${appUserId}`,
        {
          headers: {
            Authorization: `Bearer ${this.API_KEY}`,
            ...this.HEADERS,
          },
        },
      );

      return response.data.subscriber;
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 404) {
        throw new ApiError(
          404,
          "Customer not found in RevenueCat. Ensure app sends correct ID.",
        );
      }

      if (error instanceof AxiosError) {
        throw new ApiError(400, `RevenueCat error: ${error.message}`);
      }

      throw new ApiError(400, "Failed to get customer info from RevenueCat");
    }
  }

  /**
   * Check if user has active subscription
   * Returns true if any entitlement is active
   */
  static async hasActiveSubscription(appUserId: string): Promise<boolean> {
    const customer = await this.getCustomer(appUserId);

    // Check if any entitlement is active
    for (const entitlement of Object.values(customer.entitlements)) {
      const ent = entitlement as RevenueCatEntitlement;
      if (ent.isActive) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get user's active subscriptions
   */
  static async getActiveSubscriptions(
    appUserId: string,
  ): Promise<RevenueCatSubscription[]> {
    const customer = await this.getCustomer(appUserId);

    const activeSubscriptions = Object.values(customer.subscriptions).filter(
      (sub: any) => sub.isActive,
    ) as RevenueCatSubscription[];

    return activeSubscriptions;
  }

  /**
   * Get user's active entitlements
   * Entitlements represent access levels (e.g., "premium", "pro")
   */
  static async getActiveEntitlements(appUserId: string): Promise<string[]> {
    const customer = await this.getCustomer(appUserId);

    const activeEntitlements = Object.entries(customer.entitlements)
      .filter(([_, ent]: [string, any]) => ent.isActive)
      .map(([name, _]) => name);

    return activeEntitlements;
  }

  /**
   * Get subscription expiry date
   */
  static async getSubscriptionExpiryDate(appUserId: string): Promise<Date | null> {
    const subscriptions = await this.getActiveSubscriptions(appUserId);

    if (subscriptions.length === 0) {
      return null;
    }

    // Return the latest expiry date
    const latest = subscriptions.reduce((prev, current) => {
      return new Date(current.expiresDate) > new Date(prev.expiresDate)
        ? current
        : prev;
    });

    return new Date(latest.expiresDate);
  }

  /**
   * Set custom attributes for subscriber
   * Useful for tracking custom data like user preferences
   */
  static async setSubscriberAttributes(
    appUserId: string,
    attributes: Record<string, string>,
  ): Promise<void> {
    if (!this.API_KEY) {
      throw new ApiError(
        500,
        "REVENUECAT_API_KEY environment variable not set",
      );
    }

    try {
      await axios.post(
        `${this.API_URL}/subscribers/${appUserId}/attributes`,
        {
          attributes,
        },
        {
          headers: {
            Authorization: `Bearer ${this.API_KEY}`,
            ...this.HEADERS,
          },
        },
      );
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new ApiError(400, `Failed to set attributes: ${error.message}`);
      }

      throw new ApiError(400, "Failed to set subscriber attributes");
    }
  }

  /**
   * Verify purchase from mobile app
   * Called after user completes purchase in app
   * RevenueCat handles the store receipt validation internally
   */
  static async verifyPurchase(
    appUserId: string,
    _receipt: string,
    _platform: "ios" | "android",
  ): Promise<{ success: boolean; subscriptions: RevenueCatSubscription[] }> {
    if (!this.API_KEY) {
      throw new ApiError(
        500,
        "REVENUECAT_API_KEY environment variable not set",
      );
    }

    try {
      // Note: In most cases, you don't need to manually verify
      // RevenueCat SDK handles this automatically from mobile app
      // This is for manual server-side verification if needed

      const subscriptions = await this.getActiveSubscriptions(appUserId);

      return {
        success: subscriptions.length > 0,
        subscriptions,
      };
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      throw new ApiError(400, "Failed to verify purchase");
    }
  }

  /**
   * Parse RevenueCat webhook event
   * Used to handle subscription events from RevenueCat
   */
  static parseWebhookEvent(body: any): {
    event: string;
    appUserId: string;
    customerId: string;
    expiresDate?: string;
    productIdentifier?: string;
  } {
    const { event, subscriber } = body;

    return {
      event,
      appUserId: subscriber.original_app_user_id,
      customerId: subscriber.app_user_id || subscriber.original_app_user_id,
      expiresDate: subscriber.subscriptions?.expiresDate,
      productIdentifier: subscriber.subscriptions?.productIdentifier,
    };
  }

  /**
   * Get available products/subscriptions
   * Useful for displaying offerings to user
   */
  static async getOfferings(appId: string): Promise<any> {
    if (!this.API_KEY) {
      throw new ApiError(
        500,
        "REVENUECAT_API_KEY environment variable not set",
      );
    }

    try {
      const response = await axios.get(
        `${this.API_URL}/offerings`,
        {
          headers: {
            Authorization: `Bearer ${this.API_KEY}`,
            ...this.HEADERS,
          },
          params: {
            app_user_id: appId,
          },
        },
      );

      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new ApiError(400, `Failed to get offerings: ${error.message}`);
      }

      throw new ApiError(400, "Failed to get offerings");
    }
  }
}
