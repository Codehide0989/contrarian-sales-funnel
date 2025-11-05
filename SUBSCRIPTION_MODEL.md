# 🎓 Subscription Model - $99 One-Time Payment = All Course Access

## Overview

Your platform uses a **simple subscription model**:
- **$99 one-time payment** = Lifetime access to ALL courses
- No separate course purchases
- No recurring billing
- Instant access upon payment

## Security Design

### ✅ What We Did Right

**Access is determined ONLY by `subscription.status === 'active'`**

```typescript
{
  clerkId: "user_123",
  status: "active",  // ← This is the ONLY source of truth
  amount: 99,
  purchaseDate: Date,
  activatedAt: Date
}
```

### ❌ What We Avoided (Security Risk)

We **removed** the `hasAccess` field because:
1. **Students could modify it** (client-side manipulation risk)
2. **Redundant** - status already tells us everything
3. **Single source of truth** principle

## How It Works

### 1. User Pays $99

Payment happens through Stripe/PayPal → Webhook fires

### 2. Webhook Activates Subscription

Call `activateSubscription()` from your webhook:

```typescript
import { activateSubscription } from '@/actions/course';

// In your Stripe webhook handler
await activateSubscription(
  clerkId,         // User's Clerk ID
  paymentId,       // Stripe payment ID
  99,              // Amount paid
  'stripe'         // Payment provider
);
```

### 3. User Gets ALL Courses

```typescript
// getUserCourses() now checks subscription
const result = await getUserCourses(clerkId);

if (result.subscription) {
  // User has active subscription
  // Returns ALL published courses automatically
  // Auto-creates progress tracking for each course
} else {
  // No subscription
  // Returns empty array or manually enrolled courses
}
```

## Database Schema

### Subscription Model

```typescript
{
  userId: string              // MongoDB user ID
  clerkId: string            // Clerk ID (unique)
  status: 'active' | 'cancelled' | 'pending'
  amount: number             // 99
  currency: string           // 'USD'
  paymentProvider: 'stripe' | 'paypal' | 'manual'
  paymentId: string          // From payment provider
  purchaseDate: Date         // When they paid
  activatedAt: Date          // When access was granted
}
```

**Key Points:**
- ✅ `clerkId` is **unique** - one subscription per user
- ✅ `paymentId` is **unique** - prevents duplicate payments
- ✅ No expiry date - one-time payment = lifetime
- ✅ Status is the ONLY access control

## API Functions

### For Frontend

#### 1. Check if user has subscription

```typescript
import { checkSubscription } from '@/actions/course';

const { hasSubscription, subscription } = await checkSubscription(user.id);

if (hasSubscription) {
  // Show "Member" badge
  // Hide payment button
} else {
  // Show "Subscribe for $99"
  // Show payment button
}
```

#### 2. Get user's courses

```typescript
import { getUserCourses } from '@/actions/course';

const { courses, subscription } = await getUserCourses(user.id);

if (subscription) {
  // User has subscription - these are ALL courses
  console.log(`You have access to ${courses.length} courses!`);
} else {
  // No subscription - show payment prompt
}
```

### For Backend (Webhooks)

#### Activate subscription after payment

```typescript
import { activateSubscription } from '@/actions/course';

// Stripe webhook example
export async function POST(req: Request) {
  const event = await stripe.webhooks.constructEvent(...)
  
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    
    await activateSubscription(
      session.metadata.clerkId,
      session.payment_intent,
      session.amount_total / 100, // Convert cents to dollars
      'stripe'
    );
  }
  
  return Response.json({ received: true });
}
```

## User Flow

### New User Journey

```
1. User signs up (Clerk) → Student role
2. Lands on dashboard → Sees empty courses + "Subscribe" prompt
3. Clicks "Subscribe for $99" → Payment page
4. Completes payment → Stripe webhook fires
5. activateSubscription() called → status = 'active'
6. Redirect to dashboard → ALL courses appear!
7. Progress tracking auto-created for each course
8. User starts learning → progress saves automatically
```

### Subscribed User Journey

```
1. User logs in
2. getUserCourses() checks subscription
3. Finds status = 'active'
4. Returns ALL published courses
5. Shows progress for each course
6. User continues from where they left off
```

## Dashboard Integration

Your dashboard already handles this correctly:

```typescript
// src/app/(dashboard)/dashboard/page.tsx

const coursesResult = await getUserCourses(user.id);
const courses = coursesResult.courses || [];

// If subscription = true: shows all courses
// If subscription = false: shows empty state with subscribe button
```

### Stats Calculation

```typescript
const activeCourses = courses.length;  // All courses if subscribed
const completedLessons = /* calculated from progress */
const totalLearningTime = /* sum of all course durations */
```

## Admin Features

### View Subscription Stats

```typescript
// Get total subscriptions
const totalSubs = await Subscription.countDocuments({ status: 'active' });

// Get revenue
const revenue = await Subscription.aggregate([
  { $match: { status: 'active' } },
  { $group: { _id: null, total: { $sum: '$amount' } } }
]);

// Get recent subscriptions
const recent = await Subscription.find()
  .sort({ purchaseDate: -1 })
  .limit(10)
  .populate('clerkId');  // Get user info
```

## Testing

### Create Test Subscription

```typescript
import Subscription from '@/models/Subscription';

// Manually create for testing
const sub = await Subscription.create({
  userId: 'user_test123',
  clerkId: 'user_test123',
  status: 'active',
  amount: 99,
  currency: 'USD',
  paymentProvider: 'manual',
  paymentId: 'test_' + Date.now(),
  purchaseDate: new Date(),
  activatedAt: new Date()
});
```

### Test Access

```bash
# In MongoDB
db.subscriptions.insertOne({
  userId: "YOUR_CLERK_ID",
  clerkId: "YOUR_CLERK_ID",
  status: "active",
  amount: 99,
  currency: "USD",
  paymentProvider: "manual",
  paymentId: "test_123",
  purchaseDate: new Date(),
  activatedAt: new Date()
})
```

Then refresh your dashboard - you should see all courses!

## Payment Integration

### Stripe Example

```typescript
// Create checkout session
const session = await stripe.checkout.sessions.create({
  payment_method_types: ['card'],
  line_items: [{
    price_data: {
      currency: 'usd',
      product_data: {
        name: 'All-Access Course Subscription',
        description: 'Lifetime access to all courses',
      },
      unit_amount: 9900, // $99.00 in cents
    },
    quantity: 1,
  }],
  mode: 'payment', // One-time payment
  success_url: `${YOUR_DOMAIN}/dashboard?success=true`,
  cancel_url: `${YOUR_DOMAIN}/pricing?cancelled=true`,
  metadata: {
    clerkId: user.id, // Pass user ID for webhook
  },
});
```

### Webhook Handler

```typescript
// app/api/webhooks/stripe/route.ts
import { activateSubscription } from '@/actions/course';

export async function POST(req: Request) {
  const sig = req.headers.get('stripe-signature');
  const body = await req.text();
  
  let event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return Response.json({ error: 'Webhook Error' }, { status: 400 });
  }
  
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    
    // Activate subscription
    await activateSubscription(
      session.metadata.clerkId,
      session.payment_intent as string,
      session.amount_total / 100,
      'stripe'
    );
  }
  
  return Response.json({ received: true });
}
```

## Important Notes

### Security
- ✅ Access controlled by database `status` field only
- ✅ No client-side access checks
- ✅ All course data fetched server-side
- ✅ Payment verified through webhooks

### Scalability
- ✅ Simple model = fast queries
- ✅ Indexed for performance
- ✅ No complex subscription tiers to manage

### User Experience
- ✅ Instant access after payment
- ✅ All courses available immediately
- ✅ Progress tracking automatic
- ✅ One-time payment = no renewal worries

## Summary

| Feature | Implementation |
|---------|----------------|
| **Payment** | $99 one-time |
| **Access** | ALL published courses |
| **Duration** | Lifetime (no expiry) |
| **Source of Truth** | `subscription.status === 'active'` |
| **Security** | Server-side only, no client manipulation |
| **User Flow** | Pay → Webhook → Activate → Access All |

Your subscription model is now **secure, simple, and scalable**! 🚀

