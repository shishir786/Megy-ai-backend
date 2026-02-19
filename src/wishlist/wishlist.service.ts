import ApiError from "../utility/api-error.js";
import { Wishlist } from "./schema/wishlist.model.js";

export class WishlistService {
  /**
   * Add email to wishlist
   */
  static async addToWishlist(email: string) {
    // Check if email already exists
    const existing = await Wishlist.findOne({ email });

    if (existing) {
      throw new ApiError(
        400,
        "This email is already on the Energy Card wishlist",
      );
    }

    // Create new wishlist entry
    const wishlistEntry = await Wishlist.create({
      email,
    });

    console.log("[WISHLIST] New entry added:", email);

    return {
      _id: wishlistEntry._id,
      email: wishlistEntry.email,
      createdAt: wishlistEntry.createdAt,
    };
  }

  /**
   * Get all wishlist entries (Admin only)
   */
  static async getAllWishlist(page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;

    const [entries, total] = await Promise.all([
      Wishlist.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Wishlist.countDocuments(),
    ]);

    return {
      entries,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get wishlist statistics (Admin only)
   */
  static async getWishlistStats() {
    const total = await Wishlist.countDocuments();

    return {
      total,
    };
  }
}
