import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

export async function GET() {
  try {
    console.log('🧪 Testing database connection...');
    
    // Test MongoDB connection
    await connectDB();
    console.log('✅ MongoDB connected successfully');
    
    // Try to create a test user
    const testUser = await User.create({
      clerkId: 'test_' + Date.now(),
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
    });
    
    console.log('✅ Test user created:', testUser);
    
    // Get all users
    const users = await User.find({});
    console.log('📊 Total users in database:', users.length);
    
    // Delete the test user
    await User.deleteOne({ _id: testUser._id });
    console.log('🗑️ Test user deleted');
    
    return NextResponse.json({
      success: true,
      message: 'Database connection successful',
      totalUsers: users.length,
      testUserCreated: true,
    });
  } catch (error) {
    console.error('❌ Database test failed:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

