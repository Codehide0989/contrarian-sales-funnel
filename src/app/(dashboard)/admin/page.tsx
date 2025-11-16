import { redirect } from 'next/navigation';
import { getCurrentUserWithRole } from '@/lib/auth';
// Server actions for admin dashboard
import { getAdminDashboardData } from '@/actions/user';
import PendingSubscriptions from '@/components/admin/PendingSubscriptions';
import Link from 'next/link';

export default async function AdminDashboardPage() {
  const user = await getCurrentUserWithRole();

  if (!user) {
    redirect('/sign-in');
  }

  // Require admin role
  if (user.role !== 'admin') {
    redirect('/dashboard');
  }

  // Fetch dashboard data
  const dashboardRes = await getAdminDashboardData();
  const { stats: statsRaw, recentUsers, topCourses, pendingSubscriptions } = dashboardRes.success
    ? (dashboardRes.data as any)
    : { stats: null, recentUsers: [], topCourses: [], pendingSubscriptions: [] };
  const defaultStats = {
    totalUsers: 0,
    totalCourses: 0,
    monthlyRevenue: 0,
    activeStudents: 0,
    newUsersToday: 0,
    completionRate: 0,
    avgEngagement: 0,
    supportTickets: 0,
    pendingSubscriptions: Array.isArray(pendingSubscriptions) ? pendingSubscriptions.length : 0,
  };
  const stats = (dashboardRes.success ? statsRaw : null) || defaultStats;
  // Lightweight mock recent activity (no events system yet)
  const recentActivity = [
    { type: 'user', message: 'New user registration', time: '2 hours ago' },
    { type: 'revenue', message: 'New purchase processed', time: '3 hours ago' },
    { type: 'completion', message: 'Students completed lessons', time: '5 hours ago' },
    { type: 'support', message: 'No support system connected', time: '6 hours ago' },
    { type: 'course', message: 'Course updated', time: '1 day ago' },
  ];

  return (
    <div className="min-h-full gradient-bg-admin-page">
      <div className="max-w-7xl mx-auto p-6 lg:p-8 space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
              Admin Dashboard
            </h1>
            <p className="text-base text-gray-600">
              Monitor and manage your platform performance
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/admin/users">
              <button className="px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium shadow-sm hover:shadow">
                Manage Users
              </button>
            </Link>
            <Link href="/admin/courses">
              <button className="px-5 py-2.5 gradient-button-indigo text-white rounded-xl transition-all duration-200 font-medium shadow-lg hover:shadow-xl">
                Add Course
              </button>
            </Link>
          </div>
        </div>

        {/* Stats Grid - Top Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="relative overflow-hidden gradient-stat-indigo rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <div className="relative">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold">{stats.totalUsers.toLocaleString()}</div>
                  <div className="text-xs text-indigo-200 mt-1">+{stats.newUsersToday} today</div>
                </div>
              </div>
              <p className="text-sm font-medium text-indigo-100">Total Users</p>
            </div>
          </div>

          <div className="relative overflow-hidden gradient-stat-emerald rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <div className="relative">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold">${(stats.monthlyRevenue / 1000).toFixed(1)}k</div>
                  <div className="text-xs text-emerald-200 mt-1">This month</div>
                </div>
              </div>
              <p className="text-sm font-medium text-emerald-100">Revenue</p>
            </div>
          </div>

          <div className="relative overflow-hidden gradient-stat-violet rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <div className="relative">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold">{stats.activeStudents}</div>
                  <div className="text-xs text-violet-200 mt-1">{stats.completionRate}% active</div>
                </div>
              </div>
              <p className="text-sm font-medium text-violet-100">Active Students</p>
            </div>
          </div>

          <div className="relative overflow-hidden gradient-stat-rose rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <div className="relative">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold">{stats.totalCourses}</div>
                  <div className="text-xs text-rose-200 mt-1">{stats.avgEngagement}/5 rating</div>
                </div>
              </div>
              <p className="text-sm font-medium text-rose-100">Total Courses</p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href="/admin/users">
            <div className="group bg-white rounded-xl border border-gray-200 p-5 hover:border-indigo-300 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-indigo-100 p-3 rounded-xl group-hover:bg-indigo-200 transition-colors">
                  <svg className="w-6 h-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">User Management</h3>
              <p className="text-sm text-gray-600">View and manage users</p>
            </div>
          </Link>

          <Link href="/admin/courses">
            <div className="group bg-white rounded-xl border border-gray-200 p-5 hover:border-purple-300 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-purple-100 p-3 rounded-xl group-hover:bg-purple-200 transition-colors">
                  <svg className="w-6 h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-purple-600 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">Course Management</h3>
              <p className="text-sm text-gray-600">Create and edit courses</p>
            </div>
          </Link>

          <Link href="/admin/analytics">
            <div className="group bg-white rounded-xl border border-gray-200 p-5 hover:border-blue-300 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-blue-100 p-3 rounded-xl group-hover:bg-blue-200 transition-colors">
                  <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">Analytics</h3>
              <p className="text-sm text-gray-600">Track performance</p>
            </div>
          </Link>

          <Link href="/admin/settings">
            <div className="group bg-white rounded-xl border border-gray-200 p-5 hover:border-gray-400 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <div className="flex items-center justify-between mb-3">
                <div className="bg-gray-100 p-3 rounded-xl group-hover:bg-gray-200 transition-colors">
                  <svg className="w-6 h-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-gray-600 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">Settings</h3>
              <p className="text-sm text-gray-600">Platform configuration</p>
            </div>
          </Link>
        </div>

        {/* Pending Subscriptions Alert - Shows prominently if any exist */}
        {pendingSubscriptions.length > 0 && (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-amber-500 p-2 rounded-full">
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-900">
                  {pendingSubscriptions.length} Pending Subscription{pendingSubscriptions.length > 1 ? 's' : ''}
                </h3>
                <p className="text-sm text-amber-700">
                  Payment succeeded but requires manual activation
                </p>
              </div>
            </div>
            <PendingSubscriptions initialSubscriptions={pendingSubscriptions} />
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Users & Activity - 2 columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Recent Users */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Recent Users</h2>
                  <p className="text-sm text-gray-600 mt-1">Latest user registrations</p>
                </div>
                <Link href="/admin/users">
                  <button className="px-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                    View All
                  </button>
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">User</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Email</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Joined</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {recentUsers.map((user: any, index: number) => {
                      const displayName =
                        [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;
                      const initials = displayName
                        .split(' ')
                        .filter((s: string) => s.length > 0)
                        .map((s: string) => s[0])
                        .join('')
                        .toUpperCase();
                      const joined =
                        user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '';
                      const status =
                        user.subscriptionStatus === 'completed' ? 'active' : 'pending';
                      return (
                      <tr key={index} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 gradient-avatar rounded-full flex items-center justify-center text-white font-semibold text-sm">
                              {initials}
                            </div>
                            <div className="ml-3">
                              <div className="text-sm font-medium text-gray-900">{displayName}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{user.email}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{joined}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                            status === 'active' 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-amber-100 text-amber-700'
                          }`}>
                            {status}
                          </span>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-900">Recent Activity</h2>
                <p className="text-sm text-gray-600 mt-1">Latest platform events</p>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {recentActivity.map((activity, index) => (
                    <div key={index} className="flex gap-4">
                      <div className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                        activity.type === 'user' ? 'bg-indigo-100 text-indigo-600' :
                        activity.type === 'revenue' ? 'bg-emerald-100 text-emerald-600' :
                        activity.type === 'completion' ? 'bg-blue-100 text-blue-600' :
                        activity.type === 'support' ? 'bg-amber-100 text-amber-600' :
                        'bg-purple-100 text-purple-600'
                      }`}>
                        {activity.type === 'user' ? '👤' :
                         activity.type === 'revenue' ? '💰' :
                         activity.type === 'completion' ? '✓' :
                         activity.type === 'support' ? '🎫' : '📚'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 leading-snug">
                          {activity.message}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar - 1 column */}
          <div className="space-y-6">
            {/* Top Courses */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900">Top Courses</h3>
                <p className="text-xs text-gray-600 mt-1">Best performing</p>
              </div>
              <div className="p-6 space-y-4">
                {topCourses.map((course:any, index:number) => (
                  <div key={index} className="border border-gray-100 rounded-xl p-4 hover:border-indigo-200 hover:shadow-sm transition-all">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-sm text-gray-900 flex-1">{course.title}</h4>
                      <span className="text-lg ml-2">🏆</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-600">{course.enrolled} enrolled</span>
                      <span className="flex items-center text-amber-600">
                        ⭐ {course.rating}
                      </span>
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-100">
                      <span className="text-sm font-semibold text-emerald-600">{course.revenue}</span>
                      <span className="text-xs text-gray-500 ml-1">revenue</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* System Status */}
            <div className="gradient-system-status rounded-2xl shadow-lg p-6 text-white">
              <h3 className="text-lg font-bold mb-4">System Status</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-indigo-100">Server Status</span>
                  <span className="flex items-center text-sm">
                    <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                    Online
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-indigo-100">Database</span>
                  <span className="flex items-center text-sm">
                    <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                    Healthy
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-indigo-100">API Response</span>
                  <span className="text-sm">45ms</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-indigo-100">Uptime</span>
                  <span className="text-sm">99.9%</span>
                </div>
              </div>
            </div>

            {/* Support Tickets */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900">Support</h3>
              </div>
              <div className="p-6">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-amber-100 rounded-full mb-3">
                    <span className="text-2xl">🎫</span>
                  </div>
                  <div className="text-3xl font-bold text-gray-900 mb-1">{stats.supportTickets}</div>
                  <p className="text-sm text-gray-600 mb-4">Open Tickets</p>
                  <button className="w-full px-4 py-2.5 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors font-medium text-sm">
                    View Tickets
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
