# 🔗 Stripe Webhook Setup Guide

## Quick Overview

You need to create a webhook endpoint in Stripe so that when a customer pays $99, Stripe can notify your app to activate their subscription.

---

## Step-by-Step Setup

### Step 1: Get Your Stripe Keys

1. Go to **https://dashboard.stripe.com**
2. Sign in or create account
3. Click **Developers** in the left sidebar
4. Click **API keys**
5. Copy your keys:
   - **Publishable key**: `pk_test_...` (not needed for webhooks)
   - **Secret key**: `sk_test_...` (click "Reveal test key")

Add to `.env.local`:
```env
STRIPE_SECRET_KEY=sk_test_your_key_here
```

---

### Step 2: Deploy Your Webhook Endpoint (or Use Localhost)

Your webhook is already created at:
```
src/app/api/webhooks/stripe/route.ts
```

#### Option A: Production (Deploy First)

Deploy to Vercel/production first, then:
- Webhook URL: `https://yourdomain.com/api/webhooks/stripe`

#### Option B: Local Testing (Recommended for Development)

Use **Stripe CLI** to forward webhooks to localhost:

**Install Stripe CLI:**

**macOS:**
```bash
brew install stripe/stripe-cli/stripe
```

**Windows:**
```bash
scoop install stripe
```

**Linux:**
```bash
# Download from https://github.com/stripe/stripe-cli/releases
```

**Login to Stripe:**
```bash
stripe login
```

**Forward webhooks to localhost:**
```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

This will output a webhook secret like:
```
> Ready! Your webhook signing secret is whsec_xxxxxxxxxxxxx
```

Copy this and add to `.env.local`:
```env
STRIPE_WEBHOOK_SECRET=whsec_your_secret_here
```

**Keep this terminal running** while testing!

---

### Step 3: Create Webhook in Stripe Dashboard (Production)

1. Go to **https://dashboard.stripe.com/webhooks**
2. Click **Add endpoint**
3. Enter your **Endpoint URL**:
   ```
   https://yourdomain.com/api/webhooks/stripe
   ```
4. Click **Select events**
5. Select these events:
   - ✅ `checkout.session.completed`
   - ✅ `payment_intent.succeeded` (safety net)
   - ✅ `payment_intent.payment_failed` (optional, for logging)
6. Click **Add events**
7. Click **Add endpoint**
8. Click on the newly created endpoint
9. Click **Reveal** under "Signing secret"
10. Copy the secret (starts with `whsec_`)

Add to `.env.local`:
```env
STRIPE_WEBHOOK_SECRET=whsec_your_production_secret_here
```

---

### Step 4: Test the Webhook

#### Using Stripe CLI (Local):

1. Make sure Stripe CLI is forwarding:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

2. Start your dev server:
   ```bash
   npm run dev
   ```

3. Trigger a test payment:
   ```bash
   stripe trigger checkout.session.completed
   ```

4. Check your terminal - you should see:
   ```
   ✅ Payment successful: cs_test_...
   🎉 Subscription activated for user: ...
   ```

#### Using Test Cards:

Use Stripe test cards on your checkout page:

**Successful Payment:**
- Card: `4242 4242 4242 4242`
- Expiry: Any future date
- CVC: Any 3 digits
- ZIP: Any 5 digits

**Failed Payment:**
- Card: `4000 0000 0000 0002`
- This will trigger payment failure

---

## Environment Variables Needed

Create/update `.env.local`:

```env
# Stripe Keys
STRIPE_SECRET_KEY=sk_test_51abc...  # Or sk_live_... for production
STRIPE_WEBHOOK_SECRET=whsec_...     # Different for local vs production

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000  # Or your production URL

# MongoDB
MONGODB_URI=mongodb+srv://...

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

---

## Webhook Events Explained

### `checkout.session.completed` (Primary)

**When it fires:**
- User completes payment
- Card is charged successfully
- Checkout page closes

**What it does:**
- Calls `activateSubscription()`
- Sets `status: 'completed'`
- User gets instant access

**Payload includes:**
- `payment_intent` ID
- Customer ID
- Metadata (clerkId)
- Amount paid

---

### `payment_intent.succeeded` (Safety Net)

**When it fires:**
- Payment is successfully processed
- Fires even if checkout session fails

**What it does:**
- Checks if subscription already exists
- If NOT → Creates `status: 'pending'`
- Admin sees alert to manually activate

**Why this matters:**
- Network issues might prevent checkout webhook
- But payment still went through
- This ensures no payment is lost!

---

## Testing Checklist

- [ ] Stripe CLI installed and logged in
- [ ] `stripe listen` running in terminal
- [ ] Dev server running (`npm run dev`)
- [ ] Environment variables set in `.env.local`
- [ ] MongoDB connected
- [ ] Test user created in Clerk

### Test the Full Flow:

1. **Go to homepage**: `http://localhost:3000`
2. **Click subscribe button**
3. **Use test card**: `4242 4242 4242 4242`
4. **Complete checkout**
5. **Check terminal** for webhook logs:
   ```
   ✅ Payment successful: cs_test_...
   🎉 Subscription activated for user: user_...
   ```
6. **Redirected to** `/payment-success`
7. **Check database**:
   ```javascript
   db.subscriptions.find({ status: 'completed' })
   ```
8. **Go to dashboard** - should see all courses!

---

## Troubleshooting

### "Webhook signature verification failed"

**Problem:** Webhook secret doesn't match

**Solution:**
- Check `STRIPE_WEBHOOK_SECRET` in `.env.local`
- For local: Use secret from `stripe listen` command
- For production: Use secret from Stripe dashboard
- Restart your dev server after changing `.env.local`

---

### "No clerkId in session metadata"

**Problem:** User ID not passed to Stripe

**Solution:**
- Check `createCheckoutSession()` includes:
  ```typescript
  metadata: {
    clerkId: user.id
  }
  ```

---

### "Subscription not activating"

**Problem:** Webhook not reaching your server

**Solutions:**
- **Local:** Make sure `stripe listen` is running
- **Production:** 
  - Check webhook URL is correct
  - Check webhook is enabled in Stripe dashboard
  - Check server logs for errors
  - Verify webhook secret is correct

---

### "Payment succeeded but no courses"

**Problem:** Webhook might have created pending subscription

**Solutions:**
1. Check database: `db.subscriptions.find({ status: 'pending' })`
2. If exists → Admin manually activates
3. Or manually update:
   ```javascript
   db.subscriptions.updateOne(
     { clerkId: "user_..." },
     { $set: { status: 'completed', activatedAt: new Date() } }
   )
   ```

---

## Production Deployment

### Before Going Live:

1. **Switch to Live Keys:**
   ```env
   STRIPE_SECRET_KEY=sk_live_...  # Not sk_test_
   ```

2. **Update webhook URL** in Stripe dashboard:
   ```
   https://yourdomain.com/api/webhooks/stripe
   ```

3. **Get LIVE webhook secret** (different from test):
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_live_secret_here
   ```

4. **Update success URL:**
   ```env
   NEXT_PUBLIC_APP_URL=https://yourdomain.com
   ```

5. **Test with real card** (or use test mode first!)

---

## Monitoring Webhooks

### In Stripe Dashboard:

1. Go to **Developers** → **Webhooks**
2. Click your webhook endpoint
3. View **Event logs** tab
4. See all webhook deliveries:
   - ✅ Successful (200 OK)
   - ❌ Failed (4xx/5xx errors)
   - 🔄 Retrying

### In Your App Logs:

Check console/server logs for:
```
✅ Payment successful: cs_test_...
🎉 Subscription activated for user: user_...
⚠️  Created PENDING subscription for admin review: user_...
❌ Payment failed: pi_...
```

---

## Quick Commands Reference

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks to local
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Trigger test events
stripe trigger checkout.session.completed
stripe trigger payment_intent.succeeded
stripe trigger payment_intent.payment_failed

# View webhook events
stripe events list --limit 10
```

---

## Video Webhook URL

Your webhook endpoint: `/api/webhooks/stripe`

**Local:** `http://localhost:3000/api/webhooks/stripe`  
**Production:** `https://yourdomain.com/api/webhooks/stripe`

---

## Need Help?

- **Stripe Docs:** https://stripe.com/docs/webhooks
- **Stripe CLI Docs:** https://stripe.com/docs/stripe-cli
- **Test Cards:** https://stripe.com/docs/testing
- **Webhook Testing:** https://stripe.com/docs/webhooks/test

---

## Summary

✅ Install Stripe CLI  
✅ Run `stripe listen` for local testing  
✅ Add webhook secret to `.env.local`  
✅ Deploy and add production webhook in Stripe dashboard  
✅ Test with `4242 4242 4242 4242`  
✅ Monitor webhook logs  

Your webhook is ready! 🚀

