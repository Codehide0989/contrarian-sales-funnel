import { redirect } from 'next/navigation';
import { getCurrentUserWithRole } from '@/lib/auth';
import { getAdminDashboardData } from '@/actions/user';
import Link from 'next/link';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import Course from '@/models/Course';
import Subscription from '@/models/Subscription';
import UserProgress from '@/models/UserProgress';

export default async function AdminAnalyticsPage() {
  const user = await getCurrentUserWithRole();

  if (!user) {
    redirect('/sign-in');
  }

  if (user.role !== 'admin') {
    redirect('/dashboard');
  }

  // Fetch comprehensive analytics data
  await connectDB();

  // Get stats for analytics
  const dashboardRes = await getAdminDashboardData();
  const { stats: statsRaw } = dashboardRes.success
    ? (dashboardRes.data as any)
    : { stats: null };

  const defaultStats = {
    totalUsers: 0,
    totalCourses: 0,
    monthlyRevenue: 0,
    activeStudents: 0,
    newUsersToday: 0,
    completionRate: 0,
    avgEngagement: 0,
  };
  const stats = (dashboardRes.success ? statsRaw : null) || defaultStats;

  // Additional analytics queries
  const [
    totalRevenue,
    last7DaysUsers,
    last30DaysUsers,
    last7DaysRevenue,
    last30DaysRevenue,
    courseEnrollments,
    topCourses,
    subscriptionStats,
  ] = await Promise.all([
    // Total revenue
    Subscription.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    // Users in last 7 days
    User.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    }),
    // Users in last 30 days
    User.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    }),
    // Revenue in last 7 days
    Subscription.aggregate([
      {
        $match: {
          status: 'completed',
          purchaseDate: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    // Revenue in last 30 days
    Subscription.aggregate([
      {
        $match: {
          status: 'completed',
          purchaseDate: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    // Course enrollments count
    UserProgress.countDocuments(),
    // Top courses by enrollment
    Course.find({ isPublished: true })
      .sort({ enrolledCount: -1 })
      .limit(10)
      .select('title enrolledCount price rating')
      .lean(),
    // Subscription status breakdown
    Subscription.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const totalRevenueAmount = totalRevenue[0]?.total || 0;
  const last7DaysRevenueAmount = last7DaysRevenue[0]?.total || 0;
  const last30DaysRevenueAmount = last30DaysRevenue[0]?.total || 0;
  const subscriptionBreakdown = subscriptionStats.reduce(
    (acc: any, item: any) => {
      acc[item._id] = item.count;
      return acc;
    },
    { completed: 0, pending: 0, failed: 0 }
  );

  return (
    <div className="min-h-full gradient-bg-admin-page">
      <div className="max-w-7xl mx-auto p-6 lg:p-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
              Analytics
            </h1>
            <p className="text-base text-gray-600">
              Detailed insights into your platform performance
            </p>
          </div>
          <Link href="/admin">
            <button className="px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium shadow-sm hover:shadow">
              Back to Dashboard
            </button>
          </Link>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">Total Revenue</h3>
              <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              ${totalRevenueAmount.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">All time</p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">Monthly Revenue</h3>
              <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              ${stats.monthlyRevenue.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">This month</p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">Active Students</h3>
              <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {stats.activeStudents.toLocaleString()}
            </p>
            <p className="text-xs text-gray-500 mt-1">With active subscriptions</p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">Completion Rate</h3>
              <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {stats.completionRate}%
            </p>
            <p className="text-xs text-gray-500 mt-1">Courses completed</p>
          </div>
        </div>

        {/* Revenue Trends */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trends</h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">Last 7 Days</span>
                  <span className="text-sm font-semibold text-gray-900">
                    ${last7DaysRevenueAmount.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{
                      width: `${totalRevenueAmount > 0 ? (last7DaysRevenueAmount / totalRevenueAmount) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">Last 30 Days</span>
                  <span className="text-sm font-semibold text-gray-900">
                    ${last30DaysRevenueAmount.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{
                      width: `${totalRevenueAmount > 0 ? (last30DaysRevenueAmount / totalRevenueAmount) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">This Month</span>
                  <span className="text-sm font-semibold text-gray-900">
                    ${stats.monthlyRevenue.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-600 rounded-full"
                    style={{
                      width: `${totalRevenueAmount > 0 ? (stats.monthlyRevenue / totalRevenueAmount) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* User Growth */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">User Growth</h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">Last 7 Days</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {last7DaysUsers}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-purple-600 rounded-full"
                    style={{
                      width: `${stats.totalUsers > 0 ? (last7DaysUsers / stats.totalUsers) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">Last 30 Days</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {last30DaysUsers}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-pink-600 rounded-full"
                    style={{
                      width: `${stats.totalUsers > 0 ? (last30DaysUsers / stats.totalUsers) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">Total Users</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {stats.totalUsers}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full" style={{ width: '100%' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Subscription Status */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Subscriptions</h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">Completed</span>
                  <span className="text-sm font-semibold text-green-700">
                    {subscriptionBreakdown.completed || 0}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-600 rounded-full"
                    style={{
                      width: `${(subscriptionBreakdown.completed || 0) +
                        (subscriptionBreakdown.pending || 0) +
                        (subscriptionBreakdown.failed || 0) >
                        0
                        ? ((subscriptionBreakdown.completed || 0) /
                          ((subscriptionBreakdown.completed || 0) +
                            (subscriptionBreakdown.pending || 0) +
                            (subscriptionBreakdown.failed || 0))) *
                        100
                        : 0
                        }%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">Pending</span>
                  <span className="text-sm font-semibold text-amber-700">
                    {subscriptionBreakdown.pending || 0}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-600 rounded-full"
                    style={{
                      width: `${(subscriptionBreakdown.completed || 0) +
                        (subscriptionBreakdown.pending || 0) +
                        (subscriptionBreakdown.failed || 0) >
                        0
                        ? ((subscriptionBreakdown.pending || 0) /
                          ((subscriptionBreakdown.completed || 0) +
                            (subscriptionBreakdown.pending || 0) +
                            (subscriptionBreakdown.failed || 0))) *
                        100
                        : 0
                        }%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">Failed</span>
                  <span className="text-sm font-semibold text-red-700">
                    {subscriptionBreakdown.failed || 0}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-600 rounded-full"
                    style={{
                      width: `${(subscriptionBreakdown.completed || 0) +
                        (subscriptionBreakdown.pending || 0) +
                        (subscriptionBreakdown.failed || 0) >
                        0
                        ? ((subscriptionBreakdown.failed || 0) /
                          ((subscriptionBreakdown.completed || 0) +
                            (subscriptionBreakdown.pending || 0) +
                            (subscriptionBreakdown.failed || 0))) *
                        100
                        : 0
                        }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Top Courses & Engagement */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
          {/* Top Courses */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Courses by Enrollment</h3>
            <div className="space-y-3">
              {(topCourses as any[]).slice(0, 10).map((course: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {course.title || 'Untitled Course'}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-gray-500">
                        {course.enrolledCount || 0} enrollments
                      </span>
                      {course.price && (
                        <span className="text-xs text-gray-500">
                          ${course.price}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="ml-4">
                    <span className="text-xs font-semibold text-indigo-600">#{index + 1}</span>
                  </div>
                </div>
              ))}
              {(!topCourses || (topCourses as any[]).length === 0) && (
                <p className="text-sm text-gray-500 text-center py-4">No courses data available</p>
              )}
            </div>
          </div>

          {/* Engagement Stats */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Engagement Metrics</h3>
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Average Progress</span>
                  <span className="text-lg font-bold text-gray-900">{stats.avgEngagement}%</span>
                </div>
                <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"
                    style={{ width: `${stats.avgEngagement}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Total Enrollments</span>
                  <span className="text-lg font-bold text-gray-900">
                    {courseEnrollments.toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-gray-500">Across all courses</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Published Courses</span>
                  <span className="text-lg font-bold text-gray-900">
                    {stats.totalCourses}
                  </span>
                </div>
                <p className="text-xs text-gray-500">Available for enrollment</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">New Users Today</span>
                  <span className="text-lg font-bold text-gray-900">
                    {stats.newUsersToday}
                  </span>
                </div>
                <p className="text-xs text-gray-500">Registered in the last 24 hours</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

