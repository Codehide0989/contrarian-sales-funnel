'use server';

import { currentUser } from '@clerk/nextjs/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import mongoose from 'mongoose';

export async function syncUserToDatabase() {
  try {
    // Get the current user from Clerk
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return { success: false, message: 'User not authenticated' };
    }

    // Connect to MongoDB
    await connectDB();

    // Check if user already exists
    let user = await User.findOne({ clerkId: clerkUser.id });

    if (user) {
      // Update existing user
      user.email = clerkUser.emailAddresses[0]?.emailAddress || user.email;
      user.firstName = clerkUser.firstName || user.firstName;
      user.lastName = clerkUser.lastName || user.lastName;
      user.imageUrl = clerkUser.imageUrl || user.imageUrl;
      await user.save();

      return {
        success: true,
        message: 'User updated successfully',
        user: {
          id: (user._id as mongoose.Types.ObjectId).toString(),
          clerkId: user.clerkId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      };
    } else {
      // Create new user
      user = await User.create({
        clerkId: clerkUser.id,
        email: clerkUser.emailAddresses[0]?.emailAddress,
        firstName: clerkUser.firstName,
        lastName: clerkUser.lastName,
        imageUrl: clerkUser.imageUrl,
      });

      return {
        success: true,
        message: 'User created successfully',
        user: {
          id: (user._id as mongoose.Types.ObjectId).toString(),
          clerkId: user.clerkId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      };
    }
  } catch (error) {
    console.error('Error syncing user to database:', error);
    return {
      success: false,
      message: 'Failed to sync user to database',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

