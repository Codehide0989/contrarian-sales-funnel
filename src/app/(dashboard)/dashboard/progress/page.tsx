import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUserWithRole } from '@/lib/auth';
import { getUserCourses } from '@/actions/course';
import { syncUserToDatabase } from '@/actions/user';

export default async function UserProgressPage() {
    await syncUserToDatabase();
    const user = await getCurrentUserWithRole();

    if (!user) {
        redirect('/sign-in');
    }

    // Fetch user's courses with progress
    const coursesResult = await getUserCourses(user.id);
    const courses = coursesResult.success && coursesResult.courses
        ? coursesResult.courses.map((course: any) => ({
            id: course._id,
            title: course.title,
            progress: course.progress || 0,
            thumbnail: course.thumbnail || '/images/codie-sanchez-500.webp',
            totalLessons: course.totalLessons || 0,
            completedLessons: course.completedLessonsCount || 0,
            category: course.category,
            slug: course.slug,
        }))
        : [];

    // Calculate overall stats
    const totalCourses = courses.length;
    const completedCourses = courses.filter((c: any) => c.progress === 100).length;
    const inProgressCourses = courses.filter((c: any) => c.progress > 0 && c.progress < 100).length;
    const totalLessons = courses.reduce((sum: number, c: any) => sum + c.totalLessons, 0);
    const completedLessons = courses.reduce((sum: number, c: any) => sum + c.completedLessons, 0);
    const overallProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    return (
        <div className="min-h-full gradient-bg-page">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 md:space-y-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
                            My Progress
                        </h1>
                        <p className="text-sm sm:text-base text-gray-600">
                            Track your learning journey and achievements
                        </p>
                    </div>
                    <Link href="/dashboard">
                        <button className="px-4 sm:px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium shadow-sm hover:shadow w-full sm:w-auto">
                            Back to Dashboard
                        </button>
                    </Link>
                </div>

                {/* Overall Progress Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-medium text-gray-600">Overall Progress</h3>
                            <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </div>
                        <p className="text-2xl sm:text-3xl font-bold text-gray-900">{overallProgress}%</p>
                        <p className="text-xs text-gray-500 mt-1">Across all courses</p>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-medium text-gray-600">Total Courses</h3>
                            <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                        </div>
                        <p className="text-2xl sm:text-3xl font-bold text-gray-900">{totalCourses}</p>
                        <p className="text-xs text-gray-500 mt-1">Enrolled courses</p>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-medium text-gray-600">Completed</h3>
                            <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <p className="text-2xl sm:text-3xl font-bold text-gray-900">{completedCourses}</p>
                        <p className="text-xs text-gray-500 mt-1">Courses finished</p>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-medium text-gray-600">In Progress</h3>
                            <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <p className="text-2xl sm:text-3xl font-bold text-gray-900">{inProgressCourses}</p>
                        <p className="text-xs text-gray-500 mt-1">Currently learning</p>
                    </div>
                </div>

                {/* Course Progress Details */}
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="p-4 sm:p-6 border-b border-gray-100">
                        <h2 className="text-lg sm:text-xl font-bold text-gray-900">Course Progress</h2>
                        <p className="text-sm text-gray-600 mt-1">Detailed breakdown of your progress in each course</p>
                    </div>
                    <div className="p-4 sm:p-6">
                        {courses.length === 0 ? (
                            <div className="text-center py-12">
                                <div className="text-6xl mb-4">📚</div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">No courses yet</h3>
                                <p className="text-gray-600 mb-6">Start your learning journey by enrolling in a course</p>
                                <Link href="/dashboard">
                                    <button className="px-6 py-3 gradient-button text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all">
                                        Browse Courses
                                    </button>
                                </Link>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {courses.map((course: any) => (
                                    <Link
                                        key={course.id}
                                        href={`/courses/${course.slug}`}
                                        className="block group"
                                    >
                                        <div className="p-4 gradient-card-subtle rounded-xl border border-gray-100 hover:border-blue-200 hover:shadow-md transition-all duration-300">
                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                                                        {course.title}
                                                    </h3>
                                                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-gray-600">
                                                        <span className="flex items-center gap-1">
                                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                                            </svg>
                                                            {course.completedLessons}/{course.totalLessons} lessons
                                                        </span>
                                                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                                                            {course.category}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-semibold text-blue-600">{course.progress}%</span>
                                                    <svg className="w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                    </svg>
                                                </div>
                                            </div>
                                            <div className="space-y-1.5">
                                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full gradient-button rounded-full transition-all duration-500"
                                                        style={{ width: `${course.progress}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Achievements Section */}
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
                    <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4">Achievements</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                        <div className="text-center p-4 gradient-achievement-amber rounded-xl border border-amber-200">
                            <div className="text-3xl sm:text-4xl mb-2">🏆</div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-700">First Course</div>
                            <div className="text-xs text-gray-500 mt-1">Completed</div>
                        </div>
                        <div className="text-center p-4 gradient-achievement-blue rounded-xl border border-blue-200">
                            <div className="text-3xl sm:text-4xl mb-2">🎯</div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-700">5 Lessons</div>
                            <div className="text-xs text-gray-500 mt-1">Completed</div>
                        </div>
                        <div className="text-center p-4 gradient-achievement-emerald rounded-xl border border-emerald-200">
                            <div className="text-3xl sm:text-4xl mb-2">⚡</div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-700">7 Day Streak</div>
                            <div className="text-xs text-gray-500 mt-1">Active</div>
                        </div>
                        <div className="text-center p-4 bg-gray-50 rounded-xl border border-gray-200 opacity-50">
                            <div className="text-3xl sm:text-4xl mb-2">🌟</div>
                            <div className="text-xs sm:text-sm font-semibold text-gray-700">10 Courses</div>
                            <div className="text-xs text-gray-500 mt-1">Locked</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
