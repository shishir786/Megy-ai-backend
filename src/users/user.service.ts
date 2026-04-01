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
      fullname,
      email,
      mobile,
      gender,
      dateOfBirth,
      timeOfBirth,
      birthLocation,
      birthTimezoneId,
    } = body;

    if (
      !(
        fullname ||
        email ||
        mobile ||
        gender ||
        dateOfBirth ||
        timeOfBirth ||
        birthLocation ||
        birthTimezoneId
      )
    ) {
      throw new ApiError(400, "Please provide at least one field to update");
    }

    // Build update object
    const updateData: any = {};
    // Track if any birth-related field changed (requires natal chart invalidation)
    let birthDataChanged = false;

    if (fullname) {
      updateData.fullname = fullname;
    }
    if (email) updateData.email = email;
    if (mobile) updateData.mobile = mobile;
    if (gender) updateData.gender = gender;
    if (dateOfBirth) {
      birthDataChanged = true;
      // CRITICAL: Normalize date to prevent timezone shifts
      // Ensure we never create Invalid Date objects
      let normalizedDate: Date;

      try {
        if (typeof dateOfBirth === "string") {
          // Handle multiple string formats: YYYY-MM-DD, YYYY.MM.DD, YYYY/MM/DD, YYYY-MM-DDTHH:MM:SS, etc.
          let dateStrings = (dateOfBirth as string).split("T")[0]; // Extract just date part

          // Normalize separators: convert . and / to -
          dateStrings = dateStrings.replace(/\./g, "-").replace(/\//g, "-");

          const [year, month, day] = dateStrings.split("-").map(Number);

          // Validate parsed numbers
          if (
            !year ||
            !month ||
            !day ||
            isNaN(year) ||
            isNaN(month) ||
            isNaN(day)
          ) {
            console.error(
              `❌ Invalid date components from "${dateOfBirth}": year=${year}, month=${month}, day=${day}`,
            );
            throw new ApiError(400, `Invalid date format: ${dateOfBirth}`);
          }

          // Create UTC midnight date
          normalizedDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
        } else if (dateOfBirth instanceof Date) {
          // If already a Date object, extract UTC components and rebuild
          const year = (dateOfBirth as Date).getUTCFullYear();
          const month = (dateOfBirth as Date).getUTCMonth();
          const day = (dateOfBirth as Date).getUTCDate();
          normalizedDate = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
        } else {
          // Try to parse as new Date
          normalizedDate = new Date(dateOfBirth as any);
        }

        // Validate the resulting date is valid
        if (isNaN(normalizedDate.getTime())) {
          console.error(
            `❌ Created Invalid Date from: ${JSON.stringify(dateOfBirth)}`,
          );
          throw new ApiError(400, `Invalid date value: ${dateOfBirth}`);
        }

        console.log(
          `✅ Normalized date: ${dateOfBirth} → ${normalizedDate.toISOString()}`,
        );
        updateData.dateOfBirth = normalizedDate;
      } catch (error: any) {
        if (error instanceof ApiError) throw error;
        console.error(`❌ Date parsing error: ${error.message}`);
        throw new ApiError(400, `Failed to parse date: ${error.message}`);
      }
    }
    if (timeOfBirth) {
      birthDataChanged = true;
      updateData.timeOfBirth = timeOfBirth;
    }
    if (birthTimezoneId) {
      birthDataChanged = true;
      updateData.birthTimezoneId = birthTimezoneId;
    }
    if (birthLocation) {
      birthDataChanged = true;
      updateData.birthLocation = birthLocation;

      // IMPORTANT: Geocode the location and store coordinates + auto-detect timezone
      try {
        const AccurateAstroCalcService = (
          await import("../horoscope/accurate-astro-calc.service.js")
        ).AccurateAstroCalcService;

        const coordinates =
          await AccurateAstroCalcService.getCoordinates(birthLocation);

        if (coordinates) {
          updateData.birthCoordinates = {
            latitude: coordinates.latitude,
            longitude: coordinates.longitude,
          };
          console.log(
            `✅ Geocoded "${birthLocation}" → ${coordinates.latitude}, ${coordinates.longitude}`,
          );

          // Auto-detect timezone from coordinates (if not explicitly provided)
          if (!birthTimezoneId) {
            const detectedTz =
              AccurateAstroCalcService.getTimezoneFromCoordinates(
                coordinates.latitude,
                coordinates.longitude,
                birthLocation,
              );
            updateData.birthTimezoneId = detectedTz;
            console.log(
              `✅ Auto-detected timezone for "${birthLocation}": ${detectedTz}`,
            );
          }
        }
      } catch (error: any) {
        console.warn(
          `⚠️ Could not geocode "${birthLocation}": ${error.message}. Will attempt during horoscope generation.`,
        );
      }
    }

    // CACHE INVALIDATION: If any birth data changed, delete existing natal chart & daily horoscopes
    if (birthDataChanged) {
      try {
        const { NatalChart } = await import(
          "../horoscope/schema/natal-chart.model.js"
        );
        const { DailyHoroscope } = await import(
          "../horoscope/schema/daily-horoscope.model.js"
        );

        const deletedChart = await NatalChart.deleteOne({ userId });
        const deletedDaily = await DailyHoroscope.deleteMany({ userId });

        if (deletedChart.deletedCount > 0 || deletedDaily.deletedCount > 0) {
          console.log(
            `🔄 CACHE INVALIDATED for user ${userId}: Deleted ${deletedChart.deletedCount} natal chart(s), ${deletedDaily.deletedCount} daily horoscope(s) due to birth data change`,
          );
        }
      } catch (error: any) {
        console.warn(
          `⚠️ Could not invalidate horoscope cache: ${error.message}`,
        );
      }
    }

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
