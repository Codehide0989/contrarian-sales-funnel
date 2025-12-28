import { NextResponse } from 'next/server';
import { processPaymentBackend } from '@/actions/subscription';

const PAYMENT_API_KEY = process.env.SHOPC2C_API_KEY;

/**
 * POST /api/payment
 * Backend API endpoint to process payment via ShopC2C Pay
 * This is called from the payment gateway or can be used for direct payment processing
 */
export async function POST(req: Request) {
  try {
    // Get API key from headers
    const apiKey = req.headers.get('x-api-key');
    
    if (!apiKey || apiKey !== PAYMENT_API_KEY) {
      return NextResponse.json(
        { error: 'Unauthorized - Invalid API key' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { clerkId, amount, transactionId, upiId } = body;

    // Validate required fields
    if (!clerkId || !amount || !transactionId) {
      return NextResponse.json(
        { error: 'Missing required fields: clerkId, amount, transactionId' },
        { status: 400 }
      );
    }

    // Lock amount to $99 - validate it matches exactly
    const expectedAmount = '99';
    const amountNum = parseFloat(amount);
    if (amount !== expectedAmount && amountNum !== 99) {
      return NextResponse.json(
        { error: 'Invalid amount. Subscription amount is fixed at $99.' },
        { status: 400 }
      );
    }

    // Use locked amount (always $99)
    const lockedAmount = '99';

    // Process payment and create subscription record with locked amount
    const result = await processPaymentBackend(clerkId, lockedAmount, transactionId, upiId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to process payment' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      status: result.status,
      subscription: result.subscription,
      message: result.message,
    });
  } catch (error) {
    console.error('Error processing payment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

