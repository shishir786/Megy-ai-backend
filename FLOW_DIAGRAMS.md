# Authentication Flow Diagrams

## 1. Admin Registration Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                     ADMIN REGISTRATION FLOW                     │
└─────────────────────────────────────────────────────────────────┘

                            ┌──────────────┐
                            │ Admin Logged │
                            │     In       │
                            └──────┬───────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │  POST /auth/register         │
                    │  + verifyAdminJWT middleware │
                    │  + User details + Avatar     │
                    └──────────────┬───────────────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │  Check if user exists        │
                    │  (email, mobile)             │
                    └──────┬───────────┬───────────┘
                           │           │
                    NO ─────┘           └───── YES → Return 409 Error
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Upload avatar (if provided) │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Create User                 │
                    │  - isEmailVerified = TRUE ✓  │
                    │  - role = "user"             │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Notify admins about new user│
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Return 201 Success          │
                    │  User data (no tokens)       │
                    └──────────────────────────────┘

⏱️ TIME: ~100ms (excluding email notification)
✓ USER STATUS: Verified & Ready to Login
📧 EMAIL: No OTP sent (Auto-verified)
```

---

## 2. User Signup Flow (with OTP)

```
┌────────────────────────────────────────────────────────────────────────┐
│                      USER SIGNUP FLOW (WITH OTP)                       │
└────────────────────────────────────────────────────────────────────────┘

                            ┌──────────────┐
                            │ User fills   │
                            │ signup form  │
                            └──────┬───────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │  POST /auth/user-signup      │
                    │  + User details + Avatar     │
                    └──────────────┬───────────────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │  Validate input data         │
                    │  Check if user exists        │
                    └──────┬───────────┬───────────┘
                           │           │
                    NO ─────┘           └───── YES → Return 409 Error
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Upload avatar (if provided) │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Create User                 │
                    │  - isEmailVerified = FALSE ✗ │
                    │  - role = "user"             │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Generate OTP (6 digits)     │
                    │  - Valid for: 10 minutes     │
                    │  - Hash with HMAC-SHA256     │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Store in SignupOTP DB       │
                    │  - email                     │
                    │  - hashedOTP                 │
                    │  - expiresAt (10 min)        │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Send OTP Email              │
                    │  ├─ HTML Template            │
                    │  ├─ Plain Text               │
                    │  └─ Expiry Warning           │
                    └──────┬───────────┬───────────┘
                           │           │
                    SENT ──┘           └──── FAILED → Delete User & Return Error
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Return 201 Created          │
                    │  { email: "..." }            │
                    │  Message: Check email for OTP│
                    └──────────────────────────────┘

⏱️ TIME: ~200-500ms (including email sending)
✓ USER STATUS: Created but Not Verified
📧 EMAIL: OTP sent to user inbox
⌛ NEXT STEP: User calls /auth/verify-signup-otp within 10 minutes
```

---

## 3. OTP Verification Flow

```
┌────────────────────────────────────────────────────────────────────────┐
│                    USER OTP VERIFICATION FLOW                          │
└────────────────────────────────────────────────────────────────────────┘

                            ┌──────────────┐
                            │ User receives│
                            │   OTP Email  │
                            └──────┬───────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │  User copies OTP from email  │
                    │  (6-digit code)              │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  POST /auth/verify-signup-otp│
                    │  {                           │
                    │    email: "user@email.com",  │
                    │    otp: "123456"             │
                    │  }                           │
                    └──────────────┬───────────────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │  Find user by email          │
                    │  Check isEmailVerified       │
                    └──────┬───────────┬───────────┘
                           │           │
                    NOT FOUND         ALREADY VERIFIED
                           │           │
                           ▼           ▼
                    ┌──────────────────────────────┐
                    │  Return 404 or 400 Error     │
                    └──────────────────────────────┘

                    If user found AND not verified:
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Fetch OTP from SignupOTP DB │
                    │  Check if exists             │
                    └──────┬───────────┬───────────┘
                           │           │
                    FOUND ──┘           └──── NOT FOUND → Return Error
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Check OTP Expiration        │
                    │  if (now > expiresAt)        │
                    └──────┬───────────┬───────────┘
                           │           │
                   NOT EXPIRED        EXPIRED
                           │           │
                           │           ▼
                           │    ┌──────────────────────────────┐
                           │    │ Delete expired OTP record    │
                           │    │ Return: "OTP Expired"        │
                           │    │ Action: Resend OTP needed    │
                           │    └──────────────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Verify OTP                  │
                    │  - Hash provided OTP         │
                    │  - Compare with stored hash  │
                    │  - timingSafeEqual()         │
                    └──────┬───────────┬───────────┘
                           │           │
                      VALID            INVALID
                           │           │
                           │           ▼
                           │    ┌──────────────────────────────┐
                           │    │  Return 401 Error            │
                           │    │  "Invalid OTP"               │
                           │    └──────────────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Delete OTP record from DB   │
                    │  (One-time use only)         │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Update User                 │
                    │  - isEmailVerified = TRUE ✓  │
                    │  - Save to database          │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Generate JWT Tokens         │
                    │  - accessToken (1 day)       │
                    │  - refreshToken (10 days)    │
                    │  - Save refreshToken to DB   │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Set Secure Cookies          │
                    │  - httpOnly: true            │
                    │  - secure: true (prod)       │
                    │  - sameSite: strict          │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Send Welcome Email          │
                    │  - User verified message     │
                    │  - Next steps                │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Return 200 Success          │
                    │  {                           │
                    │    user: { ... },            │
                    │    accessToken: "...",       │
                    │    refreshToken: "..."       │
                    │  }                           │
                    │  Message: "Email verified"   │
                    └──────────────────────────────┘

⏱️ TIME: ~50-100ms
✓ USER STATUS: Verified & Authenticated
🎉 USER CAN NOW: Access all protected routes
🍪 TOKENS: Set in cookies automatically
```

---

## 4. Resend OTP Flow

```
┌────────────────────────────────────────────────────────────────────────┐
│                     RESEND OTP FLOW                                    │
└────────────────────────────────────────────────────────────────────────┘

                            ┌──────────────┐
                            │ User didn't  │
                            │ receive OTP  │
                            └──────┬───────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │  POST /auth/resend-signup-otp│
                    │  {                           │
                    │    email: "user@email.com"   │
                    │  }                           │
                    └──────────────┬───────────────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │  Find user by email          │
                    │  Validate email provided     │
                    └──────┬───────────┬───────────┘
                           │           │
                    FOUND ──┘           └──── NOT FOUND → Return 404
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Check isEmailVerified       │
                    └──────┬───────────┬───────────┘
                           │           │
                    FALSE ──┘           └──── TRUE → Return: Already verified
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Delete old OTP record       │
                    │  from SignupOTP collection   │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Generate NEW OTP            │
                    │  - 6 digit code              │
                    │  - 10 minute expiry          │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Store in SignupOTP DB       │
                    │  (Fresh record)              │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Send OTP Email              │
                    │  (Same template as signup)   │
                    └──────┬───────────┬───────────┘
                           │           │
                    SENT ──┘           └──── FAILED → Return Error
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Return 200 Success          │
                    │  Message: "OTP sent"         │
                    └──────────────────────────────┘

⏱️ TIME: ~200-500ms
✓ ACTION: New OTP is valid for 10 minutes
⚠️  RATE LIMIT: Recommended max 3 per 24 hours
```

---

## 5. Login Flow (Post-Verification)

```
┌────────────────────────────────────────────────────────────────────────┐
│                    USER LOGIN FLOW                                     │
└────────────────────────────────────────────────────────────────────────┘

                            ┌──────────────┐
                            │ User enters  │
                            │ credentials  │
                            └──────┬───────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │  POST /auth/login            │
                    │  {                           │
                    │    email: "user@email.com",  │
                    │    password: "SecurePass123" │
                    │  }                           │
                    └──────────────┬───────────────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │  Validate input              │
                    │  (email & password required) │
                    └──────┬───────────┬───────────┘
                           │           │
                    VALID ──┘           └──── INVALID → Return 400 Error
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Find user by email          │
                    └──────┬───────────┬───────────┘
                           │           │
                    FOUND ──┘           └──── NOT FOUND → Return 404
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Check isEmailVerified       │
                    └──────┬───────────┬───────────┘
                           │           │
                    TRUE ──┘           └──── FALSE → Return: Not verified
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Verify password             │
                    │  bcrypt.compare()            │
                    └──────┬───────────┬───────────┘
                           │           │
                      MATCH            NO MATCH
                           │           │
                           │           ▼
                           │    ┌──────────────────────────────┐
                           │    │  Return 401 Error            │
                           │    │  "Invalid credentials"       │
                           │    └──────────────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Generate Tokens             │
                    │  - accessToken (1 day)       │
                    │  - refreshToken (10 days)    │
                    │  - Save refresh token to user│
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Set Secure HTTP Cookies     │
                    │  - accessToken               │
                    │  - refreshToken              │
                    └──────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────────────────────┐
                    │  Return 200 Success          │
                    │  {                           │
                    │    user: { ... },            │
                    │    accessToken: "...",       │
                    │    refreshToken: "..."       │
                    │  }                           │
                    └──────────────────────────────┘

⏱️ TIME: ~50-100ms
✓ USER STATUS: Authenticated
🍪 TOKENS: In cookies & response body
🔒 SECURE: Password hashed with bcrypt
```

---

## State Transition Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│              USER VERIFICATION STATE MACHINE                    │
└─────────────────────────────────────────────────────────────────┘

                      ┌─────────────────────┐
                      │ User Account        │
                      │ Created             │
                      └────────┬────────────┘
                               │
                   ┌───────────┴───────────┐
                   │                       │
          BY ADMIN │                       │ BY USER
          (Auto)   │                       │ (OTP needed)
                   │                       │
                   ▼                       ▼
        ┌──────────────────────┐ ┌──────────────────────┐
        │ isEmailVerified      │ │ isEmailVerified      │
        │ = TRUE ✓             │ │ = FALSE ✗            │
        │                      │ │                      │
        │ ├─ Can Login        │ │ ├─ CANNOT Login      │
        │ ├─ Can Access       │ │ ├─ Waiting for OTP   │
        │ │  Protected Routes │ │ │  Verification      │
        │ └─ User Active      │ │ └─ User Inactive     │
        └──────────────────────┘ └──────┬───────────────┘
                   │                    │
                   │     ┌──────────────┘
                   │     │
                   │     ├─ User submits OTP
                   │     │
                   │     ▼
                   │  ┌──────────────────────┐
                   │  │ OTP Verification     │
                   │  │ Process              │
                   │  └──────┬──────┬────────┘
                   │         │      │
                   │      YES│      │NO
                   │         │      │
                   │         ▼      ▼
                   │    VERIFIED   FAILED
                   │         │      │
                   │         └──┬───┘
                   │            │
                   │            ▼
                   │    ┌──────────────────────┐
                   │    │ Prompt to resend OTP │
                   │    │ within 10 minutes    │
                   │    └──────────────────────┘
                   │
                   └─ Both paths converge here ─┐
                                                 │
                                                 ▼
                          ┌──────────────────────────────────┐
                          │ isEmailVerified = TRUE ✓         │
                          │ User is NOW VERIFIED             │
                          │ ├─ Can Login                     │
                          │ ├─ Can Access Protected Routes   │
                          │ ├─ Can Perform All Operations    │
                          │ └─ Receives Welcome Email        │
                          └──────────────────────────────────┘
```

---

## Error Handling Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    ERROR SCENARIOS                              │
└─────────────────────────────────────────────────────────────────┘

1. SIGNUP ERRORS:
   ├─ 400: Missing required fields
   ├─ 409: User already exists
   └─ 500: Avatar upload failed / Email sending failed

2. OTP VERIFICATION ERRORS:
   ├─ 400: Email and OTP required
   ├─ 404: User not found
   ├─ 400: Email already verified
   ├─ 400: OTP not found or expired
   └─ 401: Invalid OTP

3. RESEND OTP ERRORS:
   ├─ 400: Email required
   ├─ 404: User not found
   ├─ 400: Email already verified
   └─ 500: Failed to send email

4. LOGIN ERRORS:
   ├─ 400: Email/Password required
   ├─ 404: User does not exist
   └─ 401: Invalid credentials / Email not verified

5. ADMIN REGISTER ERRORS:
   ├─ 401: Not authorized (requires admin JWT)
   ├─ 400: Missing required fields
   ├─ 409: User already exists
   └─ 500: Avatar upload failed
```
