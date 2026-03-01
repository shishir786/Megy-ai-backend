import mongoose from "mongoose";
import dotenv from "dotenv";
import { SubscriptionPricing } from "./schema/subscription-pricing.model.js";

dotenv.config();

const MONGODB_URI = `${process.env.MONGODB_URI}/${process.env.DB_NAME}`;

// Array of subscription plans
const DEFAULT_PRICING = [
  {
    name: "Standard",
    priceCents: 1999, // €19.99
    type: "once",
    description:
      "Everything in Standard. Unlimited AI readings. Priority voice AI. Advanced natal analysis.",
    eligibility:
      "Only if everSubscribed is false. One-time purchase for first month.",
  },
  {
    name: "Premium",
    priceCents: 3999, // €39.99
    type: "monthly",
    description:
      "Everything in Standard. Unlimited AI readings. Priority voice AI. Advanced natal analysis.",
    eligibility: "Only after Standard is purchased.",
  },
  {
    name: "Gold NFC Energy Card",
    priceCents: 40000, // €400
    type: "lifetime",
    description:
      "Lifetime premium access unlocked via NFC. Highest tier access. NFC-based instant unlock. No monthly subscription.",
    eligibility: "Lifetime. Can be purchased anytime.",
  },
];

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
    const existingPricing = await SubscriptionPricing.find();

    if (existingPricing && existingPricing.length > 0) {
      console.log("⚠️  Subscription pricing already exists:");
      existingPricing.forEach((plan) => {
        console.log(
          `   ${plan.name}: €${plan.priceCents / 100} (${plan.type})`,
        );
        if (plan.description) console.log(`     ${plan.description}`);
        if (plan.eligibility)
          console.log(`     Eligibility: ${plan.eligibility}`);
      });
      console.log("   Skipping seeding...");
      return;
    }

    // Create default pricing
    const pricing = await SubscriptionPricing.insertMany(DEFAULT_PRICING);

    console.log("✅ Subscription pricing seeded successfully!");
    pricing.forEach((plan) => {
      console.log(`   ${plan.name}: €${plan.priceCents / 100} (${plan.type})`);
      if (plan.description) console.log(`     ${plan.description}`);
      if (plan.eligibility)
        console.log(`     Eligibility: ${plan.eligibility}`);
    });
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
    const pricing = await SubscriptionPricing.find();

    if (!pricing || pricing.length === 0) {
      console.log("ℹ️  No pricing configuration found in database");
      return;
    }

    console.log("\n📊 Current Subscription Pricing:\n");
    pricing.forEach((plan) => {
      console.log(`   ${plan.name}: €${plan.priceCents / 100} (${plan.type})`);
      if (plan.description) console.log(`     ${plan.description}`);
      if (plan.eligibility)
        console.log(`     Eligibility: ${plan.eligibility}`);
      console.log(`     Last Updated: ${plan.updatedAt}`);
      if (plan.updatedBy) console.log(`     Updated By: ${plan.updatedBy}`);
      console.log();
    });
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
        console.log("  pnpm run subscription:seed    - Seed default pricing");
        console.log("  pnpm run subscription:remove  - Remove pricing");
        console.log("  pnpm run subscription:list    - List current pricing");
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
