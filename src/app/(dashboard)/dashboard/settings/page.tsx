import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUserWithRole } from '@/lib/auth';
import { syncUserToDatabase } from '@/actions/user';

export default async function UserSettingsPage() {
    await syncUserToDatabase();
    const user = await getCurrentUserWithRole();

    if (!user) {
        redirect('/sign-in');
    }

    return (
        <div className="min-h-full gradient-bg-page">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 md:space-y-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
                            Settings
                        </h1>
                        <p className="text-sm sm:text-base text-gray-600">
                            Manage your account preferences and settings
                        </p>
                    </div>
                    <Link href="/dashboard">
                        <button className="px-4 sm:px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium shadow-sm hover:shadow w-full sm:w-auto">
                            Back to Dashboard
                        </button>
                    </Link>
                </div>

                {/* Settings Sections */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
                    {/* Main Settings */}
                    <div className="lg:col-span-2 space-y-4 md:space-y-6">
                        {/* Profile Settings */}
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
                            <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4">Profile Information</h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Full Name
                                    </label>
                                    <input
                                        type="text"
                                        defaultValue={`${user.firstName || ''} ${user.lastName || ''}`.trim()}
                                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                        placeholder="Enter your full name"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Email Address
                                    </label>
                                    <input
                                        type="email"
                                        defaultValue={user.email}
                                        disabled
                                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-gray-500 bg-gray-50 cursor-not-allowed"
                                    />
                                    <p className="mt-1 text-xs text-gray-500">
                                        Email cannot be changed
                                    </p>
                                </div>

                                <div className="pt-4 border-t border-gray-200">
                                    <button className="w-full sm:w-auto px-5 py-2.5 gradient-button text-white rounded-xl transition-all duration-200 font-medium shadow-lg hover:shadow-xl">
                                        Save Profile Changes
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Learning Preferences */}
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
                            <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4">Learning Preferences</h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Daily Learning Goal
                                    </label>
                                    <select className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white">
                                        <option>15 minutes per day</option>
                                        <option>30 minutes per day</option>
                                        <option selected>1 hour per day</option>
                                        <option>2 hours per day</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Email Notifications
                                    </label>
                                    <div className="space-y-3">
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                                            <span className="text-sm text-gray-700">Course updates and announcements</span>
                                        </label>
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                                            <span className="text-sm text-gray-700">Daily learning reminders</span>
                                        </label>
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input type="checkbox" className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                                            <span className="text-sm text-gray-700">Weekly progress reports</span>
                                        </label>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-gray-200">
                                    <button className="w-full sm:w-auto px-5 py-2.5 gradient-button text-white rounded-xl transition-all duration-200 font-medium shadow-lg hover:shadow-xl">
                                        Save Preferences
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Privacy & Security */}
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
                            <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4">Privacy & Security</h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Profile Visibility
                                    </label>
                                    <select className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white">
                                        <option selected>Private (Only you)</option>
                                        <option>Public (Everyone)</option>
                                        <option>Friends Only</option>
                                    </select>
                                </div>

                                <div className="pt-4 border-t border-gray-200">
                                    <button className="w-full sm:w-auto px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-all duration-200 font-medium shadow-lg hover:shadow-xl">
                                        Delete Account
                                    </button>
                                    <p className="mt-2 text-xs text-gray-500">
                                        Warning: This action cannot be undone
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-4 md:space-y-6">
                        {/* Account Info */}
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
                            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-4">Account Information</h3>
                            <div className="space-y-3">
                                <div>
                                    <p className="text-xs text-gray-500 mb-1">Member Since</p>
                                    <p className="text-sm font-medium text-gray-900">
                                        {new Date(user.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 mb-1">Account Type</p>
                                    <p className="text-sm font-medium text-gray-900">
                                        {user.role === 'admin' ? 'Administrator' : 'Student'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 mb-1">User ID</p>
                                    <p className="text-xs font-mono text-gray-700 break-all">
                                        {user.id.substring(0, 20)}...
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Quick Actions */}
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
                            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
                            <div className="space-y-2">
                                <Link href="/dashboard">
                                    <button className="w-full px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors">
                                        View Dashboard
                                    </button>
                                </Link>
                                <Link href="/dashboard/progress">
                                    <button className="w-full px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors">
                                        View Progress
                                    </button>
                                </Link>
                            </div>
                        </div>

                        {/* Help & Support */}
                        <div className="gradient-button rounded-xl shadow-lg p-4 sm:p-6 text-white">
                            <h3 className="text-base sm:text-lg font-bold mb-2">Need Help?</h3>
                            <p className="text-sm text-blue-100 mb-4">
                                Contact our support team for assistance
                            </p>
                            <button className="w-full bg-white text-blue-600 hover:bg-blue-50 font-medium py-2.5 px-4 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl text-sm">
                                Contact Support
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
