import mongoose from "mongoose";
import dotenv from "dotenv";
import { SubscriptionPricing } from "./schema/subscription-pricing.model.js";

dotenv.config();

const MONGODB_URI = `${process.env.MONGODB_URI}/${process.env.DB_NAME}`;

// Default pricing configuration
const DEFAULT_PRICING = {
  subscriptionPriceCents: 10000, // €100
  energyCardPriceCents: 40000, // €400
  maxEnergyCards: 1000,
  referralMilestone: 10,
};

async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    process.exit(1);
  }
}

async function seedPricing(): Promise<void> {
  try {
    // Check if pricing already exists
    const existingPricing = await SubscriptionPricing.findOne();

    if (existingPricing) {
      console.log("⚠️  Subscription pricing already exists:");
      console.log(
        `   Subscription: €${existingPricing.subscriptionPriceCents / 100}`,
      );
      console.log(
        `   Energy Card: €${existingPricing.energyCardPriceCents / 100}`,
      );
      console.log(`   Max Energy Cards: ${existingPricing.maxEnergyCards}`);
      console.log(`   Referral Milestone: ${existingPricing.referralMilestone}`);
      console.log("   Skipping seeding...");
      return;
    }

    // Create default pricing
    const pricing = await SubscriptionPricing.create(DEFAULT_PRICING);

    console.log("✅ Subscription pricing seeded successfully!");
    console.log(`   Subscription Price: €${pricing.subscriptionPriceCents / 100}`);
    console.log(`   Energy Card Price: €${pricing.energyCardPriceCents / 100}`);
    console.log(`   Max Energy Cards: ${pricing.maxEnergyCards}`);
    console.log(`   Referral Milestone: ${pricing.referralMilestone}`);
  } catch (error) {
    console.error("❌ Error seeding pricing:", error);
    throw error;
  }
}

async function removePricing(): Promise<void> {
  try {
    const result = await SubscriptionPricing.deleteMany({});
    console.log(`✅ Removed ${result.deletedCount} pricing configuration(s)`);
  } catch (error) {
    console.error("❌ Error removing pricing:", error);
    throw error;
  }
}

async function listPricing(): Promise<void> {
  try {
    const pricing = await SubscriptionPricing.findOne();

    if (!pricing) {
      console.log("ℹ️  No pricing configuration found in database");
      return;
    }

    console.log("\n📊 Current Subscription Pricing:\n");
    console.log(`   Subscription Price: €${pricing.subscriptionPriceCents / 100}/month`);
    console.log(`   Energy Card Price: €${pricing.energyCardPriceCents / 100} (one-time)`);
    console.log(`   Max Energy Cards: ${pricing.maxEnergyCards}`);
    console.log(`   Referral Milestone: ${pricing.referralMilestone} referrals`);
    console.log(`   Last Updated: ${pricing.updatedAt}`);
    if (pricing.updatedBy) {
      console.log(`   Updated By: ${pricing.updatedBy}`);
    }
    console.log();
  } catch (error) {
    console.error("❌ Error listing pricing:", error);
    throw error;
  }
}

async function main(): Promise<void> {
  const command = process.argv[2];

  await connectDB();

  try {
    switch (command) {
      case "seed":
        await seedPricing();
        break;
      case "remove":
        await removePricing();
        break;
      case "list":
        await listPricing();
        break;
      default:
        console.log("Usage:");
        console.log("  npm run subscription:seed    - Seed default pricing");
        console.log("  npm run subscription:remove  - Remove pricing");
        console.log("  npm run subscription:list    - List current pricing");
        break;
    }
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log("📦 Database connection closed");
  }
}

main();
