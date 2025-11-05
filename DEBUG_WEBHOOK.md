# Webhook Debugging Checklist

The webhook isn't creating users in MongoDB. Let's debug step by step:

## Step 1: Check Environment Variables

Make sure your `.env.local` file has these variables:

```bash
# MongoDB Connection
MONGODB_URI=mongodb+srv://your-connection-string

# Clerk Webhook Secret (from Clerk Dashboard)
CLERK_WEBHOOK_SECRET=whsec_your_secret_here
```

**How to get the webhook secret:**
1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Select your application
3. Navigate to **Webhooks** → Select your endpoint
4. Copy the **Signing Secret** (starts with `whsec_`)

## Step 2: Test Database Connection

Visit this URL in your browser:
```
http://localhost:3000/api/test-db
```

**Expected response:**
```json
{
  "success": true,
  "message": "Database connection successful",
  "totalUsers": 0,
  "testUserCreated": true
}
```

**If this fails:**
- ❌ Check your `MONGODB_URI` in `.env.local`
- ❌ Verify MongoDB Atlas allows your IP address
- ❌ Check MongoDB credentials

## Step 3: Check if Webhook is Configured

1. Go to [Clerk Dashboard](https://dashboard.clerk.com) → **Webhooks**
2. Make sure you have an endpoint configured
3. Check the endpoint URL is correct

**For development (using ngrok):**
```
https://your-ngrok-url.ngrok.io/api/webhooks/clerk
```

**For production:**
```
https://yourdomain.com/api/webhooks/clerk
```

## Step 4: Configure Webhook Events

Make sure these events are checked:
- ✅ `user.created`
- ✅ `user.updated`

## Step 5: Check Webhook Logs

**In Clerk Dashboard:**
1. Go to **Webhooks** → Your endpoint
2. Click **Message Attempts** tab
3. Look for recent attempts and their status

**Common issues:**
- ❌ 404 - Endpoint URL is wrong
- ❌ 400 - Signature verification failed (wrong secret)
- ❌ 500 - Server error (check your logs)

## Step 6: Check Server Logs

When a user signs up, you should see these logs in your terminal:

```
🔔 Webhook received at /api/webhooks/clerk
📝 Headers: { svix_id: '...', svix_timestamp: '...', has_signature: true }
📦 Payload type: user.created
🔐 Webhook secret found
✅ Webhook signature verified
🎯 Event type: user.created
👤 User data: { id: 'user_...', email: '...', first_name: '...', last_name: '...' }
🔌 Connecting to MongoDB...
✅ MongoDB connected
✅ User user.created: user_...
💾 Saved user: { _id: '...', clerkId: '...', email: '...', ... }
```

**If you don't see these logs:**
- The webhook is not reaching your server
- Check the endpoint URL in Clerk Dashboard

## Step 7: Test with Clerk Dashboard

1. Go to **Webhooks** → Your endpoint → **Testing** tab
2. Select event: `user.created`
3. Click **Send Example**
4. Check your server logs for the output above

## Step 8: Local Development Setup

**Problem:** Clerk can't reach `localhost` from the internet.

**Solution:** Use ngrok to expose your local server:

```bash
# Terminal 1: Start your app
npm run dev

# Terminal 2: Start ngrok
npx ngrok http 3000
```

Copy the ngrok URL (e.g., `https://abc123.ngrok.io`) and update your Clerk webhook endpoint to:
```
https://abc123.ngrok.io/api/webhooks/clerk
```

## Quick Test Commands

```bash
# Test MongoDB connection
curl http://localhost:3000/api/test-db

# Check if webhook endpoint is accessible
curl http://localhost:3000/api/webhooks/clerk

# Should return: "Error occurred -- no svix headers" (that's normal without valid webhook data)
```

## Common Issues and Solutions

### Issue: "CLERK_WEBHOOK_SECRET is not set"
**Solution:** Add `CLERK_WEBHOOK_SECRET=whsec_xxx` to `.env.local` and restart the server

### Issue: "Error verifying webhook"
**Solution:** The webhook secret is incorrect. Get a new one from Clerk Dashboard

### Issue: "Error connecting to MongoDB"
**Solution:** 
- Check `MONGODB_URI` is correct
- Whitelist your IP in MongoDB Atlas
- Check MongoDB user permissions

### Issue: Webhook shows 404 in Clerk Dashboard
**Solution:**
- Verify the endpoint URL is correct
- Make sure the file exists at `src/app/api/webhooks/clerk/route.ts`
- Restart your dev server

### Issue: No logs appearing
**Solution:**
- The webhook isn't reaching your server
- Check endpoint URL in Clerk Dashboard
- For local dev, use ngrok

---

## Need Help?

1. Run the database test: `http://localhost:3000/api/test-db`
2. Check Clerk webhook attempts
3. Share the server logs
4. Share the error from Clerk Dashboard

