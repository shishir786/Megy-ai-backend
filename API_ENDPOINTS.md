# Authentication API Endpoints

## Public Routes (No Authentication Required)

### 1. Admin Register User

**Endpoint:** `POST /auth/register`
**Middleware:** `verifyAdminJWT` (Admin must be logged in)
**Body:**

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "mobile": "+1234567890",
  "password": "SecurePassword123"
}
```

**Response (201):**

```json
{
  "status": 201,
  "data": {
    "_id": "user_id",
    "email": "john@example.com",
    "fullname": "John Doe",
    "isEmailVerified": true,
    "role": "user",
    "createdAt": "2024-01-17T10:00:00Z"
  },
  "message": "User registered successfully"
}
```

**Notes:**

- User is automatically verified (`isEmailVerified: true`)
- User can login immediately
- No OTP verification required

---

### 2. User Signup (with OTP Verification)

**Endpoint:** `POST /auth/user-signup`
**Body:**

```json
{
  "firstName": "Jane",
  "lastName": "Smith",
  "email": "jane@example.com",
  "mobile": "+0987654321",
  "password": "SecurePassword456"
}
```

**Response (201):**

```json
{
  "status": 201,
  "data": {
    "email": "jane@example.com"
  },
  "message": "User account created. Please verify your email with the OTP sent to your email address."
}
```

**Notes:**

- User is created with `isEmailVerified: false`
- OTP is generated and sent to email (valid for 10 minutes)
- User cannot login until OTP is verified
- Check email inbox (and spam folder)

---

### 3. Verify Signup OTP

**Endpoint:** `POST /auth/verify-signup-otp`
**Body:**

```json
{
  "email": "jane@example.com",
  "otp": "123456"
}
```

**Response (200):**

```json
{
  "status": 200,
  "data": {
    "user": {
      "_id": "user_id",
      "email": "jane@example.com",
      "fullname": "Jane Smith",
      "isEmailVerified": true,
      "role": "user"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Email verified successfully"
}
```

**Error Responses:**

- `400` - OTP expired, required new OTP
- `401` - Invalid OTP
- `404` - User not found
- `400` - Email already verified

**Notes:**

- OTP is valid for 10 minutes
- After verification, user receives welcome email
- Tokens are set in cookies automatically
- User can now access protected routes

---

### 4. Resend Signup OTP

**Endpoint:** `POST /auth/resend-signup-otp`
**Body:**

```json
{
  "email": "jane@example.com"
}
```

**Response (200):**

```json
{
  "status": 200,
  "data": {
    "email": "jane@example.com"
  },
  "message": "OTP sent to your email"
}
```

**Error Responses:**

- `404` - User not found
- `400` - Email already verified
- `500` - Failed to send OTP

**Notes:**

- Use if user didn't receive OTP
- Creates new OTP (10 minute expiry)
- Deletes previous OTP
- Rate limit recommended (max 3 requests per 24 hours)

---

### 5. User Login

**Endpoint:** `POST /auth/login`
**Body:**

```json
{
  "email": "jane@example.com",
  "password": "SecurePassword456"
}
```

**Response (200):**

```json
{
  "status": 200,
  "data": {
    "user": {
      "_id": "user_id",
      "email": "jane@example.com",
      "fullname": "Jane Smith",
      "isEmailVerified": true
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "User logged in successfully"
}
```

**Error Responses:**

- `404` - User does not exist
- `401` - Invalid credentials (wrong password)

**Notes:**

- User must have `isEmailVerified: true`
- Tokens are set in cookies
- Use accessToken for protected routes

---

### 6. Refresh Access Token

**Endpoint:** `POST /auth/refresh-token`
**Body:** (Usually sent via cookies automatically)

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200):**

```json
{
  "status": 200,
  "data": {
    "accessToken": "new_access_token",
    "refreshToken": "new_refresh_token"
  },
  "message": "Access token refreshed successfully"
}
```

---

### 7. Forgot Password (Password Reset OTP)

**Endpoint:** `POST /auth/forgot-password`
**Body:**

```json
{
  "email": "jane@example.com"
}
```

**Response (200):**

```json
{
  "status": 200,
  "data": {
    "message": "Password reset OTP sent"
  },
  "message": "Please check your email for password reset instructions"
}
```

---

### 8. Verify Password Reset OTP

**Endpoint:** `POST /auth/verify-reset-otp`
**Body:**

```json
{
  "email": "jane@example.com",
  "otp": "654321"
}
```

**Response (200):**

```json
{
  "status": 200,
  "data": {
    "resetToken": "reset_token_for_password_change"
  },
  "message": "OTP verified successfully"
}
```

---

### 9. Reset Password

**Endpoint:** `POST /auth/reset-password`
**Body:**

```json
{
  "newPassword": "NewSecurePassword789",
  "confirmPassword": "NewSecurePassword789"
}
```

**Response (200):**

```json
{
  "status": 200,
  "data": {
    "message": "Password reset successful"
  },
  "message": "Password has been reset successfully. Please login with your new password."
}
```

---

## Protected Routes (Require Valid JWT Token)

### 1. Get Current User

**Endpoint:** `GET /auth/me`
**Headers:**

```
Authorization: Bearer <accessToken>
```

**Response (200):**

```json
{
  "status": 200,
  "data": {
    "_id": "user_id",
    "email": "jane@example.com",
    "fullname": "Jane Smith",
    "isEmailVerified": true,
    "role": "user"
  },
  "message": "Current user fetched successfully"
}
```

---

### 2. Change Password

**Endpoint:** `POST /auth/change-password`
**Headers:**

```
Authorization: Bearer <accessToken>
```

**Body:**

```json
{
  "oldPassword": "SecurePassword456",
  "newPassword": "NewSecurePassword789"
}
```

**Response (200):**

```json
{
  "status": 200,
  "data": {
    "message": "Password changed successfully"
  },
  "message": "Password has been changed successfully"
}
```

---

### 3. Logout

**Endpoint:** `POST /auth/logout`
**Headers:**

```
Authorization: Bearer <accessToken>
```

**Response (200):**

```json
{
  "status": 200,
  "data": {},
  "message": "User logged out successfully"
}
```

**Notes:**

- Clears refresh token from database
- Clears cookies

---

## Key Implementation Details

### User Verification States:

| State                      | isEmailVerified | Can Login? | Can Access Protected Routes? |
| -------------------------- | --------------- | ---------- | ---------------------------- |
| Admin Registered           | true            | ✓ Yes      | ✓ Yes                        |
| User Signup (No OTP)       | false           | ✗ No       | ✗ No                         |
| User Signup (OTP Verified) | true            | ✓ Yes      | ✓ Yes                        |

### OTP Specifications:

- **Format:** 6-digit numeric code
- **Expiry:** 10 minutes
- **Hashing:** HMAC-SHA256
- **Storage:** SignupOTP collection with MongoDB TTL index
- **Delivery:** Email

### Token Specifications:

- **Access Token:** Short-lived (1 day default)
- **Refresh Token:** Long-lived (10 days default)
- **Storage:** Secure HTTP-only cookies
- **Transmission:** Cookie headers (automatic)

### File Upload:

- **Supported:** Avatar image on registration/signup
- **Max Size:** Configured in multer middleware
- **Storage:** Cloud storage (via local-storage.js utility)

---

## Error Handling

All endpoints return errors in this format:

```json
{
  "status": 400,
  "message": "Error description",
  "data": null
}
```

Common HTTP Status Codes:

- `200` - Success
- `201` - Resource created
- `400` - Bad request (validation error)
- `401` - Unauthorized (invalid token/credentials)
- `404` - Resource not found
- `409` - Conflict (user already exists)
- `500` - Server error

---

## Usage Tips

1. **First Time User Flow:**
   - Call `/auth/user-signup` → Get OTP in email
   - Call `/auth/verify-signup-otp` → Get access token
   - Use token for protected routes

2. **Admin User Creation:**
   - Admin calls `/auth/register` with `verifyAdminJWT` middleware
   - User is automatically verified
   - User can login immediately

3. **Password Reset Flow:**
   - Call `/auth/forgot-password` → Get OTP
   - Call `/auth/verify-reset-otp` → Get reset token
   - Call `/auth/reset-password` → Password updated

4. **Token Refresh:**
   - When access token expires, use refresh token
   - Call `/auth/refresh-token` to get new tokens
   - Tokens are automatically updated in cookies
