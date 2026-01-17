# Auth System Restructuring Summary

## Overview

Restructured the authentication system to separate admin registration from user signup with OTP-based email verification.

## Changes Made

### 1. **Database Schema Updates**

#### User Model (`src/users/schema/user.model.ts`)

- Added `isEmailVerified` field (Boolean, default: false)
- This field tracks whether a user has verified their email via OTP

#### User Interface (`src/users/schema/user.interface.ts`)

- Added `isEmailVerified: boolean` property to IUser interface

#### New SignupOTP Model (`src/auth/schema/signup-otp.model.ts`) ✨ Created

- Stores temporary OTP records for email verification
- Fields:
  - `email`: User's email address
  - `hashedOTP`: Securely hashed OTP
  - `createdAt`: When OTP was created
  - `expiresAt`: When OTP expires (10 minutes)
- Auto-deletes expired OTPs via MongoDB TTL index

---

### 2. **Route Changes** (`src/auth/auth.routes.ts`)

#### Updated Routes:

```typescript
// Admin register (admin only - auto-verified)
POST /auth/register
  - Requires: verifyAdminJWT middleware
  - User is automatically verified when registered by admin
  - No OTP needed

// User signup (public - requires OTP verification)
POST /auth/user-signup
  - Public endpoint
  - User is created with isEmailVerified = false
  - OTP sent to email

// Verify signup OTP (public)
POST /auth/verify-signup-otp
  - Email + OTP required
  - Marks user as verified after OTP validation
  - Returns tokens (accessToken, refreshToken)

// Resend signup OTP (public)
POST /auth/resend-signup-otp
  - Email required
  - Generates and sends new OTP
  - Deletes old OTP record
```

---

### 3. **Controller Updates** (`src/auth/auth.controller.ts`)

Added three new controller methods:

- `userSignup()` - Handles user registration with OTP generation
- `verifySignupOTP()` - Verifies OTP and marks email as verified
- `resendSignupOTP()` - Resends OTP for unverified users

---

### 4. **Service Layer Updates** (`src/auth/auth.service.ts`)

#### New Methods:

**`userSignup(body, files, res)`**

- Creates user with `isEmailVerified = false`
- Uploads avatar if provided
- Generates OTP and stores in SignupOTP collection
- Sends OTP via email
- Deletes user if email sending fails
- Returns: 201 with user email and success message

**`verifyUserSignupOTP(body, res)`**

- Validates OTP against stored record
- Checks OTP expiration
- Deletes OTP record after successful verification
- Marks user as `isEmailVerified = true`
- Generates and returns JWT tokens
- Sends welcome email
- Returns: 200 with tokens and verified user data

**`resendUserSignupOTP(body, res)`**

- Only works for unverified users
- Generates new OTP
- Deletes old OTP record
- Sends new OTP via email
- Returns: 200 with email confirmation

---

### 5. **Email Service Updates** (`src/utility/email-service.ts`)

Added three new email methods:

**`sendSignupOTP(email, userName, otp)`**

- Sends email with OTP code for signup verification
- Includes 10-minute expiry warning
- Professional HTML template

**`sendWelcomeEmail(email, userName)`**

- Sent after successful email verification
- Welcome message with next steps
- Encourages user to complete profile

**`sendPasswordResetConfirmation()`** (Already existed)

- Used after successful password reset

---

### 6. **DTOs Updates** (`src/auth/dto/auth.dto.ts`)

Added new DTOs:

```typescript
export interface UserSignupDTO {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  password: string;
}

export interface VerifySignupOTPDTO {
  email: string;
  otp: string;
}

export interface ResendSignupOTPDTO {
  email: string;
}
```

---

## User Flow Comparison

### Admin Registration Flow:

```
Admin logs in
    ↓
POST /auth/register (with verifyAdminJWT middleware)
    ↓
User created with isEmailVerified = true (auto-verified)
    ↓
User account is active immediately
    ✓ User can login
```

### User Signup Flow:

```
User fills signup form
    ↓
POST /auth/user-signup
    ↓
User created with isEmailVerified = false
OTP generated and stored (10 min expiry)
OTP sent to user's email
    ↓
User receives email with OTP
    ↓
User submits OTP: POST /auth/verify-signup-otp
    ↓
✓ OTP verified
✓ isEmailVerified = true
✓ Tokens generated
✓ User can access protected routes
✗ User cannot do anything until verified
```

### Resend OTP Flow:

```
User didn't receive OTP
    ↓
POST /auth/resend-signup-otp { email }
    ↓
Old OTP deleted
New OTP generated and sent
    ↓
User receives new OTP
    ↓
User verifies with: POST /auth/verify-signup-otp
```

---

## Security Features

✓ **OTP Validation**: Secure HMAC-SHA256 hashing of OTPs
✓ **Time-based Expiry**: OTPs expire after 10 minutes
✓ **One-time Use**: OTP deleted after verification
✓ **Email Verification**: Prevents fake email accounts
✓ **Admin Override**: Only admins can auto-verify users
✓ **Protected Routes**: Users need verification + JWT tokens to access protected endpoints
✓ **Rate Limiting**: Can be added to OTP endpoints for security

---

## API Testing

### 1. User Signup:

```bash
POST /auth/user-signup
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "mobile": "1234567890",
  "password": "SecurePassword123"
}
```

### 2. Verify OTP:

```bash
POST /auth/verify-signup-otp
{
  "email": "john@example.com",
  "otp": "123456"
}
```

### 3. Resend OTP:

```bash
POST /auth/resend-signup-otp
{
  "email": "john@example.com"
}
```

### 4. Admin Register User:

```bash
POST /auth/register
Headers: Authorization: Bearer [admin-token]
{
  "firstName": "Admin",
  "lastName": "Created",
  "email": "admin@example.com",
  "mobile": "9876543210",
  "password": "Password123"
}
```

---

## Database Indexes

The SignupOTP collection has a TTL index on `expiresAt` field that automatically removes expired OTP records from the database.

---

## Environment Variables (Required)

These should already be configured:

- `EMAIL_SERVICE` or `EMAIL_HOST`, `EMAIL_PORT`
- `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM`
- `OTP_SECRET` (used for hashing OTPs)
- `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`

---

## Next Steps (Optional Enhancements)

1. Add rate limiting to OTP endpoints to prevent brute force attacks
2. Add email domain validation
3. Add SMS OTP as fallback (if mobile field is utilized)
4. Add cooldown period between OTP resend requests
5. Add admin dashboard to manage unverified user accounts
6. Add user account auto-deletion for long-term unverified accounts
