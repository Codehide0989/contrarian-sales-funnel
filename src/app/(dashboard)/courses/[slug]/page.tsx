'use client';

import { useEffect, useState, useRef, useOptimistic, useTransition } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getCourseBySlug, updateLessonCompletion, getUserCourseProgress } from '@/actions/course';
import { useUser } from '@clerk/nextjs';
import YouTube, { YouTubeProps, YouTubePlayer } from 'react-youtube';

interface Lesson {
  _id: string;
  title: string;
  description?: string;
  videoUrl?: string;
  videoDuration?: number;
  order: number;
  isFree?: boolean;
  resources?: {
    title: string;
    url: string;
    type: 'pdf' | 'doc' | 'video' | 'link' | 'other';
  }[];
}

interface Module {
  _id: string;
  title: string;
  description?: string;
  order: number;
  lessons: Lesson[];
}

interface Course {
  _id: string;
  title: string;
  slug: string;
  description: string;
  shortDescription?: string;
  modules: Module[];
  thumbnail?: string;
  instructorName?: string;
  category: string;
  difficulty: string;
  totalDuration?: number;
  totalLessons?: number;
  rating?: number;
  learningOutcomes?: string[];
}

export default function CourseDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  const { user } = useUser();
  const playerRef = useRef<YouTubePlayer | null>(null);

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [currentModule, setCurrentModule] = useState<Module | null>(null);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [completedLessonsState, setCompletedLessonsState] = useState<Set<string>>(new Set());
  const [showCompleteAnimation, setShowCompleteAnimation] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  // Use transition for optimistic updates
  const [isPending, startTransition] = useTransition();

  // Use optimistic updates for instant UI feedback
  const [optimisticCompleted, setOptimisticCompleted] = useOptimistic(
    completedLessonsState,
    (state, lessonId: string) => {
      const newSet = new Set(state);
      if (newSet.has(lessonId)) {
        newSet.delete(lessonId);
      } else {
        newSet.add(lessonId);
      }
      return newSet;
    }
  );
  
  // Use optimistic state in the component
  const completedLessons = optimisticCompleted;

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const result = await getCourseBySlug(slug);
        
        if (result.success && result.course) {
          setCourse(result.course);
          
          // Load user's progress from database
          if (user?.id) {
            const progressResult = await getUserCourseProgress(user.id, result.course._id);
            if (progressResult.success && progressResult.progress) {
              // Extract completed lesson IDs
              const completed = new Set<string>();
              progressResult.progress.modules.forEach((module: any) => {
                module.lessons.forEach((lesson: any) => {
                  if (lesson.completed) {
                    completed.add(lesson.lessonId);
                  }
                });
              });
              setCompletedLessonsState(completed);
            }
          }
          
          // Auto-select first lesson
          if (result.course.modules?.[0]?.lessons?.[0]) {
            const firstModule = result.course.modules[0];
            const firstLesson = firstModule.lessons[0];
            setCurrentModule(firstModule);
            setCurrentLesson(firstLesson);
            setExpandedModules(new Set([firstModule._id]));
          }
        } else {
          console.error('Course not found');
        }
      } catch (error) {
        console.error('Error fetching course:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [slug, user]);

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) {
        newSet.delete(moduleId);
      } else {
        newSet.add(moduleId);
      }
      return newSet;
    });
  };

  const selectLesson = (module: Module, lesson: Lesson) => {
    setCurrentModule(module);
    setCurrentLesson(lesson);
    // Scroll to top of page when changing lessons
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const markLessonComplete = async (lessonId: string) => {
    if (!user?.id || !course?._id) return;
    
    const wasCompleted = completedLessonsState.has(lessonId);
    const newCompleted = !wasCompleted;
    
    // Show animation for completion
    if (newCompleted) {
      setShowCompleteAnimation(true);
      setTimeout(() => setShowCompleteAnimation(false), 2000);
    }
    
    // Wrap optimistic update in transition
    startTransition(() => {
      // Trigger optimistic update (instant UI feedback)
      setOptimisticCompleted(lessonId);
    });
    
    // Save to database in background
    try {
      const result = await updateLessonCompletion(
        user.id,
        course._id,
        lessonId,
        newCompleted
      );
      
      if (result.success) {
        // Update actual state on success
        setCompletedLessonsState(prev => {
          const newSet = new Set(prev);
          if (newCompleted) {
            newSet.add(lessonId);
          } else {
            newSet.delete(lessonId);
          }
          return newSet;
        });
      } else {
        // On error, reset to previous state
        setCompletedLessonsState(new Set(completedLessonsState));
        console.error('Failed to update lesson completion:', result.error);
      }
    } catch (error) {
      // On error, reset to previous state
      setCompletedLessonsState(new Set(completedLessonsState));
      console.error('Error updating lesson completion:', error);
    }
  };

  const getAllLessons = (): { module: Module; lesson: Lesson }[] => {
    if (!course) return [];
    const lessons: { module: Module; lesson: Lesson }[] = [];
    course.modules.forEach(module => {
      module.lessons.forEach(lesson => {
        lessons.push({ module, lesson });
      });
    });
    return lessons;
  };

  const getCurrentLessonIndex = () => {
    if (!currentLesson) return -1;
    const allLessons = getAllLessons();
    return allLessons.findIndex(item => item.lesson._id === currentLesson._id);
  };

  const goToNextLesson = () => {
    const allLessons = getAllLessons();
    const currentIndex = getCurrentLessonIndex();
    if (currentIndex < allLessons.length - 1) {
      const next = allLessons[currentIndex + 1];
      selectLesson(next.module, next.lesson);
      setExpandedModules(prev => new Set([...prev, next.module._id]));
    }
  };

  const goToPreviousLesson = () => {
    const allLessons = getAllLessons();
    const currentIndex = getCurrentLessonIndex();
    if (currentIndex > 0) {
      const prev = allLessons[currentIndex - 1];
      selectLesson(prev.module, prev.lesson);
      setExpandedModules(prevSet => new Set([...prevSet, prev.module._id]));
    }
  };

  // Extract YouTube video ID from URL
  const getYouTubeVideoId = (url: string): string | null => {
    if (!url) return null;
    
    // Handle various YouTube URL formats
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/ // Direct video ID
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }
    
    return null;
  };

  const togglePlayPause = () => {
    if (!playerRef.current) return;
    
    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  const toggleFullscreen = () => {
    if (!playerRef.current) return;
    
    const iframe = playerRef.current.getIframe();
    if (!iframe) return;
    
    if (!isFullscreen) {
      if (iframe.requestFullscreen) {
        iframe.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
    setIsFullscreen(!isFullscreen);
  };

  const calculateProgress = () => {
    if (!course) return 0;
    const totalLessons = getAllLessons().length;
    if (totalLessons === 0) return 0;
    return Math.round((completedLessons.size / totalLessons) * 100);
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // YouTube player event handlers
  const onPlayerReady: YouTubeProps['onReady'] = (event) => {
    playerRef.current = event.target;
  };

  const onPlayerStateChange: YouTubeProps['onStateChange'] = async (event) => {
    // YouTube Player States: -1 (unstarted), 0 (ended), 1 (playing), 2 (paused), 3 (buffering), 5 (cued)
    setIsPlaying(event.data === 1);
    
    // Auto-mark lesson complete when video ends
    if (event.data === 0 && currentLesson && !completedLessons.has(currentLesson._id)) {
      await markLessonComplete(currentLesson._id);
    }
  };

  const youtubeOpts: YouTubeProps['opts'] = {
    width: '100%',
    height: '100%',
    playerVars: {
      autoplay: 0,
      controls: 1,
      modestbranding: 1,
      rel: 0,
    },
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      switch (e.key) {
        case 'ArrowRight':
          e.preventDefault();
          goToNextLesson();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          goToPreviousLesson();
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          toggleFullscreen();
          break;
        case ' ':
          e.preventDefault();
          togglePlayPause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentLesson, course, isPlaying]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-bg-page">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading course...</p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-bg-page">
        <div className="text-center">
          <div className="text-6xl mb-4">📚</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Course Not Found</h2>
          <p className="text-gray-600 mb-6">The course you're looking for doesn't exist.</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-6 py-3 gradient-button text-white rounded-xl font-medium"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-bg-page">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-4 flex-1">
              <button
                onClick={() => router.push('/dashboard')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="Back to Dashboard"
              >
                <svg className="w-6 h-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div className="flex-1 min-w-0">
                <h1 className="text-xl font-bold text-gray-900 truncate">{course.title}</h1>
                <p className="text-sm text-gray-600">{course.instructorName || 'Expert Instructor'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs text-gray-500">Your Progress</p>
                <p className="text-sm font-bold text-blue-600">{calculateProgress()}%</p>
              </div>
              <span className="text-sm text-gray-600 hidden md:block">
                {completedLessons.size}/{getAllLessons().length} completed
              </span>
            </div>
          </div>
          {/* Progress Bar */}
          <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
            <div 
              className="h-full bg-linear-to-r from-blue-600 to-purple-600 transition-all duration-500"
              style={{ width: `${calculateProgress()}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Success Animation */}
      {showCompleteAnimation && (
        <div className="fixed top-20 right-6 z-50 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-bounce">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span className="font-semibold">Lesson Complete! 🎉</span>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Video Player - 2 columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Video */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              {currentLesson?.videoUrl && getYouTubeVideoId(currentLesson.videoUrl) ? (
                <div className="relative bg-black aspect-video group">
                  <YouTube
                    videoId={getYouTubeVideoId(currentLesson.videoUrl) || ''}
                    opts={youtubeOpts}
                    onReady={onPlayerReady}
                    onStateChange={onPlayerStateChange}
                    className="w-full h-full"
                    iframeClassName="w-full h-full"
                  />
                </div>
              ) : (
                <div className="aspect-video bg-linear-to-br from-blue-500 via-blue-600 to-purple-600 flex items-center justify-center">
                  <div className="text-center text-white">
                    <div className="text-6xl mb-4">🎥</div>
                    <p className="text-xl font-semibold mb-2">No video available</p>
                    <p className="text-sm text-blue-100">
                      {currentLesson?.videoUrl ? 'Invalid YouTube URL' : 'This lesson has no video'}
                    </p>
                  </div>
                </div>
              )}

              {/* Lesson Info */}
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">
                      {currentLesson?.title || 'Select a lesson'}
                    </h2>
                    {currentModule && (
                      <p className="text-sm text-gray-600 mb-3">
                        Module: {currentModule.title}
                      </p>
                    )}
                  </div>
                  {currentLesson?.videoDuration && (
                    <span className="text-sm font-medium text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                      {formatDuration(currentLesson.videoDuration)}
                    </span>
                  )}
                </div>

                {currentLesson?.description && (
                  <div className="prose max-w-none mb-6">
                    <p className="text-gray-700 leading-relaxed">{currentLesson.description}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pb-6">
                  <button
                    onClick={() => currentLesson && markLessonComplete(currentLesson._id)}
                    className={`flex-1 sm:flex-none px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                      currentLesson && completedLessons.has(currentLesson._id)
                        ? 'bg-green-500 text-white hover:bg-green-600'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {currentLesson && completedLessons.has(currentLesson._id) ? (
                      <>
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Completed
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Mark as Complete
                      </>
                    )}
                  </button>

                  <div className="flex gap-2 flex-1 sm:flex-none">
                    <button
                      onClick={goToPreviousLesson}
                      disabled={getCurrentLessonIndex() === 0}
                      className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      title="Previous Lesson (←)"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                      <span className="hidden sm:inline">Previous</span>
                    </button>
                    <button
                      onClick={goToNextLesson}
                      disabled={getCurrentLessonIndex() === getAllLessons().length - 1}
                      className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      title="Next Lesson (→)"
                    >
                      <span className="hidden sm:inline">Next</span>
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Resources */}
                {currentLesson?.resources && currentLesson.resources.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h3 className="text-lg font-bold text-gray-900 mb-3">Resources</h3>
                    <div className="space-y-2">
                      {currentLesson.resources.map((resource, idx) => (
                        <a
                          key={idx}
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors group"
                        >
                          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                            {resource.type === 'pdf' ? '📄' : 
                             resource.type === 'doc' ? '📝' :
                             resource.type === 'video' ? '🎥' : '🔗'}
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors">
                              {resource.title}
                            </p>
                            <p className="text-xs text-gray-500 uppercase">{resource.type}</p>
                          </div>
                          <svg className="w-5 h-5 text-gray-400 group-hover:text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Course Description Tab */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">About This Course</h3>
              <p className="text-gray-700 leading-relaxed mb-6">{course.description}</p>

              {course.learningOutcomes && course.learningOutcomes.length > 0 && (
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-3">What You'll Learn</h4>
                  <ul className="space-y-2">
                    {course.learningOutcomes.map((outcome, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <svg className="w-5 h-5 text-green-500 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className="text-gray-700">{outcome}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar - Course Content */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-6">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900">Course Content</h3>
                <p className="text-sm text-gray-600 mt-1">
                  {course.modules.length} modules • {course.totalLessons} lessons
                </p>
              </div>

              <div className="max-h-[calc(100vh-200px)] overflow-y-auto">
                {course.modules.map((module, moduleIdx) => {
                  const moduleCompletedCount = module.lessons.filter(l => completedLessons.has(l._id)).length;
                  const moduleProgress = module.lessons.length > 0 
                    ? Math.round((moduleCompletedCount / module.lessons.length) * 100)
                    : 0;
                  
                  return (
                    <div key={module._id} className="border-b border-gray-100 last:border-b-0">
                      <button
                        onClick={() => toggleModule(module._id)}
                        className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex-1 text-left">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-gray-900 text-sm">
                              Module {moduleIdx + 1}: {module.title}
                            </p>
                            {moduleProgress === 100 && (
                              <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <p className="text-xs text-gray-600">
                              {moduleCompletedCount}/{module.lessons.length} completed
                            </p>
                            {moduleProgress > 0 && moduleProgress < 100 && (
                              <div className="flex-1 max-w-[100px] bg-gray-200 h-1.5 rounded-full overflow-hidden">
                                <div 
                                  className="h-full bg-blue-600 transition-all duration-300"
                                  style={{ width: `${moduleProgress}%` }}
                                ></div>
                              </div>
                            )}
                          </div>
                        </div>
                        <svg
                          className={`w-5 h-5 text-gray-400 transition-transform ${
                            expandedModules.has(module._id) ? 'rotate-180' : ''
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                    {expandedModules.has(module._id) && (
                      <div className="bg-gray-50">
                        {module.lessons.map((lesson, lessonIdx) => {
                          const isCompleted = completedLessons.has(lesson._id);
                          const isCurrent = currentLesson?._id === lesson._id;
                          
                          return (
                            <button
                              key={lesson._id}
                              onClick={() => selectLesson(module, lesson)}
                              className={`w-full p-4 pl-8 flex items-center gap-3 hover:bg-gray-100 transition-colors text-left border-l-4 relative ${
                                isCurrent
                                  ? 'border-blue-600 bg-blue-50 hover:bg-blue-100'
                                  : isCompleted
                                  ? 'border-green-400 bg-green-50/50'
                                  : 'border-transparent'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                                isCurrent
                                  ? 'bg-blue-600 text-white'
                                  : isCompleted
                                  ? 'bg-green-500 text-white'
                                  : 'bg-gray-200 text-gray-600'
                              }`}>
                                {isCompleted ? (
                                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                ) : (
                                  lessonIdx + 1
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className={`font-medium text-sm mb-1 ${
                                  isCurrent
                                    ? 'text-blue-900'
                                    : isCompleted
                                    ? 'text-gray-700'
                                    : 'text-gray-900'
                                }`}>
                                  {lesson.title}
                                  {isCompleted && !isCurrent && (
                                    <span className="ml-2 text-xs text-green-600">✓</span>
                                  )}
                                </p>
                                <div className="flex items-center gap-2">
                                  {lesson.videoDuration && (
                                    <p className="text-xs text-gray-600">
                                      {formatDuration(lesson.videoDuration)}
                                    </p>
                                  )}
                                  {isCompleted && (
                                    <span className="text-xs text-green-600 font-medium">Completed</span>
                                  )}
                                </div>
                              </div>
                              {lesson.videoUrl && !isCompleted && (
                                <svg className={`w-5 h-5 shrink-0 ${
                                  isCurrent ? 'text-blue-600' : 'text-gray-400'
                                }`} fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
                                </svg>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

