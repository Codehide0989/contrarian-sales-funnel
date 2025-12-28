'use server';

import { currentUser } from '@clerk/nextjs/server';
import { checkSubscription } from './course';

const PAYMENT_API_URL = 'https://shopc2cpay.vercel.app/api/payment';
const PAYMENT_BASE_URL = 'https://shopc2cpay.vercel.app';

/**
 * Create payment session for $99 subscription using ShopC2C Pay
 */
export async function createCheckoutSession() {
  try {
    const user = await currentUser();

    if (!user) {
      return { 
        success: false, 
        error: 'You must be signed in to subscribe' 
      };
    }

    // Check if user already completed payment (better UX)
    const { isSubscribed } = await checkSubscription(user.id);
    if (isSubscribed) {
      return { 
        success: false, 
        error: 'You already have access to all courses' 
      };
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const merchantUPI = process.env.MERCHANT_UPI_ID || 'merchant@upi';
    const merchantName = process.env.MERCHANT_NAME || 'Course Platform';
    const amount = '99'; // Locked amount - always $99
    const transactionNote = `Course Subscription - ${user.emailAddresses[0]?.emailAddress || user.id}`;
    // Amount is locked, no need to pass it in redirect URL
    const redirectUrl = `${appUrl}/payment-success?clerkId=${user.id}`;

    // Build payment URL with parameters
    // Amount is locked at $99 and cannot be modified
    const paymentUrl = new URL(PAYMENT_BASE_URL);
    paymentUrl.searchParams.set('pa', merchantUPI);
    paymentUrl.searchParams.set('pn', merchantName);
    paymentUrl.searchParams.set('am', amount); // Locked amount: $99
    paymentUrl.searchParams.set('tn', transactionNote);
    paymentUrl.searchParams.set('redirect_url', redirectUrl);

    return {
      success: true,
      url: paymentUrl.toString(),
      paymentUrl: paymentUrl.toString(), // For consistency
    };
  } catch (error) {
    console.error('Error creating payment session:', error);
    return { 
      success: false, 
      error: 'Failed to create payment session. Please try again.' 
    };
  }
}

/**
 * Get subscription status for current user
 */
export async function getMySubscription() {
  try {
    const user = await currentUser();

    if (!user) {
      return { 
        success: false, 
        isSubscribed: false,
        error: 'Not authenticated' 
      };
    }

    const result = await checkSubscription(user.id);
    
    return {
      success: true,
      isSubscribed: result.isSubscribed,
      subscription: result.subscription,
    };
  } catch (error) {
    console.error('Error fetching subscription:', error);
    return { 
      success: false, 
      isSubscribed: false,
      error: 'Failed to fetch subscription' 
    };
  }
}

/**
 * Process payment via backend API (called from API route)
 * This creates a pending subscription record
 * Amount is locked to $99
 */
export async function processPaymentBackend(
  clerkId: string,
  amount: string,
  transactionId: string,
  upiId?: string
) {
  try {
    const connectDB = (await import('@/lib/mongodb')).default;
    const Subscription = (await import('@/models/Subscription')).default;
    
    await connectDB();
    
    // Lock amount to $99 - always use this value regardless of input
    const lockedAmount = 99;
    
    // Check if subscription already exists by transaction ID (idempotency)
    let subscription = await Subscription.findOne({ transactionId });
    
    if (subscription) {
      return {
        success: true,
        status: subscription.status,
        subscription: JSON.parse(JSON.stringify(subscription)),
        message: subscription.status === 'completed' 
          ? 'Subscription already activated'
          : 'Subscription pending activation'
      };
    }
    
    // Check if user already has a subscription
    subscription = await Subscription.findOne({ clerkId });
    
    if (subscription) {
      // Update existing subscription with new payment
      subscription.transactionId = transactionId;
      subscription.status = 'pending';
      subscription.amount = lockedAmount; // Always $99
      subscription.currency = 'USD';
      subscription.upiId = upiId;
      subscription.purchaseDate = new Date();
      await subscription.save();
      
      return {
        success: true,
        status: 'pending',
        subscription: JSON.parse(JSON.stringify(subscription)),
        message: 'Payment recorded. Waiting for activation...'
      };
    }
    
    // Create new subscription with 'pending' status
    subscription = await Subscription.create({
      userId: clerkId,
      clerkId,
      status: 'pending',
      amount: lockedAmount, // Always $99
      currency: 'USD',
      transactionId,
      upiId,
      purchaseDate: new Date(),
    });
    
    return {
      success: true,
      status: 'pending',
      subscription: JSON.parse(JSON.stringify(subscription)),
      message: 'Payment recorded. Waiting for activation...'
    };
  } catch (error) {
    console.error('Error processing payment:', error);
    return {
      success: false,
      status: 'error',
      error: 'Failed to process payment'
    };
  }
}

/**
 * Verify payment from payment success page
 * This is called when user returns from payment gateway
 */
export async function verifyPayment(transactionId: string, clerkId: string) {
  try {
    const connectDB = (await import('@/lib/mongodb')).default;
    const Subscription = (await import('@/models/Subscription')).default;
    
    await connectDB();
    
    // Find subscription by transaction ID and clerk ID
    const subscription = await Subscription.findOne({ 
      transactionId,
      clerkId 
    });
    
    if (!subscription) {
      return {
        success: false,
        status: 'error',
        error: 'Payment record not found'
      };
    }
    
    return {
      success: true,
      status: subscription.status,
      subscription: JSON.parse(JSON.stringify(subscription)),
      message: subscription.status === 'completed'
        ? 'Payment verified and activated'
        : 'Payment pending activation'
    };
  } catch (error) {
    console.error('Error verifying payment:', error);
    return {
      success: false,
      status: 'error',
      error: 'Failed to verify payment'
    };
  }
}