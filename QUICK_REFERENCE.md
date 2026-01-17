# Quick Reference Card - Authentication

## 🔑 Two Authentication Paths

### Path 1: Admin Register User ⚙️

```
Only admins can do this
↓
User is AUTOMATICALLY verified ✓
↓
User can login immediately
```

### Path 2: User Self-Signup 👤

```
Public endpoint, anyone can signup
↓
User receives OTP via email
↓
User submits OTP to verify
↓
User is NOW verified ✓
↓
User can login
```

---

## 🛣️ Routes at a Glance

### Admin Routes (Requires Admin JWT)

```
POST /auth/register
└─ Register user (auto-verified, no OTP)
```

### User Routes (Public)

```
POST /auth/user-signup
└─ Start signup process (OTP sent)

POST /auth/verify-signup-otp
└─ Complete signup (verify OTP)

POST /auth/resend-signup-otp
└─ Get new OTP if first one expired

POST /auth/login
└─ Login (only if verified)
```

### Protected Routes (Requires User JWT)

```
GET /auth/me
└─ Get current user

POST /auth/change-password
└─ Change password

POST /auth/logout
└─ Logout
```

---

## 📝 Quick API Examples

### 1️⃣ User Signup

```json
POST /auth/user-signup

Request:
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "mobile": "+1234567890",
  "password": "Password123"
}

Response: 201
{
  "email": "john@example.com",
  "message": "Check email for OTP"
}
```

### 2️⃣ Verify OTP

```json
POST /auth/verify-signup-otp

Request:
{
  "email": "john@example.com",
  "otp": "123456"
}

Response: 200
{
  "accessToken": "...",
  "refreshToken": "...",
  "user": { ... }
}
```

### 3️⃣ Login (After Verified)

```json
POST /auth/login

Request:
{
  "email": "john@example.com",
  "password": "Password123"
}

Response: 200
{
  "accessToken": "...",
  "refreshToken": "...",
  "user": { ... }
}
```

### 4️⃣ Admin Register User

```json
POST /auth/register
Authorization: Bearer admin-token

Request:
{
  "firstName": "Admin",
  "lastName": "Created",
  "email": "admin@example.com",
  "mobile": "+9876543210",
  "password": "Password456"
}

Response: 201
{
  "user": { ... },
  "message": "User registered successfully"
}
```

---

## 🎯 User States

| State                  | isEmailVerified | Can Login | Status      |
| ---------------------- | --------------- | --------- | ----------- |
| Admin Created          | ✓               | ✓         | Ready       |
| User Signup (New)      | ✗               | ✗         | Waiting OTP |
| User Signup (Verified) | ✓               | ✓         | Ready       |

---

## ⏱️ OTP Details

- **Format**: 6-digit number
- **Expiry**: 10 minutes
- **Hashing**: SHA256-HMAC
- **Storage**: SignupOTP collection
- **One-time**: Deleted after use

---

## 🍪 Tokens in Cookies

Both tokens automatically set:

```
Set-Cookie: accessToken=...; HttpOnly; Secure; SameSite=Strict
Set-Cookie: refreshToken=...; HttpOnly; Secure; SameSite=Strict
```

---

## ❌ Common Errors

| Error                        | Cause                 | Solution              |
| ---------------------------- | --------------------- | --------------------- |
| `400 Email already verified` | User already done OTP | Try login             |
| `401 Invalid OTP`            | Wrong OTP code        | Check email           |
| `400 OTP expired`            | More than 10 mins     | Use resend            |
| `404 User not found`         | Email not registered  | Use signup first      |
| `401 Invalid credentials`    | Wrong email/password  | Check input           |
| `500 Avatar upload failed`   | File issue            | Retry with valid file |

---

## 📧 Emails Sent

| Flow           | Email        | Purpose              |
| -------------- | ------------ | -------------------- |
| Signup         | Signup OTP   | Verification code    |
| Verify         | Welcome      | Account activated    |
| Reset Password | Reset OTP    | Password change code |
| Reset Complete | Confirmation | Password changed     |

---

## 🔐 Security Checklist

- [x] Passwords hashed with bcrypt
- [x] OTP hashed with HMAC-SHA256
- [x] OTP one-time use only
- [x] Tokens in HTTP-only cookies
- [x] Email verification required
- [x] Admin override available
- [x] No plain-text storage
- [x] Expiration on all tokens/OTP

---

## 🚀 Usage Flow Chart

```
START
  │
  ├─→ Is Admin? ──YES──→ [1] Admin Register
  │                        ↓
  │                     User Auto-Verified ✓
  │                        ↓
  │                     User Can Login ✓
  │
  └─→ Is User? ──YES──→ [2] User Signup
                         ↓
                      OTP Sent to Email
                         ↓
                      [3] Verify OTP
                         ↓
                      Valid? ──YES──→ User Verified ✓
                         ↓
                         NO
                         ↓
                      [4] Resend OTP
                         ↓
                      Retry from [3]

  (Both paths merge here)
           ↓
       [5] User Login
           ↓
       [6] Access Protected Routes
           ↓
        SUCCESS ✓
```

---

## 📱 Request/Response Format

All endpoints return:

**Success (200, 201):**

```json
{
  "status": 200,
  "data": {
    /* response data */
  },
  "message": "Success message"
}
```

**Error (400, 401, 404, etc):**

```json
{
  "status": 400,
  "message": "Error description",
  "data": null
}
```

---

## 🔄 Token Flow

```
LOGIN
  ↓
Generate Tokens:
  - accessToken (1 day)
  - refreshToken (10 days)
  ↓
Set in Cookies + Response
  ↓
USE accessToken FOR PROTECTED ROUTES
  ↓
Token Expires?
  ├─ NO → Keep using
  └─ YES → Call /refresh-token
           ↓
           New accessToken generated
           ↓
           Continue using protected routes
```

---

## 🛠️ Troubleshooting

**Q: User can't receive OTP**

```
A: 1. Check email configuration
   2. Check spam folder
   3. Try resend-signup-otp
   4. Check server logs
```

**Q: Admin register not working**

```
A: 1. Verify admin is logged in (has JWT)
   2. Check JWT is valid
   3. Ensure middleware: verifyAdminJWT
```

**Q: Can't verify OTP**

```
A: 1. Check OTP not expired (10 min limit)
   2. Check OTP is correct (6 digits)
   3. Try resend if expired
```

**Q: Password hashing failing**

```
A: 1. Check bcrypt is installed
   2. Check hashing logic in pre-save hook
   3. Check salt rounds (default: 10)
```

---

## 📊 Summary Table

| Feature                | Details                                 |
| ---------------------- | --------------------------------------- |
| **Registration Types** | Admin (auto-verify) + User (OTP verify) |
| **OTP Format**         | 6-digit numeric                         |
| **OTP Expiry**         | 10 minutes                              |
| **Token Types**        | Access (1d) + Refresh (10d)             |
| **Storage**            | HTTP-only Secure Cookies                |
| **Password**           | Bcrypt hashed                           |
| **Email**              | Required for users                      |
| **Admin Override**     | Yes, auto-verify                        |
| **User Blocking**      | isBlocked field                         |
| **Email Verification** | isEmailVerified field                   |

---

**Version**: 1.0
**Status**: ✅ Ready to Use
**Last Updated**: 2024-01-17
**Documentation**: Complete
