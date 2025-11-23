import { swaggerConfig } from "./config.js";
import { copyrightSwagger } from "./copyright.swagger.js";
import { authSwagger } from "./auth.swagger.js";
import { usersSwagger } from "./users.swagger.js";
import { adminSwagger } from "./admin.swagger.js";

// Merge all endpoint specifications
export const swaggerSpec = {
  ...swaggerConfig,
  paths: {
    ...authSwagger,
    ...usersSwagger,
    ...adminSwagger,
    ...copyrightSwagger,
  },
};
