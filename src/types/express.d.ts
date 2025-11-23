import { IUser } from "../users/schema/user.interface.js";
import { IAdmin } from "../admin/schema/admin.interface.js";

declare global {
  namespace Express {
    interface Request {
      user?: IUser | IAdmin;
    }
  }
}

export {};
