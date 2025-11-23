import mongoose from "mongoose";
import dotenv from "dotenv";
import { Admin } from "./schema/admin.model.js";

dotenv.config();

const MONGODB_URI = `${process.env.MONGODB_URI}/${process.env.DB_NAME}`;

// Super Admin default credentials
const SUPER_ADMIN = {
  email: process.env.SUPER_ADMIN_EMAIL,
  password: process.env.SUPER_ADMIN_PASSWORD,
  role: "superadmin" as const,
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

async function seedSuperAdmin(): Promise<void> {
  try {
    // Check if super admin already exists
    const existingSuperAdmin = await Admin.findOne({
      email: SUPER_ADMIN.email,
    });

    if (existingSuperAdmin) {
      console.log(
        "⚠️  Super admin already exists with email:",
        SUPER_ADMIN.email,
      );
      console.log("   Skipping seeding...");
      return;
    }

    // Create super admin
    const superAdmin = await Admin.create({
      fullname: "Super Admin",
      email: SUPER_ADMIN.email,
      password: SUPER_ADMIN.password,
      role: SUPER_ADMIN.role,
      avatar: "",
    });

    console.log("✅ Super admin created successfully!");
    console.log("📧 Email:", superAdmin.email);
    console.log("🔐 Password:", SUPER_ADMIN.password);
    console.log("\n⚠️  IMPORTANT: Change the password after first login!");
  } catch (error) {
    console.error("❌ Error seeding super admin:", error);
    throw error;
  }
}

async function removeSuperAdmin(): Promise<void> {
  try {
    const result = await Admin.deleteOne({ email: SUPER_ADMIN.email });

    if (result.deletedCount > 0) {
      console.log("✅ Super admin removed successfully!");
    } else {
      console.log("⚠️  No super admin found with email:", SUPER_ADMIN.email);
    }
  } catch (error) {
    console.error("❌ Error removing super admin:", error);
    throw error;
  }
}

async function listAdmins(): Promise<void> {
  try {
    const admins = await Admin.find({}).select("-password -refreshToken");

    if (admins.length === 0) {
      console.log("⚠️  No admins found in the database");
      return;
    }

    console.log(`\n📋 Total Admins: ${admins.length}\n`);
    admins.forEach((admin, index) => {
      console.log(`${index + 1}. ${admin.fullname}`);
      console.log(`   Email: ${admin.email}`);
      console.log(`   Role: ${admin.role}`);
      console.log(`   Created: ${admin.createdAt}\n`);
    });
  } catch (error) {
    console.error("❌ Error listing admins:", error);
    throw error;
  }
}

async function main(): Promise<void> {
  const command = process.argv[2];

  await connectDB();

  try {
    switch (command) {
      case "seed":
        await seedSuperAdmin();
        break;

      case "remove":
        await removeSuperAdmin();
        break;

      case "list":
        await listAdmins();
        break;

      default:
        console.log("\n📚 Admin Seeder Usage:");
        console.log("  pnpm admin:seed        - Create super admin account");
        console.log("  pnpm admin:remove      - Remove super admin account");
        console.log("  pnpm admin:list        - List all admin accounts\n");
        console.log("💡 Environment Variables:");
        console.log(
          "  SUPER_ADMIN_EMAIL    - Super admin email (default: superadmin@example.com)",
        );
        console.log(
          "  SUPER_ADMIN_PASSWORD - Super admin password (default: SuperAdmin123!)\n",
        );
    }
  } catch (error) {
    console.error("❌ Seeder failed:", error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log("✅ Database connection closed");
    process.exit(0);
  }
}

main();
