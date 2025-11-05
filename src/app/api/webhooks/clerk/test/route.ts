import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

// Test endpoint to manually create a user (bypassing webhook)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    console.log('📥 Received test data:', body);
    
    await connectDB();
    console.log('✅ MongoDB connected');
    
    const user = await User.create({
      clerkId: body.id || 'test_manual_' + Date.now(),
      email: body.email || 'manual@test.com',
      firstName: body.firstName || 'Manual',
      lastName: body.lastName || 'Test',
    });
    
    console.log('✅ User created:', user);
    
    // Check all users
    const allUsers = await User.find({});
    console.log('📊 Total users:', allUsers.length);
    
    return NextResponse.json({
      success: true,
      user: {
        id: user._id,
        clerkId: user.clerkId,
        email: user.email,
      },
      totalUsers: allUsers.length,
    });
  } catch (error) {
    console.error('❌ Error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

// GET to check webhook configuration
export async function GET() {
  const hasWebhookSecret = !!process.env.CLERK_WEBHOOK_SECRET;
  const hasMongoUri = !!process.env.MONGODB_URI;
  
  return NextResponse.json({
    webhookConfigured: hasWebhookSecret,
    mongoConfigured: hasMongoUri,
    webhookSecretPreview: hasWebhookSecret 
      ? process.env.CLERK_WEBHOOK_SECRET?.substring(0, 10) + '...' 
      : 'NOT SET',
    message: !hasWebhookSecret 
      ? 'CLERK_WEBHOOK_SECRET is not set in .env.local' 
      : 'Configuration looks good',
  });
}

