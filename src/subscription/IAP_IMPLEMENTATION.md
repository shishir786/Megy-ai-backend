# In-App Purchase (IAP) Implementation with RevenueCat

## Overview

This implementation uses **RevenueCat** to handle in-app purchases for both iOS (App Store) and Android (Google Play). RevenueCat abstracts the complexity of managing subscriptions across multiple platforms with a unified API.

## Why RevenueCat?

- ✅ **Single API** for iOS and Android
- ✅ **Automatic validation** with App Store and Play Store
- ✅ **Webhook support** for all lifecycle events
- ✅ **Cross-platform user management** with consistent customer IDs
- ✅ **Analytics dashboard** built-in
- ✅ **No need to manage sensitive credentials** (app credentials stay on RevenueCat)
- ✅ **Auto-renewable subscriptions** handled automatically

## Architecture

```
┌─────────────┐
│  iOS App    │
└──────┬──────┘
       │
       ├─ Uses StoreKit 2 to handle purchase
       ├─ Sends receipt/customer ID to backend
       └─ Receives subscription status

┌─────────────┐
│ Android App │
└──────┬──────┘
       │
       ├─ Uses Google Play Billing to handle purchase
       ├─ Sends customer ID to backend
       └─ Receives subscription status

       │
       ▼
┌──────────────────────────┐
│   Your Backend Server    │
└──────────┬───────────────┘
           │
           ├─ POST /link-revenuecat-id        (Link user to RevenueCat)
           ├─ GET  /revenuecat-status         (Check subscription)
           ├─ GET  /revenuecat-entitlements   (Get access levels)
           └─ POST /webhook/revenuecat        (Receive events)

           │
           ▼
┌──────────────────────────┐
│     RevenueCat API       │
│  api.revenuecat.com      │
└──────────┬───────────────┘
           │
           ├─ Validates with App Store
           ├─ Validates with Google Play
           ├─ Manages subscriptions
           └─ Sends webhooks for events
```

## Setup

### 1. Create RevenueCat Account

1. Go to [RevenueCat.com](https://www.revenuecat.com)
2. Sign up and create an app
3. Get your **API Key** from Settings → API Keys
4. Set a webhook **Authorization header value** in Settings → Integrations → Webhooks

### 2. Configure Environment Variables

```bash
# RevenueCat API
REVENUECAT_API_KEY=your_api_key_here
REVENUECAT_WEBHOOK_AUTH=Bearer your_webhook_auth_token_here
```

### 3. Set Webhook URL in RevenueCat

1. Go to RevenueCat Dashboard → Settings → Webhooks
2. Add webhook URL: `https://yourapi.com/api/subscription/webhook/revenuecat`
3. Subscribe to events:
   - INITIAL_PURCHASE
   - RENEWAL
   - EXPIRATION
   - CANCELLATION
   - UNCANCELLATION
   - BILLING_ISSUE

## API Endpoints

### 1. Link RevenueCat Customer ID

After user makes a purchase in the app, link their RevenueCat ID to your backend:

```
POST /api/subscription/link-revenuecat-id
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "revenueCatId": "user_123456"  // From RevenueCat SDK
}

Response:
{
  "code": 200,
  "data": {
    "revenueCatId": "user_123456"
  },
  "message": "RevenueCat ID linked successfully"
}
```

### 2. Get Subscription Status

```
GET /api/subscription/revenuecat-status?revenueCatId=user_123456
Authorization: Bearer <jwt-token>

Response:
{
  "code": 200,
  "data": {
    "hasActiveSubscription": true,
    "expiryDate": "2025-06-08T10:00:00Z",
    "daysRemaining": 31
  }
}
```

### 3. Get User Entitlements

```
GET /api/subscription/revenuecat-entitlements?revenueCatId=user_123456
Authorization: Bearer <jwt-token>

Response:
{
  "code": 200,
  "data": {
    "entitlements": ["premium", "pro"]
  }
}
```

## Mobile Implementation

### iOS - Swift with StoreKit 2 + RevenueCat SDK

```swift
import RevenueCat

// 1. Configure RevenueCat when app launches
class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
    ) -> Bool {
        Purchases.debugLogsEnabled = true
        Purchases.configure(withAPIKey: "your_revenuecat_api_key")
        return true
    }
}

// 2. Get customer ID (unique per user)
let customerId = Purchases.shared.appUserID

// 3. Send to backend to link
func linkRevenueCatId(customerId: String) async {
    let url = URL(string: "https://yourapi.com/api/subscription/link-revenuecat-id")!
    var request = URLRequest(url: url)
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.setValue("Bearer \(jwtToken)", forHTTPHeaderField: "Authorization")

    let payload = ["revenueCatId": customerId]
    request.httpBody = try JSONEncoder().encode(payload)

    let (_, response) = try await URLSession.shared.data(for: request)
    print("Customer linked: \(response)")
}

// 4. Check subscription status
func checkSubscriptionStatus() async {
    do {
        let customerInfo = try await Purchases.shared.customerInfo()

        if customerInfo.entitlements.active.isEmpty {
            print("No active subscriptions")
        } else {
            for entitlement in customerInfo.entitlements.active.values {
                print("Active entitlement: \(entitlement.identifier)")
                print("Expires: \(entitlement.expirationDate)")
            }
        }
    } catch {
        print("Error: \(error)")
    }
}

// 5. Purchase a subscription
func purchaseSubscription(packageId: String) async {
    do {
        guard let package = try await Purchases.shared.offerings()
            .current?
            .package(identifier: packageId) else { return }

        let (transaction, customerInfo) = try await Purchases.shared.purchase(package: package)

        print("Purchase successful!")
        print("RevenueCat handles validation automatically")

        // Check new subscription status
        if !customerInfo.entitlements.active.isEmpty {
            // User now has access
        }
    } catch {
        print("Purchase error: \(error)")
    }
}
```

### Android - Kotlin with Google Play Billing + RevenueCat SDK

```kotlin
import com.revenuecat.purchases.Purchases
import com.revenuecat.purchases.PurchasesError
import com.revenuecat.purchases.interfaces.LogInCallback

class MainActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // 1. Configure RevenueCat
        Purchases.debugLogsEnabled = true
        Purchases.configure(this, "your_revenuecat_api_key")
    }

    // 2. Get customer ID
    fun getCustomerId() {
        val customerId = Purchases.sharedInstance.appUserID
        println("Customer ID: $customerId")

        // Send to backend
        linkRevenueCatId(customerId)
    }

    // 3. Link RevenueCat ID
    private fun linkRevenueCatId(customerId: String) {
        val payload = mapOf("revenueCatId" to customerId)
        val request = Request.Builder()
            .url("https://yourapi.com/api/subscription/link-revenuecat-id")
            .post(RequestBody.create(
                MediaType.parse("application/json"),
                JSONObject(payload).toString()
            ))
            .addHeader("Authorization", "Bearer $jwtToken")
            .build()

        httpClient.newCall(request).enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                Log.e("IAP", "Failed to link RevenueCat ID", e)
            }

            override fun onResponse(call: Call, response: Response) {
                if (response.isSuccessful) {
                    Log.d("IAP", "Customer linked successfully")
                }
            }
        })
    }

    // 4. Check subscription status
    fun checkSubscriptionStatus() {
        Purchases.sharedInstance.customerInfo { customerInfo ->
            if (customerInfo.entitlements.active.isEmpty()) {
                Log.d("IAP", "No active subscriptions")
            } else {
                customerInfo.entitlements.active.forEach { (key, entitlement) ->
                    Log.d("IAP", "Active: $key expires ${entitlement.expirationDate}")
                }
            }
        }
    }

    // 5. Purchase subscription
    fun purchaseSubscription(offering: Offering) {
        Purchases.sharedInstance.purchase(
            activity = this,
            offering = offering,
            onError = { error ->
                Log.e("IAP", "Purchase failed: ${error.message}")
            },
            onSuccess = { product, customerInfo ->
                Log.d("IAP", "Purchase successful!")
                // RevenueCat handles validation automatically
                if (customerInfo.entitlements.active.isNotEmpty()) {
                    // User has access
                }
            }
        )
    }
}
```

## Backend Webhook Handling

RevenueCat sends webhooks for all subscription events. These are automatically handled by the webhook controller:

### Events Handled

| Event              | Action                                    |
| ------------------ | ----------------------------------------- |
| `INITIAL_PURCHASE` | Create transaction, activate subscription |
| `RENEWAL`          | Update transaction with new expiry        |
| `EXPIRATION`       | Mark subscription as expired              |
| `CANCELLATION`     | Cancel subscription                       |
| `UNCANCELLATION`   | Reactivate subscription                   |
| `BILLING_ISSUE`    | Log warning (optional: notify user)       |

### Example Webhook Payload

```json
{
  "event": {
    "type": "INITIAL_PURCHASE",
    "id": "evt_12345"
  },
  "subscriber": {
    "original_app_user_id": "user_123456",
    "app_user_id": "user_123456",
    "subscriptions": {
      "premium_monthly": {
        "expiresDate": "2025-06-08T10:00:00Z",
        "purchaseDate": "2025-05-08T10:00:00Z",
        "productIdentifier": "com.yourapp.premium_monthly",
        "isSandbox": false,
        "originalTransactionId": "1234567890",
        "isActive": true,
        "periodType": "normal"
      }
    }
  }
}
```

## Database Schema

### IapTransaction Collection

Stores all transactions from RevenueCat webhooks:

```typescript
{
  _id: ObjectId,
  userId: ObjectId,              // Your user
  platform: "production|sandbox", // RevenueCat platform
  productId: string,             // Product identifier
  transactionId: string,         // Transaction ID from RevenueCat
  purchaseDate: Date,
  expiryDate: Date,
  status: "active|expired|cancelled",
  autoRenewing: boolean,
  metadata: {
    appUserId: string,           // RevenueCat customer ID
    eventType: string,           // INITIAL_PURCHASE, RENEWAL, etc.
    validatedAt: Date,
    lastUpdated: Date
  },
  createdAt: Date,
  updatedAt: Date
}
```

## Testing

### iOS Sandbox Testing

1. Go to App Store Connect → Sandbox Accounts
2. Create test account
3. Go to Settings → Accounts on iOS device
4. Sign in with sandbox account
5. Make purchases in your app
6. Test will auto-renew daily

### Android Testing

1. Create test account in Google Play Console
2. Add email to internal test track
3. Install app from Play Store link
4. Make test purchases
5. Test will auto-renew after 5 minutes

### Using RevenueCat Dashboard

- View all transactions in real-time
- Monitor subscription metrics
- Test webhook delivery
- Debug customer issues

## Security

- ✅ RevenueCat securely stores Apple/Google credentials
- ✅ You never handle raw receipts/tokens
- ✅ Webhook signature verification prevents fraud
- ✅ JWT authentication on all endpoints
- ✅ RevenueCat servers validate with official stores

## Monitoring & Analytics

RevenueCat provides built-in dashboard for:

- Total subscriptions
- Churn rate
- Renewal rate
- Revenue metrics
- Cohort analysis
- MRR (Monthly Recurring Revenue)

## Migration from Direct Validation

If you were using direct Apple/Google validation:

1. Keep `IapTransaction` model for transaction history
2. Map RevenueCat webhooks to your transaction records
3. Gradually migrate users to link RevenueCat IDs
4. Keep both validation methods during transition

## Troubleshooting

### "Customer not found in RevenueCat"

- Ensure mobile app is using RevenueCat SDK
- Make sure customer ID is sent correctly
- Check RevenueCat API key is correct

### "Subscription not appearing"

- Allow 2-3 seconds for webhook delivery
- Check webhook URL is publicly accessible
- Verify webhook authorization header value matches

### "Invalid webhook authorization"

- Check `REVENUECAT_WEBHOOK_AUTH` is set
- Verify exact Authorization header value from RevenueCat dashboard webhook config

## References

- [RevenueCat Documentation](https://docs.revenuecat.com)
- [Flutter + RevenueCat Guide](https://docs.revenuecat.com/docs/flutter)
- [Webhook Events](https://docs.revenuecat.com/docs/webhooks)

## Mobile Implementation - Flutter + RevenueCat

RevenueCat provides official Flutter SDK that handles all platform differences automatically.

### Setup Flutter Project

```bash
# Add RevenueCat SDK to pubspec.yaml
flutter pub add purchases_flutter

# Or add manually to pubspec.yaml:
# dependencies:
#   purchases_flutter: ^7.0.0
```

### iOS & Android Setup (RevenueCat handles this)

RevenueCat SDK automatically:

- Configures StoreKit 2 for iOS
- Configures Google Play Billing for Android
- Handles all platform-specific receipt validation
- No manual configuration needed!

### Implement RevenueCat in Flutter

```dart
import 'package:purchases_flutter/purchases_flutter.dart';

class SubscriptionManager {
  // 1. Initialize RevenueCat when app launches
  Future<void> initializeRevenueCat() async {
    await Purchases.setLogLevel(LogLevel.debug);

    // Configure with your API key
    PurchasesConfiguration configuration = PurchasesConfiguration(
      "your_revenuecat_api_key"
    );

    await Purchases.configure(configuration);
  }

  // 2. Get customer ID
  Future<String> getCustomerId() async {
    final appUserID = await Purchases.appUserID;
    print('Customer ID: $appUserID');
    return appUserID;
  }

  // 3. Link RevenueCat ID to backend
  Future<void> linkRevenueCatId(String jwtToken) async {
    try {
      final customerId = await getCustomerId();

      final response = await http.post(
        Uri.parse('https://yourapi.com/api/subscription/link-revenuecat-id'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $jwtToken',
        },
        body: jsonEncode({
          'revenueCatId': customerId,
        }),
      );

      if (response.statusCode == 200) {
        print('RevenueCat ID linked successfully');
      }
    } catch (e) {
      print('Error linking RevenueCat ID: $e');
    }
  }

  // 4. Check subscription status
  Future<bool> hasActiveSubscription() async {
    try {
      final customerInfo = await Purchases.getCustomerInfo();

      if (customerInfo.entitlements.active.isEmpty) {
        print('No active subscriptions');
        return false;
      }

      for (var entitlement in customerInfo.entitlements.active.values) {
        print('Active entitlement: ${entitlement.identifier}');
        print('Expires: ${entitlement.expirationDate}');
      }

      return true;
    } on PlatformException catch (e) {
      print('Error checking subscription: ${e.code}');
      return false;
    }
  }

  // 5. Get active entitlements
  Future<List<String>> getActiveEntitlements() async {
    try {
      final customerInfo = await Purchases.getCustomerInfo();
      return customerInfo.entitlements.active.keys.toList();
    } on PlatformException catch (e) {
      print('Error getting entitlements: ${e.code}');
      return [];
    }
  }

  // 6. Fetch and display offerings
  Future<void> displaySubscriptions() async {
    try {
      final offerings = await Purchases.getOfferings();

      if (offerings.current == null) {
        print('No offerings configured in RevenueCat');
        return;
      }

      for (var package in offerings.current!.availablePackages) {
        print('Package: ${package.identifier}');
        print('Price: ${package.storeProduct.priceString}');
      }
    } on PlatformException catch (e) {
      print('Error fetching offerings: ${e.code}');
    }
  }

  // 7. Purchase subscription
  Future<bool> purchaseSubscription(Package package) async {
    try {
      final customerInfo = await Purchases.purchasePackage(package);

      print('Purchase successful!');
      print('RevenueCat handles validation automatically');

      if (customerInfo.entitlements.active.isNotEmpty) {
        print('User now has access!');
        return true;
      }

      return false;
    } on PlatformException catch (e) {
      if (e.code == 'PurchaseCancelledError') {
        print('User cancelled purchase');
      } else {
        print('Purchase failed: ${e.message}');
      }
      return false;
    }
  }

  // 8. Restore purchases
  Future<bool> restorePurchases() async {
    try {
      final customerInfo = await Purchases.restorePurchases();

      if (customerInfo.entitlements.active.isNotEmpty) {
        print('Purchases restored successfully');
        return true;
      }

      return false;
    } on PlatformException catch (e) {
      print('Error restoring purchases: ${e.code}');
      return false;
    }
  }

  // 9. Handle customer info updates
  void setupCustomerInfoListener() {
    Purchases.addCustomerInfoUpdateListener((customerInfo) {
      print('Customer info updated');

      if (customerInfo.entitlements.active.isEmpty) {
        print('Subscription expired or cancelled');
      } else {
        print('Subscription is active');
      }
    });
  }
}
```

### Usage in UI

```dart
class SubscriptionScreen extends StatefulWidget {
  @override
  State<SubscriptionScreen> createState() => _SubscriptionScreenState();
}

class _SubscriptionScreenState extends State<SubscriptionScreen> {
  late SubscriptionManager _subscriptionManager;

  @override
  void initState() {
    super.initState();
    _subscriptionManager = SubscriptionManager();
    _initSubscriptions();
  }

  Future<void> _initSubscriptions() async {
    await _subscriptionManager.initializeRevenueCat();
    await _subscriptionManager.linkRevenueCatId(jwtToken);
    await _subscriptionManager.setupCustomerInfoListener();
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<bool>(
      future: _subscriptionManager.hasActiveSubscription(),
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return CircularProgressIndicator();
        }

        if (snapshot.data == true) {
          return Text('You have an active subscription!');
        }

        return ElevatedButton(
          onPressed: () async {
            final offerings = await Purchases.getOfferings();
            if (offerings.current != null) {
              final package = offerings.current!.availablePackages.first;
              await _subscriptionManager.purchaseSubscription(package);
            }
          },
          child: Text('Subscribe Now'),
        );
      },
    );
  }
}
```

## Environment Setup - RevenueCat Only

```bash
# RevenueCat API (this is all you need!)
REVENUECAT_API_KEY=your_api_key_here
REVENUECAT_WEBHOOK_AUTH=Bearer your_webhook_auth_token_here
```

That's it! No need for App Store secrets or Google Service Accounts.

## Database Schema

### IapTransaction Collection

```typescript
{
  _id: ObjectId,
  userId: ObjectId,
  platform: "production|sandbox",  // RevenueCat platform
  productId: string,               // Product identifier
  transactionId: string,           // Transaction ID
  purchaseDate: Date,
  expiryDate: Date,
  status: "active|expired|cancelled",
  autoRenewing: boolean,
  metadata: {
    appUserId: string,             // RevenueCat customer ID
    eventType: string,             // INITIAL_PURCHASE, RENEWAL, etc.
    validatedAt: Date
  },
  createdAt: Date,
  updatedAt: Date
}
```

## Testing

### iOS Testing (Sandbox)

1. Configure in App Store Connect
2. RevenueCat SDK automatically uses sandbox in development
3. Create test account in App Store Connect → Sandbox
4. App handles everything automatically

### Android Testing (Sandbox)

1. Configure in Google Play Console
2. RevenueCat SDK automatically uses sandbox in development
3. Create test account in Google Play Console
4. App handles everything automatically

### Using RevenueCat Dashboard

- View all transactions in real-time
- Monitor subscription metrics
- Test webhook delivery
- Debug customer issues
- No manual API calls needed!

## Security

- ✅ RevenueCat securely stores Apple/Google credentials
- ✅ Flutter SDK handles all encryption
- ✅ Webhook signature verification prevents fraud
- ✅ JWT authentication on all backend endpoints
- ✅ No sensitive credentials in your app code

## Monitoring & Analytics

RevenueCat provides built-in dashboard for:

- Total subscriptions
- Churn rate
- Renewal rate
- Revenue metrics
- Cohort analysis
- MRR (Monthly Recurring Revenue)
- iOS vs Android breakdown

## References

- [RevenueCat Documentation](https://docs.revenuecat.com)
- [RevenueCat Flutter SDK](https://docs.revenuecat.com/docs/flutter)
- [RevenueCat Setup Guide](https://docs.revenuecat.com/docs/getting-started)
- [Webhook Events](https://docs.revenuecat.com/docs/webhooks)
