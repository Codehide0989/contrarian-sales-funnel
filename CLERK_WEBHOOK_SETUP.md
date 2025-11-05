# Clerk Webhook Setup Guide

This guide explains how to set up Clerk webhooks to automatically sync users to MongoDB when they sign up or sign in.

## Why Webhooks?

Clerk webhooks automatically notify your app when users are created or updated. This ensures user data is always synced to MongoDB without requiring manual sync calls.

## Setup Steps

### 1. Add Webhook Secret to Environment Variables

Add this to your `.env.local` file:

```bash
CLERK_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

### 2. Configure Webhook in Clerk Dashboard

1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Select your application
3. Navigate to **Webhooks** in the sidebar
4. Click **Add Endpoint**

### 3. Set Webhook URL

**For Development (using ngrok or similar):**
```
https://your-ngrok-url.ngrok.io/api/webhooks/clerk
```

**For Production:**
```
https://yourdomain.com/api/webhooks/clerk
```

### 4. Select Events

Check these events:
- ✅ `user.created` - When a new user signs up
- ✅ `user.updated` - When user profile is updated

### 5. Get Webhook Secret

1. After creating the endpoint, click on it
2. Click **Signing Secret** tab
3. Copy the webhook secret (starts with `whsec_`)
4. Add it to your `.env.local` as shown in Step 1

### 6. Test the Webhook

1. In Clerk Dashboard, go to your webhook endpoint
2. Click **Testing** tab
3. Send a test event
4. Check your app logs to verify it was received

## How It Works

When a user signs up or signs in:

1. **Clerk** fires a webhook event (`user.created` or `user.updated`)
2. **Your API** receives the event at `/api/webhooks/clerk`
3. **Webhook Handler** verifies the signature for security
4. **MongoDB** user is created or updated automatically
5. **User** continues to their destination seamlessly

## Webhook Handler Location

```
src/app/api/webhooks/clerk/route.ts
```

## Troubleshooting

### Webhook Not Receiving Events
- Check that your URL is accessible from the internet
- Verify the webhook secret matches your `.env.local`
- Check Clerk Dashboard → Webhooks → Your Endpoint → Attempts for errors

### MongoDB Not Updating
- Check your MongoDB connection string
- Verify the User model schema matches the data structure
- Check server logs for errors

### Local Development
Use a tool like [ngrok](https://ngrok.com) to expose your local server:

```bash
npm run dev
# In another terminal
ngrok http 3000
```

Then use the ngrok URL in Clerk webhook settings.

## Security

- ✅ Webhook signature verification using Svix
- ✅ Secret key validation
- ✅ Secure MongoDB connection
- ✅ Headers validation

## Files Created

- `/src/app/api/webhooks/clerk/route.ts` - Webhook handler
- `/src/lib/mongodb.ts` - MongoDB connection
- `/src/models/User.ts` - User schema
- `/src/actions/user.ts` - User sync action (for manual sync if needed)

---

**Note:** The webhook approach is the recommended way by Clerk for syncing users. It's more reliable than client-side sync and works even if users close the browser after signing up.

