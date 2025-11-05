# 💳 Stripe Integration - $99 One-Time Payment

## Overview

Simple subscription model:
- **$99 one-time payment** = Lifetime access to ALL courses
- **Stripe-only** payment processing
- **Status: `completed`** = User has access

## Status Flow

```
Normal Flow:
pending → checkout.session.completed → completed ✅

Safety Net (if checkout webhook fails):
pending → payment_intent.succeeded → pending ⚠️ → Admin activates → completed ✅

Failed Payment:
pending → payment_intent.payment_failed → failed ❌
```

## Webhook Safety Net

Your system has **dual webhook protection**:

1. **Primary**: `checkout.session.completed` → Auto-activates (`status: 'completed'`)
2. **Backup**: `payment_intent.succeeded` → Creates pending (`status: 'pending'`)

### Why This Matters

Sometimes `checkout.session.completed` webhook fails due to:
- Network issues
- Webhook endpoint downtime
- Race conditions
- Stripe delivery delays

**Solution**: If payment succeeds but checkout doesn't complete:
- `payment_intent.succeeded` creates a **pending subscription**
- Admin sees alert on dashboard
- Admin manually activates with one click
- User gets access (no payment lost!)

## Setup

### 1. Install Stripe

```bash
npm install stripe
```

### 2. Add Environment Variables

In `.env.local`:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Set up Stripe Webhook

1. Go to https://dashboard.stripe.com/webhooks
2. Click "Add endpoint"
3. URL: `https://yourdomain.com/api/webhooks/stripe`
4. Events to listen for:
   - `checkout.session.completed`
   - `payment_intent.succeeded` (optional)
   - `payment_intent.payment_failed` (optional)
5. Copy the webhook secret → `STRIPE_WEBHOOK_SECRET`

## How It Works

### Normal Flow (99% of cases)

```
1. User clicks "Subscribe" button
   ↓
2. createCheckoutSession() server action runs
   ↓
3. User redirected to Stripe checkout page
   ↓
4. User enters card info and pays $99
   ↓
5. Stripe webhook: checkout.session.completed → /api/webhooks/stripe
   ↓
6. activateSubscription() called
   ↓
7. Subscription created with status: 'completed'
   ↓
8. User redirected to dashboard with ALL courses! ✅
```

### Backup Flow (if webhook fails)

```
1-4. Same as above
   ↓
5. checkout.session.completed webhook FAILS (network issue)
   ↓
6. But payment_intent.succeeded webhook fires
   ↓
7. Subscription created with status: 'pending' ⚠️
   ↓
8. Admin dashboard shows alert
   ↓
9. Admin clicks "Activate" button
   ↓
10. Subscription updated to status: 'completed'
   ↓
11. User gets access! ✅
```

## Code Implementation

### 1. Subscribe Button

```tsx
import SubscribeButton from '@/components/SubscribeButton';

// In your pricing page or landing page
<SubscribeButton />
```

The button:
- Calls `createCheckoutSession()` server action
- Redirects to Stripe checkout
- Shows loading state
- Handles errors

### 2. Webhook Handler

Already created at: `src/app/api/webhooks/stripe/route.ts`

When payment succeeds:
```typescript
checkout.session.completed → activateSubscription() → status = 'completed'
```

### 3. Check Access

```typescript
import { checkSubscription } from '@/actions/course';

const { hasSubscription } = await checkSubscription(user.id);

if (hasSubscription) {
  // status === 'completed'
  // User has lifetime access
}
```

## Database Schema

```typescript
{
  clerkId: "user_2abc...",              // ← Unique per user
  status: "completed",                  // ← Access control (completed/pending/failed)
  amount: 99,
  currency: "USD",
  stripePaymentIntentId: "pi_3xyz...", // ← Unique per payment (prevents duplicates)
  stripeCustomerId: "cus_abc...",      // ← Optional Stripe customer ID
  purchaseDate: ISODate("2024-11-05"),
  activatedAt: ISODate("2024-11-05")
}
```

## Testing

### Test Mode (Local Development)

1. Use Stripe test mode keys
2. Use test card: `4242 4242 4242 4242`
3. Any future date, any CVC

### Manually Create Test Subscription

```javascript
// In MongoDB
db.subscriptions.insertOne({
  userId: "YOUR_CLERK_ID",
  clerkId: "YOUR_CLERK_ID",
  status: "completed",
  amount: 99,
  currency: "USD",
  stripePaymentIntentId: "pi_test_" + Date.now(),
  purchaseDate: new Date(),
  activatedAt: new Date()
})
```

Then refresh dashboard - all courses appear!

## Security Features

✅ **Stripe-verified payments** - No fake payments  
✅ **Webhook signature validation** - Can't spoof webhooks  
✅ **Payment intent uniqueness** - No duplicate processing  
✅ **One subscription per user** - clerkId is unique  
✅ **Server-side only** - No client manipulation  

## Admin Features

### Pending Subscriptions Dashboard

Admins see an **alert banner** on dashboard when pending subscriptions exist:

```
⚠️ 2 Pending Subscriptions
Payment succeeded but requires manual activation

[Table showing pending subscriptions with Activate button]
```

Each pending subscription shows:
- User ID
- Amount paid
- Stripe Payment ID
- Purchase date
- One-click "Activate" button

### Admin Functions

```typescript
// Get pending subscriptions
import { getPendingSubscriptions } from '@/actions/course';
const { subscriptions } = await getPendingSubscriptions();

// Manually activate
import { manuallyActivateSubscription } from '@/actions/course';
await manuallyActivateSubscription(subscriptionId);
```

### MongoDB Queries

**Get total revenue:**
```javascript
db.subscriptions.aggregate([
  { $match: { status: 'completed' } },
  { $group: { _id: null, total: { $sum: '$amount' } } }
])
```

**Get pending subscriptions:**
```javascript
db.subscriptions.find({ status: 'pending' })
  .sort({ purchaseDate: -1 })
```

**Manual activation via MongoDB:**
```javascript
db.subscriptions.updateOne(
  { _id: ObjectId("...") },
  { 
    $set: { 
      status: 'completed',
      activatedAt: new Date()
    } 
  }
)
```

## Environment Variables Needed

```env
# Stripe Keys
STRIPE_SECRET_KEY=sk_test_... (or sk_live_... for production)
STRIPE_WEBHOOK_SECRET=whsec_...

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000 (or your production URL)

# MongoDB
MONGODB_URI=mongodb+srv://...
```

## Summary

| What | Value |
|------|-------|
| **Price** | $99 one-time |
| **Access** | ALL courses, lifetime |
| **Payment** | Stripe only |
| **Status** | `completed` = has access |
| **Protection** | Unique payment IDs + unique clerkId |
| **Type** | One-time payment (not recurring) |

Simple, secure, and ready to use! 🚀

