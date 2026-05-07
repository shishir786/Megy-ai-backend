# In-App Purchase Flow: From Pricing to Purchase with RevenueCat

## Overview

This document describes the complete flow of how a user moves from viewing pricing to completing a purchase and linking their subscription to your backend.

---

## 🔑 App vs Server Responsibility

### What the Flutter App MUST Do

| #     | Action                         | Method                                          | Body                        | Required |
| ----- | ------------------------------ | ----------------------------------------------- | --------------------------- | -------- |
| **1** | Fetch pricing options          | `GET /api/subscription/pricing`                 | None                        | ✅ Yes   |
| **2** | Initialize RevenueCat SDK      | Internal RevenueCat library                     | `apiKey`, `appUserID`       | ✅ Yes   |
| **3** | Handle purchase (show dialog)  | RevenueCat SDK method                           | None (SDK handles UI)       | ✅ Yes   |
| **4** | Get RevenueCat customer ID     | RevenueCat SDK callback                         | None                        | ✅ Yes   |
| **5** | Send RevenueCat ID to backend  | `POST /api/subscription/link-revenuecat-id`     | `{ "revenueCatId": "..." }` | ✅ Yes   |
| **6** | Check subscription status      | `GET /api/subscription/revenuecat-status`       | Query param: `revenueCatId` | ✅ Yes   |
| **7** | Get user entitlements/features | `GET /api/subscription/revenuecat-entitlements` | Query param: `revenueCatId` | ✅ Yes   |

### What the Server Does AUTOMATICALLY

| #     | Action                                 | Trigger                           | Response                   |
| ----- | -------------------------------------- | --------------------------------- | -------------------------- |
| **A** | Return pricing list                    | Step 1 (app request)              | JSON with all plans        |
| **B** | Create/update transaction record       | RevenueCat webhook event          | Automatic (webhook-driven) |
| **C** | Update user.isPremiumMember            | RevenueCat webhook event          | Automatic (webhook-driven) |
| **D** | Update user.subscriptionStatus         | RevenueCat webhook event          | Automatic (webhook-driven) |
| **E** | Check subscription with RevenueCat API | Step 6 (app request)              | Status + expiry date       |
| **F** | Get available features/entitlements    | Step 7 (app request)              | List of features user has  |
| **G** | Handle subscription expiration         | RevenueCat webhook (auto-renewal) | Automatic deactivation     |
| **H** | Handle subscription renewal            | RevenueCat webhook (auto-renewal) | Automatic update           |

### 🎯 Summary

**App Only Needs To:**

1. Call 3 API endpoints: pricing, link-id, check-status
2. Initialize RevenueCat SDK
3. Handle the purchase dialog that RevenueCat provides
4. Get the customer ID from RevenueCat callback
5. Display the results to user

**Server Automatically Handles:**

- All payment validation (via RevenueCat)
- All database updates (via webhooks)
- All subscription lifecycle management
- All expiration/renewal handling
- All entitlements checking

---

## Detailed App Implementation Code

### 1. Initialize RevenueCat in Flutter

```dart
import 'package:purchases_flutter/purchases_flutter.dart';

void initializeRevenueCat() async {
  // Set user ID (usually your backend user ID)
  await Purchases.setLogLevel(LogLevel.debug);

  PurchasesConfiguration configuration;

  if (defaultTargetPlatform == TargetPlatform.android) {
    configuration = PurchasesConfiguration("goog_...");  // Android API key
  } else {
    configuration = PurchasesConfiguration("appl_...");  // iOS API key
  }

  // Set user ID if logged in
  if (userId != null) {
    configuration.appUserID = userId;
  }

  await Purchases.configure(configuration);
}
```

### 2. Fetch and Display Pricing

```dart
import 'package:http/http.dart' as http;

void displayPricingPlans() async {
  // STEP 1: App calls backend for pricing
  final response = await http.get(
    Uri.parse('https://yourapi.com/api/subscription/pricing'),
  );

  if (response.statusCode == 200) {
    final data = jsonDecode(response.body)['data'];

    List<dynamic> plans = data['subscriptionPlans'];
    Map<String, dynamic> energyCard = data['energyCardPlan'];

    // STEP 2: App displays plans to user
    // Show: "Monthly - €9.99", "Yearly - €99.99", "Energy Cards - €49.99"

    setState(() {
      subscriptionPlans = plans;
      energyCardPlan = energyCard;
    });
  }
}
```

### 2.5 🔍 Package Detection: How App Identifies Which Plan User is Buying

**Key Concept:** Each plan has a **unique ID** that links pricing to actual purchase.

#### Step-by-Step Package Identification

```
PRICING ENDPOINT RESPONSE
└─ subscriptionPlans: [
   {
     "id": "507f1f77bcf86cd799439011",        ← UNIQUE ID from database
     "name": "Monthly Premium",
     "priceEuros": 9.99,
     "type": "monthly"
   },
   {
     "id": "507f1f77bcf86cd799439012",        ← Different ID
     "name": "Yearly Premium",
     "priceEuros": 99.99,
     "type": "monthly"
   },
   {
     "id": "507f1f77bcf86cd799439013",        ← Another unique ID
     "name": "Energy Cards",
     "priceEuros": 49.99,
     "type": "lifetime"
   }
]

USER TAPS PURCHASE BUTTON FOR YEARLY PLAN
└─ App captures clicked plan's ID: "507f1f77bcf86cd799439012"
   └─ App uses this ID to find matching RevenueCat package
      └─ RevenueCat SDK has all App Store/Play Store products
      └─ SDK matches ID to correct product
         └─ iOS: Matches to App Store product ID
         └─ Android: Matches to Google Play product ID

REVENUCECAT SDK SHOWS PURCHASE DIALOG
└─ Dialog shows: "Yearly Premium - €99.99/year"
└─ User confirms purchase
   └─ iPhone: Opens App Store dialog
   └─ Android: Opens Play Billing dialog

PAYMENT PROCESSED
└─ RevenueCat receives receipt/token from store
└─ RevenueCat validates with Apple/Google
└─ RevenueCat webhook includes productId that was purchased

BACKEND RECEIVES WEBHOOK
└─ Webhook body includes: productId = "yearly_premium"
└─ Server knows exactly which package was purchased
└─ Creates IapTransaction with correct productId
└─ User can only access features for YEARLY plan
```

#### Data Flow Diagram

```dart
// PRICING from Backend
{
  "subscriptionPlans": [
    { "id": "plan_monthly_id", "name": "Monthly", ... },
    { "id": "plan_yearly_id", "name": "Yearly", ... }
  ]
}

// App stores these plans in memory
List<PricingPlan> plans = [...]; // Contains both plans with IDs

// User sees UI:
// [Button] Monthly - €9.99
// [Button] Yearly - €99.99

// User clicks Yearly button
// App extracts: planId = "plan_yearly_id"

// App asks RevenueCat SDK:
// "Which package matches ID: plan_yearly_id?"
// RevenueCat SDK has these configured packages:
// - Plan ID → iOS Product ID mapping
// - Plan ID → Android Product ID mapping

// SDK returns the correct Package object
// App shows purchase dialog for that package

// After purchase:
// RevenueCat webhook tells server:
// { "productId": "yearly_premium", "transactionId": "...", ... }
// Server knows user purchased YEARLY plan specifically
```

#### Real Code Example

```dart
// STEP 1: App gets pricing with IDs
final List<dynamic> plans = response['data']['subscriptionPlans'];
// plans[0] = { id: "507f1f77bcf86cd799439011", name: "Monthly" }
// plans[1] = { id: "507f1f77bcf86cd799439012", name: "Yearly" }

// STEP 2: User taps "Yearly" button - app captures its ID
String selectedPlanId = plans[1]['id']; // "507f1f77bcf86cd799439012"

// STEP 3: App asks RevenueCat: "What package has this ID?"
Offerings? offerings = await Purchases.getOfferings();
Package? selectedPackage = offerings!.current!.availablePackages
    .firstWhere((p) => p.storeProduct.identifier == selectedPlanId);
// selectedPackage now represents the YEARLY plan
// storeProduct.identifier = the ID we used for lookup

// STEP 4: RevenueCat handles purchase for that specific package
UserInfo userInfo = await Purchases.purchasePackage(selectedPackage);
// Purchase successful! RevenueCat knows it's YEARLY plan

// STEP 5: RevenueCat sends webhook to server
// Webhook includes: productId = "yearly_premium"
// Server creates IapTransaction with productId = "yearly_premium"
// User is now subscribed to YEARLY plan only
```

#### How Server Knows the Package Type

```
Webhook from RevenueCat:
{
  "event": { "type": "INITIAL_PURCHASE" },
  "subscriber": {
    "subscriptions": {
      "yearly_premium": {              ← This key is the product ID!
        "original_transaction_id": "...",
        "purchase_date": "...",
        "expires_date": "...",
        "is_active": true
      }
    }
  }
}

Server extracts productId: "yearly_premium"
Server knows user bought YEARLY plan specifically
Server can:
- Give appropriate access levels
- Charge correct price for renewal
- Calculate correct expiry date
- Track which plan user has
```

#### Package Matching Summary

| Step | What Happens                 | Data Used                                | Who Does It    |
| ---- | ---------------------------- | ---------------------------------------- | -------------- |
| 1    | Server returns pricing       | Each plan has unique `id` field          | Backend        |
| 2    | App displays pricing         | Shows all plans to user                  | Flutter App    |
| 3    | User clicks button           | App captures the plan's `id`             | User/App       |
| 4    | App finds RevenueCat package | Matches `id` to package in SDK           | RevenueCat SDK |
| 5    | Show purchase dialog         | For the specific selected package        | RevenueCat SDK |
| 6    | User confirms purchase       | On App Store / Google Play               | User           |
| 7    | Webhook sent to server       | Includes which `productId` was purchased | RevenueCat     |
| 8    | Server records transaction   | Stores the specific `productId`          | Backend        |
| 9    | User gets correct access     | Based on which package was purchased     | Backend        |

**Key Takeaway:** The `id` in pricing response is the unique identifier that ties together:

- Pricing display to user
- RevenueCat package lookup
- Webhook product identification
- Server-side access control

---

### 3. Handle Purchase Flow (Most Important!)

```dart
void purchaseSubscription(String planId) async {
  try {
    // STEP 3: Get offerings from RevenueCat (internal, no server call)
    Offerings? offerings = await Purchases.getOfferings();

    if (offerings?.current != null) {
      Package? package = offerings!.current!.availablePackages
          .firstWhere((p) => p.storeProduct.identifier == planId);

      // STEP 4: User sees RevenueCat purchase dialog
      // This is handled ENTIRELY by RevenueCat SDK
      UserInfo userInfo = await Purchases.purchasePackage(package);

      // STEP 5: Purchase successful! Get RevenueCat customer ID
      String revenueCatId = userInfo.originalAppUserId;
      print("Purchase successful! RevenueCat ID: $revenueCatId");

      // STEP 6: App MUST link RevenueCat ID to backend
      await linkRevenueCatIdToBackend(revenueCatId);

      // STEP 7: Check subscription status
      await checkSubscriptionStatus(revenueCatId);

    }
  } on PurchasesErrorCode catch (e) {
    print("Purchase failed: ${e.error.message}");
  }
}
```

### 4. Link RevenueCat ID to Backend

```dart
Future<void> linkRevenueCatIdToBackend(String revenueCatId) async {
  // STEP 6: App sends RevenueCat ID to backend
  // This is CRITICAL - server needs this to match subscriptions

  final response = await http.post(
    Uri.parse('https://yourapi.com/api/subscription/link-revenuecat-id'),
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $jwtToken',  // User's JWT token
    },
    body: jsonEncode({
      'revenueCatId': revenueCatId,  // Only thing app needs to send!
    }),
  );

  if (response.statusCode == 200) {
    print("RevenueCat ID linked successfully");
    // Server automatically handles everything else
  } else {
    print("Failed to link RevenueCat ID");
  }
}
```

### 5. Check Subscription Status

```dart
Future<Map<String, dynamic>> checkSubscriptionStatus(String revenueCatId) async {
  // STEP 7: App checks subscription status
  // Server automatically queries RevenueCat and returns status

  final response = await http.get(
    Uri.parse('https://yourapi.com/api/subscription/revenuecat-status?revenueCatId=$revenueCatId'),
    headers: {
      'Authorization': 'Bearer $jwtToken',
    },
  );

  if (response.statusCode == 200) {
    final status = jsonDecode(response.body)['data'];

    print("Has subscription: ${status['hasActiveSubscription']}");
    print("Expires: ${status['expiryDate']}");
    print("Days remaining: ${status['daysRemaining']}");

    return status;
  }

  return {};
}
```

### 6. Get User Features/Entitlements

```dart
Future<List<String>> getAvailableFeatures(String revenueCatId) async {
  // STEP 8: App gets list of features user can access
  // Server checks with RevenueCat and returns features

  final response = await http.get(
    Uri.parse('https://yourapi.com/api/subscription/revenuecat-entitlements?revenueCatId=$revenueCatId'),
    headers: {
      'Authorization': 'Bearer $jwtToken',
    },
  );

  if (response.statusCode == 200) {
    List<String> entitlements =
        List<String>.from(jsonDecode(response.body)['data']['entitlements']);

    // Display features based on entitlements
    bool hasPremium = entitlements.contains('premium');
    bool isAdFree = entitlements.contains('ad_free');

    return entitlements;
  }

  return [];
}
```

### 7. Complete App Flow

```dart
class SubscriptionPage extends StatefulWidget {
  @override
  State<SubscriptionPage> createState() => _SubscriptionPageState();
}

class _SubscriptionPageState extends State<SubscriptionPage> {
  List<dynamic> plans = [];
  bool isLoading = false;

  @override
  void initState() {
    super.initState();
    _initializeAndLoadPricing();
  }

  Future<void> _initializeAndLoadPricing() async {
    // App does: 1. Initialize RevenueCat
    await initializeRevenueCat();

    // App does: 2. Fetch pricing
    await displayPricingPlans();
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      children: [
        Text("Choose your plan"),

        // Display each plan
        ...plans.map((plan) {
          return ElevatedButton(
            onPressed: () => purchaseSubscription(plan['id']),
            child: Text("${plan['name']} - €${plan['priceEuros']}"),
          );
        }),

        // Server automatically:
        // - Validates purchase with App Store/Play Store
        // - Creates transaction record
        // - Updates user subscription status
        // - Handles renewals and expirations
      ],
    );
  }
}
```

---

## Request/Response Examples for App

### 1. GET Pricing (App Initiated)

**App sends:**

```
GET /api/subscription/pricing
(No headers, no body - public endpoint)
```

**Server returns:**

```json
{
  "code": 200,
  "data": {
    "subscriptionPlans": [
      {
        "id": "507f1f77bcf86cd799439011",
        "name": "Monthly Premium",
        "priceEuros": 9.99,
        "description": "Monthly subscription"
      }
    ],
    "energyCardPlan": { ... }
  }
}
```

### 2. POST Link RevenueCat ID (App Initiated)

**App sends:**

```
POST /api/subscription/link-revenuecat-id
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "revenueCatId": "user_123456"
}
```

**Server returns:**

```json
{
  "code": 200,
  "data": {
    "revenueCatId": "user_123456"
  },
  "message": "RevenueCat ID linked successfully"
}
```

**Server then AUTOMATICALLY:**

- Saves revenueCatId to user record
- Waits for RevenueCat webhook
- Updates user.isPremiumMember when webhook arrives

### 3. GET Subscription Status (App Initiated)

**App sends:**

```
GET /api/subscription/revenuecat-status?revenueCatId=user_123456
Authorization: Bearer <jwt-token>
```

**Server AUTOMATICALLY:**

- Calls RevenueCat API with revenueCatId
- Fetches current subscription status
- Calculates days remaining
- Returns to app

**Server returns:**

```json
{
  "code": 200,
  "data": {
    "hasActiveSubscription": true,
    "expiryDate": "2025-07-08T10:00:00Z",
    "daysRemaining": 30
  }
}
```

### 4. GET Entitlements (App Initiated)

**App sends:**

```
GET /api/subscription/revenuecat-entitlements?revenueCatId=user_123456
Authorization: Bearer <jwt-token>
```

**Server AUTOMATICALLY:**

- Calls RevenueCat API
- Gets active entitlements for user
- Returns features list

**Server returns:**

```json
{
  "code": 200,
  "data": {
    "entitlements": ["premium", "ad_free", "early_access"]
  }
}
```

---

## Step 1: User Requests Pricing

### Endpoint

```
GET /api/subscription/pricing
Public endpoint (no authentication required)
```

### Request

```bash
curl https://yourapi.com/api/subscription/pricing
```

### Response

```json
{
  "code": 200,
  "data": {
    "subscriptionPlans": [
      {
        "id": "507f1f77bcf86cd799439011",
        "name": "Monthly Premium",
        "type": "monthly",
        "priceCents": 999,
        "priceEuros": 9.99,
        "description": "Monthly subscription to premium features",
        "eligibility": "Available for all users"
      },
      {
        "id": "507f1f77bcf86cd799439012",
        "name": "Yearly Premium",
        "type": "monthly",
        "priceCents": 9999,
        "priceEuros": 99.99,
        "description": "Yearly subscription at discounted rate",
        "eligibility": "Available for all users"
      }
    ],
    "energyCardPlan": {
      "id": "507f1f77bcf86cd799439013",
      "name": "Energy Cards Pack",
      "type": "lifetime",
      "priceCents": 4999,
      "priceEuros": 49.99,
      "description": "One-time purchase of energy cards",
      "eligibility": "Available for all users"
    },
    "subscriptionPriceEuros": 9.99,
    "subscriptionPriceCents": 999,
    "energyCardPriceEuros": 49.99,
    "energyCardPriceCents": 4999,
    "maxEnergyCards": 1000,
    "referralMilestone": 10,
    "currency": "EUR"
  },
  "message": "Pricing retrieved successfully"
}
```

### What the App Does With This Data

**In Flutter:**

```dart
// 1. Display pricing options to user
List<PricingPlan> plans = response['data']['subscriptionPlans'];
energyCard = response['data']['energyCardPlan'];

// 2. Show buttons for each plan
// "Subscribe Monthly - €9.99"
// "Subscribe Yearly - €99.99"
// "Buy Energy Cards - €49.99"

// 3. Initialize RevenueCat with the same plans
RevenueCat.configureWithAPIKey(
  androidAPIKey: "your_key",
  iosAPIKey: "your_key",
);
```

---

## Step 2: User Initiates Purchase in Mobile App

When user taps a subscription button:

### What Happens in Flutter

```dart
// 1. Initialize RevenueCat
await Purchases.setup("goog_...", appUserID: "user_id");

// 2. Fetch offerings from RevenueCat
Offerings? offerings = await Purchases.getOfferings();

// 3. Show packages to user
for (Package package in offerings.current!.availablePackages) {
  print("${package.storeProduct.title} - ${package.storeProduct.priceString}");
}

// 4. User taps to purchase
try {
  UserInfo userInfo = await Purchases.purchasePackage(package);
  print("Purchase successful!");
  revenueCatId = userInfo.originalAppUserId;

  // 5. Send RevenueCat ID to backend
  await linkRevenueCatIdToBackend(revenueCatId);
} catch (e) {
  print("Purchase failed: $e");
}
```

---

## Step 3: RevenueCat Handles Purchase Validation

### What Happens Behind the Scenes

```
User clicks "Purchase" in app
         │
         ├─ For iOS:
         │   └─ StoreKit 2 shows purchase dialog
         │      └─ Apple validates receipt
         │         └─ RevenueCat receives callback
         │            └─ Stores transaction in RevenueCat
         │
         └─ For Android:
             └─ Google Play Billing shows purchase dialog
                └─ Google validates purchase token
                   └─ RevenueCat receives callback
                      └─ Stores transaction in RevenueCat

After validation:
    │
    └─ RevenueCat updates customer profile with:
       ├─ Active subscriptions
       ├─ Entitlements
       ├─ Purchase dates
       ├─ Expiry dates
       └─ Auto-renewal status

    └─ RevenueCat sends INITIAL_PURCHASE webhook to your backend
```

**Key Point:** The app gets the RevenueCat ID (customer ID) immediately after successful purchase.

---

## Step 4: App Links RevenueCat ID to Backend

### Endpoint

```
POST /api/subscription/link-revenuecat-id
Requires: JWT authentication token
```

### Request

```json
{
  "revenueCatId": "user_123456"
}
```

### Backend Process

```
1. Verify JWT token
   └─ Extract userId from token

2. Look up user in database
   └─ Find user by _id

3. Store RevenueCat ID
   └─ user.revenueCatId = "user_123456"
   └─ Save to MongoDB

4. Return success
   └─ Response: { revenueCatId: "user_123456" }
```

### Response

```json
{
  "code": 200,
  "data": {
    "revenueCatId": "user_123456"
  },
  "message": "RevenueCat ID linked successfully"
}
```

---

## Step 5: Backend Receives Webhook Event

### When RevenueCat Sends Webhook

**Immediately after purchase:**

```
RevenueCat → POST /api/subscription/webhook/revenuecat
{
  "event": {
    "type": "INITIAL_PURCHASE"
  },
  "subscriber": {
    "original_app_user_id": "user_123456",
    "app_user_id": "user_123456",
    "subscriptions": {
      "premium_monthly": {
        "original_transaction_id": "txn_789",
        "purchase_date": "2025-06-08T10:00:00Z",
        "expires_date": "2025-07-08T10:00:00Z",
        "is_active": true
      }
    }
  }
}
```

### Webhook Processing Flow

```
1. Verify webhook authorization header
  └─ Using REVENUECAT_WEBHOOK_AUTH
  └─ Compare Authorization header value

2. Find user by RevenueCat ID
   └─ Query: User.findOne({ revenueCatId: "user_123456" })

3. Parse subscription details
   └─ Extract: productId, transactionId, expiryDate, autoRenewing

4. Create transaction record in database
   └─ IapTransaction.create({
        userId: user._id,
        platform: "ios" | "android",
        productId: "premium_monthly",
        transactionId: "txn_789",
        purchaseDate: Date,
        expiryDate: Date,
        status: "active",
        autoRenewing: true
      })

5. Update user subscription status
   └─ user.isPremiumMember = true
   └─ user.subscriptionStatus = "active"
   └─ user.everSubscribed = true
   └─ user.save()

6. Return success to RevenueCat
   └─ HTTP 200 (confirms webhook received)
```

---

## Step 6: Check Subscription Status

### Endpoint

```
GET /api/subscription/revenuecat-status?revenueCatId=user_123456
Requires: JWT authentication token
```

### Request

```bash
curl -H "Authorization: Bearer <jwt-token>" \
  "https://yourapi.com/api/subscription/revenuecat-status?revenueCatId=user_123456"
```

### Backend Process

```
1. Verify JWT token

2. Call RevenueCat API
   └─ RevenueCatService.hasActiveSubscription(revenueCatId)
   └─ Check if subscription is active

3. Get expiry date
   └─ RevenueCatService.getSubscriptionExpiryDate(revenueCatId)
   └─ Calculate days remaining

4. Return status
   └─ {
        hasActiveSubscription: true,
        expiryDate: "2025-07-08T10:00:00Z",
        daysRemaining: 30
      }
```

### Response

```json
{
  "code": 200,
  "data": {
    "hasActiveSubscription": true,
    "expiryDate": "2025-07-08T10:00:00Z",
    "daysRemaining": 30
  },
  "message": "RevenueCat status retrieved"
}
```

---

## Step 7: Get User Entitlements

### Endpoint

```
GET /api/subscription/revenuecat-entitlements?revenueCatId=user_123456
Requires: JWT authentication token
```

### Request

```bash
curl -H "Authorization: Bearer <jwt-token>" \
  "https://yourapi.com/api/subscription/revenuecat-entitlements?revenueCatId=user_123456"
```

### Backend Process

```
1. Verify JWT token

2. Call RevenueCat API
   └─ RevenueCatService.getActiveEntitlements(revenueCatId)
   └─ Fetch list of granted features

3. Return entitlements
   └─ Array of feature names the user has access to
```

### Response

```json
{
  "code": 200,
  "data": {
    "entitlements": ["premium", "ad_free"]
  },
  "message": "Entitlements retrieved"
}
```

---

## Complete User Journey Timeline

```
┌─ Mobile App                                Backend              RevenueCat
│
├─ User opens app
├─ GET /subscription/pricing ─────────────────────────────→ Returns pricing options
├─ Display pricing UI
│
├─ User taps "Subscribe"
├─ RevenueCat SDK handles purchase ─────────────────────→ Validates receipt
│                                                           └─ Stores subscription
├─ Purchase successful ← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ← Returns customer ID
├─ Get RevenueCat ID: "user_123456"
│
├─ POST /link-revenuecat-id ────────────────────────────→ Stores revenueCatId
│                                                           └─ Updates User model
│
├─                                    ← ← ← INITIAL_PURCHASE webhook ← ← ←
│                                    │ Creates IapTransaction
│                                    │ Updates user.isPremiumMember
│
├─ GET /revenuecat-status ─────────────────────────────→ Queries RevenueCat
│                                                        └─ Returns active status
├─ Display "✓ Premium Active"
│
└─ User has full access to premium features

```

---

## Key Database Records Created

### 1. User Model Update

```javascript
{
  _id: ObjectId("507f1f77bcf86cd799439014"),
  email: "user@example.com",
  revenueCatId: "user_123456",        // ← Linked after purchase
  isPremiumMember: true,               // ← Updated by webhook
  subscriptionStatus: "active",        // ← Updated by webhook
  everSubscribed: true,                // ← Set once at first purchase
  createdAt: "2025-05-01T00:00:00Z",
  updatedAt: "2025-06-08T10:00:00Z"
}
```

### 2. IapTransaction Record

```javascript
{
  _id: ObjectId("507f1f77bcf86cd799439015"),
  userId: ObjectId("507f1f77bcf86cd799439014"),
  platform: "ios",                     // or "android"
  productId: "premium_monthly",
  transactionId: "txn_789",
  purchaseDate: "2025-06-08T10:00:00Z",
  expiryDate: "2025-07-08T10:00:00Z",
  status: "active",                    // or "expired", "cancelled"
  autoRenewing: true,
  cancellationDate: null,
  metadata: {
    appUserId: "user_123456",
    eventType: "INITIAL_PURCHASE",
    validatedAt: "2025-06-08T10:00:00Z"
  },
  createdAt: "2025-06-08T10:00:00Z"
}
```

---

## Webhook Events Handled

| Event                | When                 | Action                                    |
| -------------------- | -------------------- | ----------------------------------------- |
| **INITIAL_PURCHASE** | First purchase       | Activate subscription, create transaction |
| **RENEWAL**          | Auto-renewal occurs  | Update expiry date, keep active           |
| **EXPIRATION**       | Subscription expires | Mark as inactive                          |
| **CANCELLATION**     | User cancels         | Mark as cancelled, optionally notify      |
| **UNCANCELLATION**   | User re-enables      | Reactivate subscription                   |
| **BILLING_ISSUE**    | Payment failed       | Notify user, optionally pause access      |

---

## Subscription Lifecycle

```
User purchases
    │
    ├─ INITIAL_PURCHASE event
    ├─ status = "active"
    ├─ isPremiumMember = true
    │
    ├─ (subscription period: 30 days)
    │
    ├─ Auto-renewal triggered
    ├─ RENEWAL event
    ├─ expiryDate updated
    ├─ status stays "active"
    │
    ├─ OR: User manually cancels
    ├─ CANCELLATION event
    ├─ cancellationDate = now
    ├─ status = "cancelled"
    ├─ isPremiumMember = false
    │
    └─ Subscription ends
```

---

## Security Considerations

### 1. JWT Authentication

- All endpoints except `/pricing` and `/webhook/revenuecat` require JWT
- JWT verified via `verifyJWT` middleware
- User ID extracted from token payload

### 2. Webhook Authorization Verification

- RevenueCat sends configured Authorization header for each webhook
- Backend verifies it using `REVENUECAT_WEBHOOK_AUTH`
- Prevents unauthorized webhook spoofing

### 3. RevenueCat Data Flow

- Credentials never sent to app
- App doesn't see RevenueCat API key
- All validation happens server-to-server
- Transaction receipts validated by RevenueCat

---

## Testing the Flow

### 1. Test with RevenueCat Sandbox

```dart
// In Flutter during development
Purchases.setup(
  "appl_...",  // iOS API Key
  appUserID: "test_user"
);

// Use TestFlight (iOS) or Internal Testing (Android)
// to test with RevenueCat's sandbox environment
```

### 2. Test with Mock Webhook

```bash
curl -X POST http://localhost:3000/api/subscription/webhook/revenuecat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your_webhook_auth_token_here" \
  -d '{
    "event": { "type": "INITIAL_PURCHASE" },
    "subscriber": {
      "original_app_user_id": "user_123456",
      "subscriptions": {
        "premium": {
          "original_transaction_id": "txn_123",
          "purchase_date": "2025-06-08T00:00:00Z",
          "expires_date": "2025-07-08T00:00:00Z",
          "is_active": true
        }
      }
    }
  }'
```

---

## Summary

**The complete flow:**

1. ✅ App fetches pricing (public endpoint)
2. ✅ User initiates purchase in app (RevenueCat SDK handles)
3. ✅ RevenueCat validates with App Store/Play Store
4. ✅ App gets RevenueCat customer ID
5. ✅ App links ID to backend `/link-revenuecat-id`
6. ✅ Backend receives webhook event from RevenueCat
7. ✅ Backend creates transaction record and activates user
8. ✅ App can check status with `/revenuecat-status`
9. ✅ App can get features with `/revenuecat-entitlements`
10. ✅ User has full access to premium features

All handled securely with webhooks, JWT auth, and signature verification.
