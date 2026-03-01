import { Response } from "express";
import ApiError from "../utility/api-error.js";
import ApiResponse from "../utility/api-response.js";
import fileHandler from "../utility/local-storage.js";
import { User } from "./schema/user.model.js";
import { IUser } from "./schema/user.interface.js";
import { UpdateUserDTO } from "./dto/user.dto.js";

class UserService {
  // Get current user
  async getCurrentUser(user: IUser, res: Response): Promise<Response> {
    return res
      .status(200)
      .json(new ApiResponse(200, { user }, "User fetched successfully"));
  }

  // Update user
  async updateUser(
    userId: string,
    body: UpdateUserDTO,
    res: Response,
  ): Promise<Response> {
    const {
      firstName,
      lastName,
      email,
      mobile,
      gender,
      dateOfBirth,
      timeOfBirth,
      birthLocation,
    } = body;

    if (
      !(
        firstName ||
        lastName ||
        email ||
        mobile ||
        gender ||
        dateOfBirth ||
        timeOfBirth ||
        birthLocation
      )
    ) {
      throw new ApiError(400, "Please provide at least one field to update");
    }

    // Build update object
    const updateData: any = {};

    // If firstName or lastName is provided, update fullname
    if (firstName || lastName) {
      const currentUser = await User.findById(userId);
      if (!currentUser) {
        throw new ApiError(404, "User not found");
      }
      const newFirstName =
        firstName || currentUser.fullname.split(" ")[0] || "";
      const newLastName =
        lastName || currentUser.fullname.split(" ").slice(1).join(" ") || "";
      updateData.fullname = `${newFirstName} ${newLastName}`.trim();
    }

    if (email) updateData.email = email;
    if (mobile) updateData.mobile = mobile;
    if (gender) updateData.gender = gender;
    if (dateOfBirth) updateData.dateOfBirth = dateOfBirth;
    if (timeOfBirth) updateData.timeOfBirth = timeOfBirth;
    if (birthLocation) updateData.birthLocation = birthLocation;

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true },
    ).select("-password -refreshToken");

    return res
      .status(200)
      .json(new ApiResponse(200, user, "User updated successfully"));
  }

  // Update avatar
  async updateAvatar(
    userId: string,
    file: Express.Multer.File,
    res: Response,
  ): Promise<Response> {
    if (!file) {
      throw new ApiError(400, "Avatar file is required");
    }

    const uploadedFile = await fileHandler.uploadFile(file.path, file.mimetype);

    if (!uploadedFile) {
      throw new ApiError(400, "Avatar upload failed");
    }

    // Delete old avatar if exists
    const currentUser = await User.findById(userId);
    if (currentUser && currentUser.avatar) {
      await fileHandler.deleteFile(currentUser.avatar);
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { avatar: uploadedFile.url } },
      { new: true },
    ).select("-password");

    return res.status(200).json(new ApiResponse(200, user, "Avatar updated"));
  }

  // Delete user
  async deleteUser(userId: string, res: Response): Promise<Response> {
    const user = await User.findByIdAndDelete(userId);

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Delete user's avatar if exists
    if (user.avatar) {
      await fileHandler.deleteFile(user.avatar);
    }

    return res
      .status(200)
      .json(
        new ApiResponse(200, {}, `User ${user.fullname} deleted successfully`),
      );
  }

  // Admin: Get all users with pagination and filters
  async getAllUsers(query: any, res: Response): Promise<Response> {
    const {
      page = 1,
      limit = 10,
      search = "",
      role = "",
      isPremium = "",
    } = query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Build filter
    const filter: any = {};

    if (search) {
      filter.$or = [
        { fullname: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { mobile: { $regex: search, $options: "i" } },
      ];
    }

    if (role) {
      filter.role = role;
    }

    if (isPremium !== "") {
      filter.isPremiumMember = isPremium === "true";
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password -refreshToken")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limitNum);

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          users,
          pagination: {
            currentPage: pageNum,
            totalPages,
            totalUsers: total,
            usersPerPage: limitNum,
            hasNextPage: pageNum < totalPages,
            hasPrevPage: pageNum > 1,
          },
        },
        "Users fetched successfully",
      ),
    );
  }

  // Admin: Get all blocked users
  async getBlockedUsers(query: any, res: Response): Promise<Response> {
    const { page = 1, limit = 10 } = query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const [blockedUsers, total] = await Promise.all([
      User.find({ isBlocked: true })
        .select("-password -refreshToken")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments({ isBlocked: true }),
    ]);
    const totalPages = Math.ceil(total / limitNum);

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          blockedUsers,
          pagination: {
            currentPage: pageNum,
            totalPages,
            totalBlockedUsers: total,
            blockedUsersPerPage: limitNum,
            hasNextPage: pageNum < totalPages,
            hasPrevPage: pageNum > 1,
          },
        },
        "Blocked users fetched successfully",
      ),
    );
  }

  // Admin: Get user by ID
  async getUserById(userId: string, res: Response): Promise<Response> {
    const user = await User.findById(userId).select("-password -refreshToken");

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    return res
      .status(200)
      .json(new ApiResponse(200, { user }, "User fetched successfully"));
  }

  // Admin: Search users
  async searchUsers(query: string, res: Response): Promise<Response> {
    if (!query) {
      throw new ApiError(400, "Search query is required");
    }

    const users = await User.find({
      $or: [
        { fullname: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
        { mobile: { $regex: query, $options: "i" } },
      ],
    })
      .select("-password -refreshToken")
      .limit(20);

    return res
      .status(200)
      .json(
        new ApiResponse(200, { users, count: users.length }, "Users found"),
      );
  }

  // Admin: Block user by ID
  async blockUser(userId: string, res: Response): Promise<Response> {
    const user = await User.findById(userId).select("-password -refreshToken");

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (user.isBlocked) {
      throw new ApiError(400, "User is already blocked");
    }

    user.isBlocked = true;
    await user.save();

    return res
      .status(200)
      .json(new ApiResponse(200, { user }, "User blocked successfully"));
  }

  // Admin: Unblock user by ID
  async unblockUser(userId: string, res: Response): Promise<Response> {
    const user = await User.findById(userId).select("-password -refreshToken");

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (!user.isBlocked) {
      throw new ApiError(400, "User is not blocked");
    }

    user.isBlocked = false;
    await user.save();

    return res
      .status(200)
      .json(new ApiResponse(200, { user }, "User unblocked successfully"));
  }

  // Admin: Delete user by ID (only if blocked)
  async deleteUserById(userId: string, res: Response): Promise<Response> {
    const user = await User.findById(userId);

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (!user.isBlocked) {
      throw new ApiError(
        400,
        "User must be blocked before deletion. Please block the user first.",
      );
    }

    // Delete user's avatar if exists
    if (user.avatar) {
      await fileHandler.deleteFile(user.avatar);
    }

    await User.findByIdAndDelete(userId);

    return res
      .status(200)
      .json(new ApiResponse(200, {}, "User deleted successfully"));
  }

  // Admin: Get total user statistics
  async getTotalUsers(res: Response): Promise<Response> {
    const total = await User.countDocuments();
    const premiumUsers = await User.countDocuments({ isPremiumMember: true });
    const regularUsers = total - premiumUsers;

    const usersByRole = await User.aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]);

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          total,
          premiumUsers,
          regularUsers,
          usersByRole,
        },
        "User statistics fetched successfully",
      ),
    );
  }

  // Admin: Get monthly user growth for a given year
  async getUserGrowth(query: any, res: Response): Promise<Response> {
    const currentYear = new Date().getUTCFullYear();
    const year = query.year ? parseInt(query.year as string, 10) : currentYear;

    if (Number.isNaN(year) || year < 1970 || year > currentYear + 10) {
      throw new ApiError(400, "Please provide a valid year");
    }

    const periodStart = new Date(Date.UTC(year, 0, 1));
    const periodEnd = new Date(Date.UTC(year + 1, 0, 1));

    const growth = await User.aggregate([
      { $match: { createdAt: { $gte: periodStart, $lt: periodEnd } } },
      {
        $group: {
          _id: { month: { $month: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $project: { month: "$_id.month", count: 1, _id: 0 } },
      { $sort: { month: 1 } },
    ]);

    const monthNames = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const monthlyGrowth = monthNames.map((name) => ({ month: name, count: 0 }));

    growth.forEach(({ month, count }) => {
      if (month >= 1 && month <= 12) {
        monthlyGrowth[month - 1].count = count;
      }
    });

    const totalNewUsers = monthlyGrowth.reduce(
      (sum, item) => sum + item.count,
      0,
    );

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { year, monthlyGrowth, totalNewUsers },
          "User growth fetched successfully",
        ),
      );
  }

  // Admin: Export all users as XLSX
  async exportUsers(res: Response): Promise<void> {
    const ExcelJSImport = await import("exceljs");
    const ExcelJS = ExcelJSImport.default || ExcelJSImport;
    const users = await User.find({}).select("-password -refreshToken -avatar");

    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Users");

    // Define columns
    worksheet.columns = [
      { header: "ID", key: "id", width: 25 },
      { header: "Full Name", key: "fullname", width: 25 },
      { header: "Email", key: "email", width: 30 },
      { header: "Mobile", key: "mobile", width: 15 },
      { header: "Role", key: "role", width: 10 },
      { header: "Premium Member", key: "isPremiumMember", width: 15 },
      { header: "Blocked", key: "isBlocked", width: 10 },
      { header: "Created At", key: "createdAt", width: 20 },
      { header: "Updated At", key: "updatedAt", width: 20 },
    ];

    // Add rows
    users.forEach((user) => {
      worksheet.addRow({
        id: user._id.toString(),
        fullname: user.fullname,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        isPremiumMember: user.isPremiumMember ? "Yes" : "No",
        isBlocked: user.isBlocked ? "Yes" : "No",
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      });
    });

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE0E0E0" },
    };

    // Set response headers
    const filename = `users_export_${new Date().toISOString().split("T")[0]}.xlsx`;
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    // Write to response
    await workbook.xlsx.write(res);
    res.end();
  }
}

export default new UserService();
