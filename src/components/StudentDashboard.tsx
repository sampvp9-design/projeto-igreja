import React, { useState, useMemo, useEffect } from 'react';
import { User, CourseModule, Lesson, StudentLessonProgress, AppThemeConfig, AdConfig, AdVideoItem } from '../types';
import { PlayCircle, CheckCircle2, Lock, FileText, Download, Award, KeyRound, Sparkles, Church, BookOpen, ChevronRight, ChevronLeft, ChevronDown, ChevronUp, HelpCircle, XCircle, Clock, Circle, HeartHandshake, Eye, EyeOff, Gamepad2 } from 'lucide-react';
import { InteractivePiano } from './InteractivePiano';
import { QuizView } from './QuizView';
import { InteractiveActivityView } from './InteractiveActivityView';
import { MobileLessonSelector } from './MobileLessonSelector';
import { CertificateModal } from './CertificateModal';
import { AdModal } from './AdModal';
import { OfferingModal } from './OfferingModal';
import { DEFAULT_AD_CONFIG } from '../utils/adDefaults';
import { formatComingSoonDate, getCertificateMilestoneState, getLessonCompletionMode, getLessonStatusInfo, getPublishedLessons, getReadableBadgeTextColor, isLessonComingSoon, isLessonCompleted, lessonHasGameTask, lessonRequiresQuiz, sanitizeBadgeHexColor, sanitizeSafeExternalUrl } from '../utils/lessonStatus';
import { LessonGameLogo } from './LessonGameLogo';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';
import { extractYouTubeVideoId } from '../utils/youtube';
import { ProtectedVideoPlayer } from './ProtectedVideoPlayer';
import { getCourseTheme } from '../utils/courseThemes';
import { logAdEventInFirestore } from '../lib/firebase';
import { ExpandableText, ExpandableSection } from './ExpandableText';

interface StudentDashboardProps {
  currentUser: User;
  modules: CourseModule[];
  targetCourseId?: string;
  targetLessonId?: string;
  pastorCodeStatus: { isValid: boolean; expiresAt?: string };
  pastorMessage?: string;
  appThemes?: AppThemeConfig;
  adConfig?: AdConfig;
  onOpenCodeModal: () => void;
  onValidatePastorCode?: (code: string) => Promise<{ success: boolean; message: string; pastorName?: string }>;
  onUpdateProgress: (lessonId: string, progressUpdate: Partial<StudentLessonProgress>) => void;
  onSubmitOffering?: (amountReais: number, note: string) => Promise<void>;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  currentUser,
  modules = [],
  targetCourseId,
  targetLessonId,
  pastorCodeStatus,
  pastorMessage,
  appThemes,
  adConfig = DEFAULT_AD_CONFIG,
  onOpenCodeModal,
  onValidatePastorCode,
  onUpdateProgress,
  onSubmitOffering = async () => {}
}) => {
  // Filter courses accessible by the user in Student View
  const availableCourses = useMemo(() => {
    if (!modules || modules.length === 0) return [];
    
    // 1. Admin sees everything
    if (currentUser.role === 'admin') return modules;

    // 2. Professor sees exclusively his own courses or courses where he is co-professor
    if (currentUser.role === 'professor') {
      const myCourses = modules.filter(m => 
        m.professorId === currentUser.id || 
        m.professorName === currentUser.name || 
        m.coProfessorIds?.includes(currentUser.id) ||
        m.coProfessorNames?.includes(currentUser.name) ||
        (currentUser.id === 'prof_1' && m.id === 'course_teclado') ||
        !m.professorId
      );
      return myCourses.length > 0 ? myCourses : modules;
    }

    // 3. Pastor sees courses authorized for him or where he is a co-professor
    if (currentUser.role === 'pastor') {
      const pastorCourses = modules.filter(m => 
        m.professorId === currentUser.id ||
        m.coProfessorIds?.includes(currentUser.id) ||
        m.coProfessorNames?.includes(currentUser.name) ||
        m.authorizedPastorIds?.includes(currentUser.id) || 
        m.authorizedPastorIds?.includes('all') || 
        m.pastorApprovals?.includes(currentUser.id) ||
        m.isFree ||
        !m.professorId
      );
      return pastorCourses.length > 0 ? pastorCourses : modules;
    }

    // 4. Student (role === 'aluno')
    // A student sees only the courses they are linked to / unlocked:
    const unlocked = currentUser.unlockedCourseIds || [];
    if (unlocked.includes('all')) {
      return modules;
    }

    const linkedCourses = modules.filter(m => {
      if (m.isFree) return true;
      if (unlocked.includes(m.id)) return true;
      if (currentUser.assignedCourseIds && currentUser.assignedCourseIds.includes(m.id)) return true;
      if (currentUser.affiliatedPastorId && (m.authorizedPastorIds?.includes(currentUser.affiliatedPastorId) || m.authorizedPastorIds?.includes('all'))) {
        return true;
      }
      return false;
    });

    if (linkedCourses.length > 0) {
      return linkedCourses;
    }

    // Fallback: If no specific course is linked yet, show either free courses or the primary introductory course
    const freeOnly = modules.filter(m => m.isFree);
    return freeOnly.length > 0 ? freeOnly : [modules[0]];
  }, [modules, currentUser]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>(() => targetCourseId || availableCourses[0]?.id || modules[0]?.id || '');

  useEffect(() => {
    if (targetCourseId && availableCourses.some(m => m.id === targetCourseId)) {
      setSelectedCourseId(targetCourseId);
    } else if (availableCourses.length > 0 && !availableCourses.some(m => m.id === selectedCourseId)) {
      setSelectedCourseId(availableCourses[0].id);
    }
  }, [targetCourseId, availableCourses, selectedCourseId]);

  const activeCourse = useMemo(() => {
    return availableCourses.find(m => m.id === selectedCourseId) || availableCourses[0] || modules[0];
  }, [availableCourses, selectedCourseId, modules]);

  const isStudent = currentUser.role === 'aluno';

  // Find all lessons combining direct course lessons and submodule lessons
  const allLessons = useMemo(() => {
    if (!activeCourse) return [];
    const directLessons = activeCourse.lessons || [];
    const subModuleLessons = activeCourse.subModules && activeCourse.subModules.length > 0
      ? activeCourse.subModules.flatMap(sm => sm.lessons || [])
      : [];
    return [...directLessons, ...subModuleLessons];
  }, [activeCourse]);

  const publishedLessons = useMemo(() => getPublishedLessons(allLessons), [allLessons]);
  const navigableLessons = isStudent ? publishedLessons : allLessons;

  const [selectedLessonId, setSelectedLessonId] = useState<string>(() => targetLessonId || navigableLessons[0]?.id || allLessons[0]?.id || 'les_1_1');

  useEffect(() => {
    if (targetLessonId && targetLessonId !== selectedLessonId) {
      const targetLes = allLessons.find(l => l?.id === targetLessonId);
      if (targetLes && (!isStudent || !isLessonComingSoon(targetLes))) {
        setSelectedLessonId(targetLessonId);
      }
    }
  }, [targetLessonId, allLessons, isStudent]);
  const [activeTab, setActiveTab] = useState<'video' | 'quiz' | 'game' | 'activity'>('video');
  const [isMobileSelectorOpen, setIsMobileSelectorOpen] = useState(false);
  const [isPianoExpanded, setIsPianoExpanded] = useState(true);
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false);
  const [isPastorMsgOpen, setIsPastorMsgOpen] = useState(false);
  const [isStatusDetailsOpen, setIsStatusDetailsOpen] = useState(false);
  const [isAdInfoOpen, setIsAdInfoOpen] = useState(false);

  // Ad & Offering Modal States
  const [isOfferingModalOpen, setIsOfferingModalOpen] = useState(false);
  const [isAdModalOpen, setIsAdModalOpen] = useState(false);
  const [activeAdVideo, setActiveAdVideo] = useState<AdVideoItem | null>(null);
  const [shownAdIds, setShownAdIds] = useState<string[]>([]);
  const [adCounter, setAdCounter] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`teclado_ad_counter_${currentUser.id}`);
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });
  const [lessonsViewedCount, setLessonsViewedCount] = useState<number>(0);
  const [hasTriggeredCompletionAd, setHasTriggeredCompletionAd] = useState<boolean>(false);
  const [secondsUntilNextTimeAd, setSecondsUntilNextTimeAd] = useState<number | null>(null);

  // Auto sync selectedLessonId if current selected lesson was deleted, changed, or marked Coming Soon for students
  React.useEffect(() => {
    if (navigableLessons.length > 0) {
      const exists = navigableLessons.some(l => l && l.id === selectedLessonId);
      if (!exists) {
        setSelectedLessonId(navigableLessons[0].id);
      }
    } else if (allLessons.length > 0) {
      const exists = allLessons.some(l => l && l.id === selectedLessonId);
      if (!exists) {
        setSelectedLessonId(allLessons[0].id);
      }
    }
  }, [navigableLessons, allLessons, selectedLessonId]);

  // Per-lesson Password Lock state
  const [lessonPasswordInput, setLessonPasswordInput] = useState('');
  const [lessonPasswordError, setLessonPasswordError] = useState<string | null>(null);
  const [showLessonPassword, setShowLessonPassword] = useState(false);

  useEffect(() => {
    setLessonPasswordInput('');
    setLessonPasswordError(null);
    setShowLessonPassword(false);
  }, [selectedLessonId]);

  const selectedLesson = (navigableLessons.find(l => l && l.id === selectedLessonId) || navigableLessons[0] || allLessons[0]) || null;

  useEffect(() => {
    if (activeTab === 'quiz' && selectedLesson && !lessonRequiresQuiz(selectedLesson)) {
      setActiveTab('video');
    } else if (activeTab === 'game' && selectedLesson && !lessonHasGameTask(selectedLesson)) {
      setActiveTab('video');
    } else if (activeTab === 'activity' && selectedLesson && !selectedLesson.interactiveActivity?.enabled) {
      setActiveTab('video');
    }
  }, [activeTab, selectedLesson?.id, selectedLesson?.completionMode, selectedLesson?.gameTask?.enabled, selectedLesson?.gameTask?.url, selectedLesson?.interactiveActivity?.enabled]);

  if (!selectedLesson || allLessons.length === 0) {
    return (
      <div className="bg-white border border-sky-200 rounded-2xl sm:rounded-3xl p-6 sm:p-12 text-center space-y-3 max-w-xl mx-auto my-6 shadow-xs">
        <div className="w-12 h-12 bg-sky-100 text-sky-600 rounded-2xl flex items-center justify-center mx-auto border border-sky-200">
          <Church className="w-6 h-6" />
        </div>
        <h3 className="text-base sm:text-lg font-extrabold text-slate-900">Nenhuma aula cadastrada ainda</h3>
        <p className="text-xs text-slate-600">
          {currentUser.role === 'professor' 
            ? 'Adicione uma nova aula ou módulo no Estúdio do Professor para visualizá-la aqui.' 
            : 'Aguarde o professor disponibilizar as aulas ou contate o coordenador do curso.'}
        </p>
      </div>
    );
  }

  const allLessonsComingSoonForStudent = isStudent && allLessons.length > 0 && publishedLessons.length === 0;
  const earliestComingSoonDate = allLessons
    .filter(l => isLessonComingSoon(l) && l.comingSoonDate)
    .map(l => l.comingSoonDate!)
    .sort()[0];
  const earliestComingSoonDateFormatted = formatComingSoonDate(earliestComingSoonDate);

  const userProgress = currentUser?.progress || {};
  const currentLessonProgress = (selectedLesson?.id ? userProgress[selectedLesson.id] : null) || { watchedVideo: false, quizPassed: false, quizScore: 0, attempts: 0 };

  // Calculate course-wide Quiz evolution metrics (published lessons only)
  let quizAprovadosCount = 0;
  let quizReprovadosCount = 0;
  let quizAindaARealizarCount = 0;

  publishedLessons.forEach(l => {
    if (!l?.id || !lessonRequiresQuiz(l)) return;
    const prog = userProgress[l.id];
    if (!prog) {
      quizAindaARealizarCount += 1;
    } else if (prog.quizPassed) {
      quizAprovadosCount += 1;
    } else if (prog.attempts > 0 || (prog.quizScore !== undefined && prog.quizScore > 0)) {
      quizReprovadosCount += 1;
    } else {
      quizAindaARealizarCount += 1;
    }
  });

  // Helper to check if a lesson is unlocked
  const isLessonUnlocked = (lessonId: string) => {
    // Professors and Admins have full immediate unlock access to all lessons in student view
    if (currentUser?.role === 'professor' || currentUser?.role === 'admin') return true;

    const lessonIndex = allLessons.findIndex(l => l?.id === lessonId);
    const targetLesson = lessonIndex >= 0 ? allLessons[lessonIndex] : null;
    // Coming Soon lessons are always visibly locked for students
    if (isLessonComingSoon(targetLesson)) return false;

    // If pastor code is invalid, all materials are restricted
    if (!pastorCodeStatus.isValid && !activeCourse?.isFree) return false;

    if (lessonIndex <= 0) return true; // first lesson unlocked if pastor code active

    // Scan backwards to find the nearest published previous lesson so Coming Soon lessons never block progression
    let prevPublishedLesson: Lesson | null = null;
    for (let i = lessonIndex - 1; i >= 0; i--) {
      if (allLessons[i] && !isLessonComingSoon(allLessons[i])) {
        prevPublishedLesson = allLessons[i];
        break;
      }
    }
    if (!prevPublishedLesson?.id) return true;
    const prevProg = userProgress[prevPublishedLesson.id];
    return isLessonCompleted(prevPublishedLesson, prevProg);
  };

  // Helper to check if a specific lesson requires a password unlock from the student
  const isLessonPasswordPending = (lesson?: Lesson | null): boolean => {
    if (!lesson) return false;
    if (currentUser?.role !== 'aluno') return false;
    if (!lesson.passwordLockEnabled) return false;
    if (!lesson.unlockPassword || lesson.unlockPassword.trim().length === 0) return false;
    return !userProgress[lesson.id]?.passwordUnlocked;
  };

  // Helper to check if ads should be displayed
  const checkShouldShowAd = (): boolean => {
    // 1. Paid course? -> NO ADS EVER ("Aqueles cursos que são pagos não terão propaganda")
    if (!activeCourse?.isFree && (activeCourse?.price || 0) > 0) {
      return false;
    }
    // 2. Valid pastor token? -> NO ADS ("Aquele que não tem o token do pastor receberá anúncios")
    if (pastorCodeStatus.isValid) {
      return false;
    }
    // 3. Active offering exemption? -> NO ADS ("Aqueles que ofertarem terão... dias sem propaganda")
    if (currentUser.adFreeUntil && new Date(currentUser.adFreeUntil) > new Date()) {
      return false;
    }
    // 4. Ad system enabled?
    if (!adConfig || !adConfig.enabled) {
      return false;
    }
    // 5. Ad videos available?
    if (!adConfig.videos || adConfig.videos.length === 0) {
      return false;
    }
    return true;
  };

  // Dedicated core function to open/trigger an ad
  const triggerAd = (triggerType?: 'lessonCount' | 'timeBased' | 'afterLogin' | 'afterCourseCompletion' | 'afterQuiz' | 'afterLesson'): boolean => {
    if (!checkShouldShowAd()) return false;
    const allVideos = adConfig.videos || [];
    if (allVideos.length === 0) return false;

    // 1. Filter eligible videos for the current trigger type
    const activeTrigger = triggerType || 'lessonCount';
    const eligibleVideos = allVideos.filter(v => {
      // If allowedTriggers is not defined or is empty, it can be displayed on any trigger (backwards compatible)
      if (!v.allowedTriggers || v.allowedTriggers.length === 0) return true;
      return v.allowedTriggers.includes(activeTrigger);
    });

    if (eligibleVideos.length === 0) {
      console.log(`Nenhum anúncio qualificado para o gatilho: ${activeTrigger}`);
      return false;
    }

    // 2. Filter out already shown videos in the current instance to avoid repetitions
    const unshownVideos = eligibleVideos.filter(v => !shownAdIds.includes(v.id));

    let selectedVideo: AdVideoItem | null = null;
    const isRandom = adConfig.adOrderMode === 'random';

    if (unshownVideos.length > 0) {
      // Choose from unshown videos to prevent repeating
      selectedVideo = isRandom
        ? unshownVideos[Math.floor(Math.random() * unshownVideos.length)]
        : unshownVideos[0];
    } else {
      // All eligible videos have been shown. Reset history for these eligible videos, and pick from all eligible
      setShownAdIds(prev => prev.filter(id => !eligibleVideos.some(ev => ev.id === id)));
      selectedVideo = isRandom
        ? eligibleVideos[Math.floor(Math.random() * eligibleVideos.length)]
        : eligibleVideos[0];
    }

    if (!selectedVideo) return false;

    // 3. Update shown ads state and update global adCounter for legacy sequence tracking
    setShownAdIds(prev => {
      if (prev.includes(selectedVideo!.id)) return prev;
      return [...prev, selectedVideo!.id];
    });

    if (!isRandom) {
      setAdCounter(prev => {
        const nextVal = prev + 1;
        try {
          localStorage.setItem(`teclado_ad_counter_${currentUser.id}`, String(nextVal));
        } catch (e) {
          console.error(e);
        }
        return nextVal;
      });
    }

    setActiveAdVideo(selectedVideo);
    setIsAdModalOpen(true);

    // Track/Log this display impression in Firestore in real-time
    logAdEventInFirestore('impression', triggerType, currentUser.id, currentUser.name, currentUser.email);

    return true;
  };

  // 1. Time-Based Periodic Trigger Effect
  React.useEffect(() => {
    if (!adConfig?.enabled || !adConfig.triggerModes?.timeBasedEnabled) {
      setSecondsUntilNextTimeAd(null);
      return;
    }

    const intervalVal = adConfig.timeBasedIntervalValue || 3;
    const intervalUnit = adConfig.timeBasedIntervalUnit || 'minutes';

    // Convert value & unit to seconds
    let totalSeconds = intervalVal;
    if (intervalUnit === 'minutes') {
      totalSeconds = intervalVal * 60;
    } else if (intervalUnit === 'hours') {
      totalSeconds = intervalVal * 60 * 60;
    }

    setSecondsUntilNextTimeAd(totalSeconds);

    const timerId = setInterval(() => {
      setSecondsUntilNextTimeAd(prev => {
        if (prev === null) return totalSeconds;
        if (prev <= 1) {
          triggerAd('timeBased');
          return totalSeconds; // Reset
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [adConfig, adCounter, currentUser.adFreeUntil, pastorCodeStatus.isValid, activeCourse?.isFree]);

  // 2. After Login Trigger Effect (one-time on mount per session)
  React.useEffect(() => {
    if (adConfig?.enabled && adConfig.triggerModes?.afterLoginEnabled) {
      const alreadyShown = sessionStorage.getItem(`ad_shown_login_${currentUser.id}`);
      if (!alreadyShown) {
        const timer = setTimeout(() => {
          const shown = triggerAd('afterLogin');
          if (shown) {
            sessionStorage.setItem(`ad_shown_login_${currentUser.id}`, 'true');
          }
        }, 1500);
        return () => clearTimeout(timer);
      }
    }
  }, [adConfig, currentUser.id]);

  const handleSelectLesson = (lessonId: string) => {
    if (isLessonUnlocked(lessonId)) {
      setSelectedLessonId(lessonId);
      setActiveTab('video');

      // Check for lesson count trigger
      const isCountTriggerActive = adConfig?.triggerModes?.lessonCountEnabled ?? true;
      if (isCountTriggerActive && adConfig?.enabled) {
        const freq = adConfig.frequencyLessons || 1;
        setLessonsViewedCount(prev => {
          const nextVal = prev + 1;
          if (nextVal >= freq) {
            triggerAd('lessonCount');
            return 0; // Reset counter
          }
          return nextVal;
        });
      }

      const el = document.getElementById('lesson-player-container');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleMarkVideoWatched = () => {
    if (!selectedLesson?.id) return;
    const mode = getLessonCompletionMode(selectedLesson);
    onUpdateProgress(selectedLesson.id, {
      watchedVideo: true,
      ...(mode === 'video_only' ? { completedAt: new Date().toISOString() } : {})
    });

    // Trigger ad if afterLesson trigger is enabled in config
    if (adConfig?.enabled && adConfig.triggerModes?.afterLessonEnabled) {
      setTimeout(() => {
        triggerAd('afterLesson');
      }, 800);
    }
  };

  const handleAutoMarkVideoWatched = () => {
    if (!selectedLesson?.id || currentLessonProgress.watchedVideo) return;
    const mode = getLessonCompletionMode(selectedLesson);
    onUpdateProgress(selectedLesson.id, {
      watchedVideo: true,
      ...(mode === 'video_only' ? { completedAt: new Date().toISOString() } : {})
    });
  };

  const handleMarkLessonCompletedManual = () => {
    if (!selectedLesson?.id) return;
    onUpdateProgress(selectedLesson.id, {
      manualCompleted: true,
      completedAt: new Date().toISOString()
    });

    if (adConfig?.enabled && adConfig.triggerModes?.afterLessonEnabled) {
      setTimeout(() => {
        triggerAd('afterLesson');
      }, 800);
    }
  };

  const handleQuizCompleted = (scorePercentage: number) => {
    if (!selectedLesson?.id) return;
    const requiredScore = selectedLesson.passingScorePercentage ?? 70;
    const isPassed = scorePercentage >= requiredScore;
    onUpdateProgress(selectedLesson.id, {
      quizPassed: isPassed,
      quizScore: scorePercentage,
      attempts: (currentLessonProgress.attempts || 0) + 1,
      completedAt: isPassed ? new Date().toISOString() : undefined
    });

    // Check quiz trigger
    if (adConfig?.enabled && adConfig.triggerModes?.afterQuizEnabled) {
      setTimeout(() => {
        triggerAd('afterQuiz');
      }, 800);
    }
  };

  const handleInteractiveActivityCompleted = () => {
    if (!selectedLesson?.id) return;
    onUpdateProgress(selectedLesson.id, {
      interactiveActivityPassed: true
    });
  };

  const handleToggleGameCompleted = () => {
    if (!selectedLesson?.id) return;
    onUpdateProgress(selectedLesson.id, {
      gameCompleted: !currentLessonProgress.gameCompleted
    });
  };

  // Find prev & next lesson (skip Coming Soon lessons for students)
  const navList = navigableLessons.length > 0 ? navigableLessons : allLessons;
  const currentIdx = Math.max(0, navList.findIndex(l => l?.id === selectedLesson.id));
  const prevLesson = currentIdx > 0 ? navList[currentIdx - 1] : null;
  const nextLesson = currentIdx >= 0 && currentIdx < navList.length - 1 ? navList[currentIdx + 1] : null;

  const isPrevUnlocked = prevLesson ? isLessonUnlocked(prevLesson.id) : false;
  const isNextUnlocked = nextLesson ? isLessonUnlocked(nextLesson.id) : false;

  const totalCompleted = publishedLessons.filter(l => l?.id && isLessonCompleted(l, userProgress[l.id])).length;
  const progressPercentage = publishedLessons.length > 0 ? Math.round((totalCompleted / publishedLessons.length) * 100) : 0;
  const certState = useMemo(
    () => getCertificateMilestoneState(publishedLessons, userProgress),
    [publishedLessons, userProgress]
  );

  // 3. After Course Completion Trigger Effect
  React.useEffect(() => {
    if (progressPercentage === 100 && !hasTriggeredCompletionAd) {
      if (adConfig?.enabled && adConfig.triggerModes?.afterCourseCompletionEnabled) {
        triggerAd('afterCourseCompletion');
      }
      setHasTriggeredCompletionAd(true);
    } else if (progressPercentage < 100) {
      setHasTriggeredCompletionAd(false);
    }
  }, [progressPercentage, adConfig, hasTriggeredCompletionAd]);

  // Ad Progress Bar Helper Computations
  const isStudentExemptFromAds = useMemo(() => {
    // 1. Paid course? -> NO ADS EVER
    if (!activeCourse?.isFree && (activeCourse?.price || 0) > 0) return true;
    // 2. Valid pastor token? -> NO ADS
    if (pastorCodeStatus.isValid) return true;
    // 3. Active offering exemption? -> NO ADS
    if (currentUser.adFreeUntil && new Date(currentUser.adFreeUntil) > new Date()) return true;
    // 4. Ad system enabled?
    if (!adConfig || !adConfig.enabled) return true;
    // 5. Ad videos available?
    if (!adConfig.videos || adConfig.videos.length === 0) return true;
    return false;
  }, [activeCourse, pastorCodeStatus.isValid, currentUser.adFreeUntil, adConfig]);

  const maxSecondsForTimeBased = useMemo(() => {
    if (!adConfig) return 180;
    const intervalVal = adConfig.timeBasedIntervalValue || 3;
    const intervalUnit = adConfig.timeBasedIntervalUnit || 'minutes';
    if (intervalUnit === 'seconds') return intervalVal;
    if (intervalUnit === 'minutes') return intervalVal * 60;
    return intervalVal * 60 * 60;
  }, [adConfig]);

  const formatCountdownTime = (sec: number): string => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Active module and its individual color palette
  const currentModule = availableCourses.find(m => {
    if (m.lessons?.some(l => l.id === selectedLesson?.id)) return true;
    if (m.subModules?.some(sm => sm.lessons?.some(l => l.id === selectedLesson?.id))) return true;
    return false;
  }) || availableCourses[0] || modules[0];
  const currentTheme = getCourseTheme(appThemes?.studentThemeId || currentModule?.colorPaletteId || 'nordic_slate');

  return (
    <div className="space-y-2.5 sm:space-y-5 pb-16 lg:pb-10">
      {/* Mobile Lesson Selector Drawer */}
      <MobileLessonSelector
        isOpen={isMobileSelectorOpen}
        onClose={() => setIsMobileSelectorOpen(false)}
        modules={availableCourses}
        selectedLessonId={selectedLessonId}
        onSelectLesson={handleSelectLesson}
        isLessonUnlocked={isLessonUnlocked}
        userProgress={userProgress}
        studentThemeId={appThemes?.studentThemeId}
        isStudentRole={currentUser.role === 'aluno'}
      />

      {/* Top Welcome Banner — shown only when student is linked to a pastor */}
      {Boolean(currentUser.affiliatedPastorId) && (
      <div className="rounded-xl sm:rounded-3xl px-3 py-2 sm:p-5 bg-sky-50 text-slate-900 border border-sky-200 shadow-xs relative overflow-hidden">
        <div className="hidden sm:block absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-10 -translate-y-10 text-sky-300">
          <Church className="w-64 h-64" />
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="space-y-0.5 min-w-0">
              <div className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-700 uppercase tracking-wider">
                <Church className="w-3.5 h-3.5" />
                <span>Escola de Música no Louvor da Igreja</span>
              </div>
              <h1 className="text-sm sm:text-xl font-extrabold tracking-tight text-sky-950 truncate">
                Paz do Senhor, {currentUser.name.split(' ')[0]}<span className="hidden sm:inline">{currentUser.name.slice(currentUser.name.split(' ')[0].length)}</span>!
              </h1>
              <p className="hidden sm:block text-xs text-slate-600 font-medium truncate">
                {availableCourses.length === 1 ? (activeCourse?.title || '') : `${availableCourses.length} cursos disponíveis · ${progressPercentage}% concluído`}
              </p>
            </div>

            <button
              type="button"
              id="btn-toggle-pastor-message"
              onClick={() => setIsPastorMsgOpen(prev => !prev)}
              className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-sky-200 text-[11px] font-bold text-sky-800 shrink-0 whitespace-nowrap cursor-pointer active:scale-95"
              aria-expanded={isPastorMsgOpen}
            >
              <Church className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Pastor</span>
              {isPastorMsgOpen ? <ChevronUp className="w-3 h-3 shrink-0" /> : <ChevronDown className="w-3 h-3 shrink-0" />}
            </button>
          </div>

          {((!pastorCodeStatus.isValid && !adConfig?.disableContributionMessages) || availableCourses.length > 1) && (
            <div className="flex items-center gap-2 relative z-20 shrink-0">
              {!pastorCodeStatus.isValid && !adConfig?.disableContributionMessages && (
                <button
                  id="btn-banner-offering"
                  onClick={() => setIsOfferingModalOpen(true)}
                  className="px-3 py-1.5 sm:px-4 sm:py-2 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-[11px] sm:text-xs rounded-lg sm:rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                >
                  <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">Ofertar</span>
                  <span className="hidden sm:inline">Ofertar / Sem Anúncios</span>
                </button>
              )}

              {availableCourses.length > 1 && (
                <div className="flex-1 sm:flex-initial flex flex-col gap-0.5 min-w-0 sm:min-w-[200px]">
                  <label className="hidden sm:block text-[10px] font-black uppercase text-sky-900 tracking-wider">Seus Cursos ({availableCourses.length})</label>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="w-full bg-white text-slate-800 border border-sky-200 font-bold text-[11px] sm:text-xs py-1.5 px-2.5 sm:py-2 sm:px-3 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
                  >
                    {availableCourses.map(c => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Pastoral Encouragement Message — hidden on mobile unless toggled, visible on sm+ */}
        <div className={`relative z-10 ${isPastorMsgOpen ? 'block mt-2 pt-2 border-t border-sky-200/80' : 'hidden'} sm:block sm:mt-2.5 sm:pt-2 sm:border-t sm:border-sky-200/80`}>
          <div className="hidden sm:flex items-center gap-2 text-xs font-extrabold text-sky-900 mb-1">
            <Church className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>{pastorMessage ? 'Mensagem do seu Pastor' : 'Mensagem Pastoral'}</span>
          </div>
          {pastorMessage ? (
            <ExpandableText
              text={`"${pastorMessage}"`}
              collapsedLines={2}
              className="text-xs text-slate-800 italic font-medium leading-relaxed"
            />
          ) : (
            <ExpandableText
              text="Você ainda não está afiliado a um pastor. Peça ao seu pastor para vinculá-lo no painel dele para receber mensagens exclusivas."
              collapsedLines={2}
              className="text-xs text-slate-600 font-medium leading-relaxed"
            />
          )}
        </div>
      </div>
      )}

      {/* Certificate Unlock Celebration Banner (full course OR certificate milestone) */}
      {publishedLessons.length > 0 && certState.isCertificateUnlocked && (
        <div className="bg-emerald-50 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-slate-900 shadow-xs border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 animate-in zoom-in-95 duration-300">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="p-2.5 sm:p-3 bg-emerald-100 text-emerald-700 rounded-xl shrink-0 border border-emerald-200">
              <Award className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-sm sm:text-lg tracking-tight text-sky-950">
                {certState.hasCertificateMilestone ? 'Certificado liberado!' : 'Curso 100% concluído!'}
              </h3>
              <p className="text-xs text-slate-700 font-medium mt-0.5">
                {certState.hasCertificateMilestone && certState.lessonsAfterMilestoneCount > 0
                  ? `Você concluiu até “${certState.milestoneLesson?.title}”. Emita seu certificado e continue aproveitando ${certState.lessonsAfterMilestoneCount === 1 ? 'a aula extra abaixo' : `as ${certState.lessonsAfterMilestoneCount} aulas extras abaixo`}!`
                  : certState.hasCertificateMilestone
                  ? `Você concluiu ${certState.requiredLessons.length} ${certState.requiredLessons.length === 1 ? 'aula' : 'aulas'} até o marco de certificação. Seu certificado está pronto.`
                  : `${publishedLessons.length} ${publishedLessons.length === 1 ? 'aula concluída' : 'aulas concluídas'}. Seu certificado está pronto.`}
              </p>
            </div>
          </div>

          <button
            id="btn-banner-emit-certificate"
            onClick={() => setIsCertificateModalOpen(true)}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-xs transition-all active:scale-95 shrink-0 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Award className="w-4 h-4" />
            <span>Emitir Certificado</span>
          </button>
        </div>
      )}

      {/* Platform Access Pending Warning Banner */}
      {!pastorCodeStatus.isValid && (
        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2.5 min-w-0">
            <KeyRound className="w-5 h-5 text-sky-600 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                Acesso pendente de liberação pastoral
              </h3>
              <p className="hidden sm:block text-xs text-slate-600 mt-0.5">
                Peça ao pastor da sua congregação para liberar seu acesso no painel pastoral.
              </p>
            </div>
          </div>

          <button
            id="btn-banner-enter-pastor-code"
            onClick={onOpenCodeModal}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <KeyRound className="w-4 h-4" />
            <span>Verificar Acesso</span>
          </button>
        </div>
      )}

      {/* Main Layout: Flex Col on Mobile (Player First!), Grid on Desktop */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-2.5 sm:gap-6">
        {/* Selected Lesson Player & Workspace (ORDER 1 on mobile so video is on top!) */}
        <div id="lesson-player-container" className="order-1 lg:order-2 lg:col-span-8 space-y-2.5 sm:space-y-5 min-w-0">
          {allLessonsComingSoonForStudent ? (
            <div className="bg-white border border-sky-200 rounded-2xl sm:rounded-3xl p-6 sm:p-10 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto border border-sky-200">
                <Clock className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">Aulas em breve</h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                {earliestComingSoonDateFormatted
                  ? `As aulas deste curso estão sendo preparadas. Primeira liberação prevista para ${earliestComingSoonDateFormatted}.`
                  : 'As aulas deste curso estão sendo preparadas e serão liberadas em breve.'}
              </p>
            </div>
          ) : (
          <div className="bg-white border border-slate-200 rounded-xl sm:rounded-3xl p-2.5 sm:p-5 shadow-xs space-y-2 sm:space-y-4">
            
            {/* Teacher/Admin Preview Notice when inspecting a Coming Soon lesson */}
            {!isStudent && isLessonComingSoon(selectedLesson) && (
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-bold">
                <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="min-w-0">
                  Prévia: esta aula está <strong>Em Breve</strong> para os alunos
                  {formatComingSoonDate(selectedLesson.comingSoonDate) ? ` (prev. ${formatComingSoonDate(selectedLesson.comingSoonDate)})` : ''}.
                </span>
              </div>
            )}

            {/* Lesson Title & Header */}
            <div className="space-y-1.5 sm:space-y-2.5">
              <div className="min-w-0">
                <p className="hidden sm:block text-xs text-slate-500 font-semibold truncate mb-0.5">
                  {currentModule?.title || 'Curso'} · <span className="tabular-nums">{selectedLesson.durationMinutes} min</span>
                </p>
                <h2 className="text-sm sm:text-2xl font-extrabold text-slate-900 leading-snug break-words">
                  {selectedLesson.title}
                </h2>
                {((selectedLesson.customBadges && selectedLesson.customBadges.length > 0) || selectedLesson.isCertificateMilestone) && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {(selectedLesson.customBadges || []).map((badge) => {
                      const bg = sanitizeBadgeHexColor(badge.color);
                      const fg = getReadableBadgeTextColor(bg);
                      return (
                        <span
                          key={badge.id}
                          style={{ backgroundColor: bg, color: fg }}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-extrabold tracking-wide whitespace-nowrap shrink-0 shadow-xs"
                        >
                          {badge.text}
                        </span>
                      );
                    })}
                    {selectedLesson.isCertificateMilestone && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap shrink-0">
                        <Award className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>Certificado</span>
                      </span>
                    )}
                  </div>
                )}
                {selectedLesson.subtitle && (
                  <ExpandableText
                    text={selectedLesson.subtitle}
                    collapsedLines={1}
                    className="hidden sm:block text-xs sm:text-sm text-slate-600 mt-1 font-medium leading-relaxed"
                  />
                )}
              </div>

              {/* Compact Lesson Status & Collapsible Checklist */}
              {(() => {
                const isUnlocked = isLessonUnlocked(selectedLesson.id);
                const completionMode = getLessonCompletionMode(selectedLesson);
                const requiresQuiz = lessonRequiresQuiz(selectedLesson);
                const requiredScore = selectedLesson.passingScorePercentage ?? 70;
                const passwordPending = isLessonPasswordPending(selectedLesson);
                const statusInfo = getLessonStatusInfo(
                  isUnlocked,
                  currentLessonProgress,
                  requiredScore,
                  passwordPending,
                  completionMode,
                  selectedLesson
                );
                const videoDone = currentLessonProgress.watchedVideo;
                const manualDone = Boolean(currentLessonProgress.manualCompleted);
                const quizPassed = currentLessonProgress.quizPassed;
                const quizScore = currentLessonProgress.quizScore;
                const quizAttempted = (currentLessonProgress.attempts && currentLessonProgress.attempts > 0) || (quizScore !== undefined && quizScore !== null && quizScore > 0);
                const quizFailed = quizAttempted && !quizPassed;

                // Minimal mode: when a free lesson is unlocked and not yet completed, show nothing above the video
                if (completionMode === 'free' && isUnlocked && !passwordPending && !manualDone) {
                  return null;
                }

                return (
                  <div className="pt-1.5 sm:pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        {statusInfo.shortLabel && (
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 whitespace-nowrap ${statusInfo.badgeBg} ${statusInfo.badgeText} ${statusInfo.badgeBorder}`}>
                            {statusInfo.iconType === 'check' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                            {statusInfo.iconType === 'x' && <XCircle className="w-3.5 h-3.5 text-slate-600 shrink-0" />}
                            {statusInfo.iconType === 'clock' && <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                            {statusInfo.iconType === 'play' && <PlayCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                            {statusInfo.iconType === 'lock' && <Lock className={`w-3.5 h-3.5 shrink-0 ${passwordPending ? 'text-sky-600' : 'text-slate-400'}`} />}
                            <span>{statusInfo.shortLabel}</span>
                          </span>
                        )}
                        {statusInfo.description && (
                          <span className="hidden sm:inline text-xs text-slate-600 font-medium truncate">
                            {statusInfo.description}
                          </span>
                        )}
                      </div>

                      {completionMode !== 'free' && (
                        <button
                          type="button"
                          id="btn-toggle-status-details"
                          onClick={() => setIsStatusDetailsOpen(prev => !prev)}
                          className="sm:hidden min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold text-sky-700 bg-sky-50 border border-sky-200 inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
                        >
                          <span>{isStatusDetailsOpen ? 'Ocultar' : 'Detalhes'}</span>
                          {isStatusDetailsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>

                    {/* Dynamic Checklist Indicator — hidden for free lessons, collapsible on mobile */}
                    {completionMode !== 'free' && (
                      <div className={`${isStatusDetailsOpen ? 'block' : 'hidden'} sm:block space-y-2`}>
                        {statusInfo.description && (
                          <p className="sm:hidden text-xs text-slate-600 font-medium leading-snug">
                            {statusInfo.description}
                          </p>
                        )}

                        {(() => {
                          const hasGame = lessonHasGameTask(selectedLesson);
                          const gameDone = Boolean(currentLessonProgress.gameCompleted);
                          const stepCount = 1 + (requiresQuiz ? 1 : 0) + (hasGame ? 1 : 0);
                          const gridColsClass = stepCount === 3 ? 'sm:grid-cols-3' : stepCount === 2 ? 'sm:grid-cols-2' : '';

                          return (
                            <div className={`grid grid-cols-1 ${gridColsClass} gap-2`}>
                              {/* Step 1: Video */}
                              <div className={`px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs border ${
                                videoDone ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-700'
                              }`}>
                                <div className="flex items-center gap-2 min-w-0">
                                  {videoDone ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                                  )}
                                  <span className="font-semibold truncate">{stepCount > 1 ? '1. Vídeo' : 'Vídeo (sem quiz)'}</span>
                                </div>
                                <span className="text-[11px] font-bold whitespace-nowrap shrink-0">
                                  {videoDone ? 'OK' : 'Pendente'}
                                </span>
                              </div>

                              {/* Step 2: Quiz */}
                              {requiresQuiz && (
                                <div className={`px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs border ${
                                  quizPassed
                                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                                    : quizFailed
                                    ? 'bg-sky-50/70 border-sky-200 text-sky-900'
                                    : 'bg-slate-50 border-slate-200 text-slate-700'
                                }`}>
                                  <div className="flex items-center gap-2 min-w-0">
                                    {quizPassed ? (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    ) : quizFailed ? (
                                      <XCircle className="w-4 h-4 text-slate-600 shrink-0" />
                                    ) : (
                                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                                    )}
                                    <span className="font-semibold truncate">2. Quiz (mín. {requiredScore}%)</span>
                                  </div>
                                  <span className="text-[11px] font-bold whitespace-nowrap shrink-0 tabular-nums">
                                    {quizPassed ? `${quizScore}%` : quizFailed ? `${quizScore}% · Refazer` : 'Pendente'}
                                  </span>
                                </div>
                              )}

                              {/* Step 3 (or 2 when no Quiz): Joguinho */}
                              {hasGame && (
                                <div className={`px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs border ${
                                  gameDone ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-700'
                                }`}>
                                  <div className="flex items-center gap-2 min-w-0">
                                    {gameDone ? (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    ) : (
                                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                                    )}
                                    <span className="font-semibold truncate">{requiresQuiz ? '3. Joguinho' : '2. Joguinho'}</span>
                                  </div>
                                  <span className="text-[11px] font-bold whitespace-nowrap shrink-0">
                                    {gameDone ? 'Jogado' : 'Pendente'}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {(() => {
              const needsPlatformRelease = currentUser.role === 'aluno' && !pastorCodeStatus.isValid && !activeCourse?.isFree;
              const isSelectedLessonPasswordLocked = !needsPlatformRelease && isLessonPasswordPending(selectedLesson);

              if (isSelectedLessonPasswordLocked) {
                const handleUnlockLessonSubmit = (e: React.FormEvent) => {
                  e.preventDefault();
                  const expected = (selectedLesson.unlockPassword || '').trim();
                  const typed = lessonPasswordInput.trim();
                  if (!typed) {
                    setLessonPasswordError('Digite a senha para desbloquear esta aula.');
                    return;
                  }
                  if (typed === expected) {
                    setLessonPasswordError(null);
                    setLessonPasswordInput('');
                    onUpdateProgress(selectedLesson.id, { passwordUnlocked: true });
                  } else {
                    setLessonPasswordError('Senha incorreta. Conclua a atividade anterior no aplicativo parceiro para obter a senha correta.');
                  }
                };

                return (
                  <div className="bg-sky-50 border-2 border-sky-200 rounded-3xl p-6 sm:p-10 text-center space-y-5 animate-in fade-in">
                    <div className="w-16 h-16 rounded-3xl bg-white border border-sky-200 text-sky-600 flex items-center justify-center mx-auto shadow-xs">
                      <Lock className="w-8 h-8" />
                    </div>

                    <div className="max-w-md mx-auto space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-extrabold uppercase tracking-wider">
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Aula Protegida por Senha</span>
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900">
                        Desbloquear Aula para Assistir
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                        Esta aula exige uma senha de liberação. Conclua a atividade anterior para receber a senha e digite-a abaixo para acessar o vídeo, materiais e quiz.
                      </p>
                    </div>

                    <form onSubmit={handleUnlockLessonSubmit} className="max-w-sm mx-auto space-y-3 text-left">
                      <div className="space-y-1.5">
                        <label htmlFor="input-student-lesson-password" className="text-xs font-bold text-slate-700 block">
                          Senha de Liberação
                        </label>
                        <div className="relative">
                          <input
                            id="input-student-lesson-password"
                            type={showLessonPassword ? 'text' : 'password'}
                            value={lessonPasswordInput}
                            onChange={e => {
                              setLessonPasswordInput(e.target.value);
                              if (lessonPasswordError) setLessonPasswordError(null);
                            }}
                            placeholder="Digite a senha recebida..."
                            autoComplete="off"
                            className="w-full bg-white border border-sky-300 rounded-xl pl-4 pr-11 py-3 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                          />
                          <button
                            type="button"
                            onClick={() => setShowLessonPassword(prev => !prev)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-600 p-1 cursor-pointer"
                            aria-label={showLessonPassword ? 'Ocultar senha' : 'Mostrar senha'}
                          >
                            {showLessonPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {lessonPasswordError && (
                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold">
                          {lessonPasswordError}
                        </div>
                      )}

                      <button
                        id="btn-unlock-lesson-password"
                        type="submit"
                        className="w-full py-3 px-5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap"
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>Desbloquear Aula</span>
                      </button>
                    </form>
                  </div>
                );
              }

              return (
                <>
                  {/* Sub-tabs: Video, Quiz */}
                  <HorizontalScrollContainer
                    ariaLabel="Abas da aula"
                    className="border-b border-slate-200 pb-1"
                    scrollClassName="flex flex-nowrap w-full max-w-full whitespace-nowrap"
                    barContainerClassName="px-1"
                    variant="compact"
                  >
                    <button
                      id="btn-tab-video"
                      onClick={() => setActiveTab('video')}
                      className={`min-h-[40px] px-3 sm:px-4 py-2 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
                        activeTab === 'video'
                          ? `${currentTheme.tabActiveBorder} ${currentTheme.tabActiveText} ${currentTheme.tabActiveBg}`
                          : 'border-transparent text-slate-600 hover:text-slate-900 font-semibold'
                      }`}
                    >
                      <PlayCircle className="w-4 h-4 shrink-0" />
                      <span>Vídeo</span>
                      {currentLessonProgress.watchedVideo && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </button>

                    {lessonRequiresQuiz(selectedLesson) && (
                      <button
                        id="btn-tab-quiz"
                        onClick={() => setActiveTab('quiz')}
                        className={`min-h-[40px] px-3 sm:px-4 py-2 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
                          activeTab === 'quiz'
                            ? `${currentTheme.tabActiveBorder} ${currentTheme.tabActiveText} ${currentTheme.tabActiveBg}`
                            : 'border-transparent text-slate-600 hover:text-slate-900 font-semibold'
                        }`}
                      >
                        <Award className="w-4 h-4 shrink-0" />
                        <span>Quiz</span>
                        {currentLessonProgress.quizPassed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : ((currentLessonProgress.attempts && currentLessonProgress.attempts > 0) || (currentLessonProgress.quizScore !== undefined && currentLessonProgress.quizScore > 0)) ? (
                          <XCircle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        ) : null}
                      </button>
                    )}

                    {lessonHasGameTask(selectedLesson) && (
                      <button
                        id="btn-tab-game"
                        onClick={() => setActiveTab('game')}
                        className={`min-h-[40px] px-3 sm:px-4 py-2 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
                          activeTab === 'game'
                            ? `${currentTheme.tabActiveBorder} ${currentTheme.tabActiveText} ${currentTheme.tabActiveBg}`
                            : 'border-transparent text-slate-600 hover:text-slate-900 font-semibold'
                        }`}
                      >
                        <Gamepad2 className="w-4 h-4 shrink-0" />
                        <span>Joguinho</span>
                        {currentLessonProgress.gameCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      </button>
                    )}

                    {selectedLesson?.interactiveActivity?.enabled && (
                      <button
                        id="btn-tab-activity"
                        onClick={() => setActiveTab('activity')}
                        className={`min-h-[40px] px-3 sm:px-4 py-2 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
                          activeTab === 'activity'
                            ? `${currentTheme.tabActiveBorder} ${currentTheme.tabActiveText} ${currentTheme.tabActiveBg}`
                            : 'border-transparent text-slate-600 hover:text-slate-900 font-semibold'
                        }`}
                      >
                        <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
                        <span>Atividade</span>
                        {currentLessonProgress.interactiveActivityPassed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      </button>
                    )}
                  </HorizontalScrollContainer>

                  {/* TAB CONTENT 1: VIDEO WITH INTERACTIVE PIANO */}
                  {activeTab === 'video' && (
                    <div className="space-y-2.5 sm:space-y-4 animate-in fade-in">
                      {/* Embedded YouTube Player or Blocking Card */}
                      {needsPlatformRelease ? (
                        <div className="relative aspect-video bg-sky-50 rounded-2xl overflow-hidden shadow-xs border-2 border-sky-200 p-6 sm:p-8 flex flex-col items-center justify-center text-center text-slate-900 space-y-4">
                          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(2,132,199,0.08),transparent_70%)] pointer-events-none" />
                          
                          <div className="p-4 bg-sky-100 text-sky-600 rounded-3xl border border-sky-200 shadow-inner">
                            <Lock className="w-10 h-10" />
                          </div>

                          <div className="max-w-md space-y-2 relative z-10">
                            <span className="bg-sky-100 text-sky-800 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider border border-sky-200">
                              Acesso Pendente • Liberação à Plataforma
                            </span>
                            <h3 className="text-lg sm:text-xl font-black text-slate-900">
                              Liberação do Curso Aguardando Aprovação
                            </h3>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              Seu pastor ou coordenador de música pode aprovar o seu cadastro no painel de administração da igreja a qualquer momento.
                            </p>
                          </div>

                          <button
                            id="btn-inline-verify-status"
                            onClick={onOpenCodeModal}
                            className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center gap-2 relative z-10 cursor-pointer"
                          >
                            <KeyRound className="w-4 h-4" />
                            <span>Verificar Status de Liberação</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2 sm:space-y-3">
                          {/* Protected Custom YouTube Player (no external links, title, channel, or suggestions) */}
                          {(() => {
                            const videoId = extractYouTubeVideoId(selectedLesson.youtubeVideoId || selectedLesson.youtubeUrl);
                            if (videoId) {
                              return (
                                <ProtectedVideoPlayer
                                  videoId={videoId}
                                  ariaLabel={selectedLesson.title}
                                  watchThreshold={0.9}
                                  onWatchThresholdReached={handleAutoMarkVideoWatched}
                                />
                              );
                            }
                            return (
                              <div className="relative aspect-video bg-sky-50 rounded-xl sm:rounded-3xl overflow-hidden shadow-xs border-2 border-sky-200 flex flex-col items-center justify-center text-slate-700 p-6 text-center space-y-2">
                                <PlayCircle className="w-12 h-12 text-sky-600" />
                                <p className="text-sm font-bold text-slate-900">Vídeo não configurado para esta aula</p>
                                <p className="text-xs text-slate-600">O conteúdo de texto, cifras e materiais continuam disponíveis abaixo.</p>
                              </div>
                            );
                          })()}

                          {/* Interactive Piano Directly Under Video (open by default, collapsible) */}
                          {isPianoExpanded ? (
                            <div className="animate-in fade-in duration-200">
                              <InteractivePiano onCollapse={() => setIsPianoExpanded(false)} />
                            </div>
                          ) : (
                            <button
                              id="btn-toggle-piano-under-video"
                              onClick={() => setIsPianoExpanded(true)}
                              className="w-full min-h-[40px] px-3 py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                              <span>Teclado Prático · Abrir</span>
                            </button>
                          )}

                          {/* Compact Ad Progress / Exemption Row — placed below keyboard */}
                          <div className="pt-1 border-t border-slate-100 text-xs">
                            {isStudentExemptFromAds ? (
                              (() => {
                                const exemptLabel = pastorCodeStatus.isValid
                                  ? ''
                                  : currentUser.adFreeUntil && new Date(currentUser.adFreeUntil) > new Date()
                                  ? `Sem anúncios até ${new Date(currentUser.adFreeUntil).toLocaleDateString('pt-BR')}`
                                  : !activeCourse?.isFree && (activeCourse?.price || 0) > 0
                                  ? 'Curso sem anúncios'
                                  : 'Mensagens de apoio desativadas';
                                const showContribute = !adConfig?.disableContributionMessages;
                                if (!exemptLabel && !showContribute) return null;
                                return (
                                  <div className={`flex items-center gap-2 py-1 flex-wrap ${exemptLabel ? 'justify-between' : 'justify-end'}`}>
                                    {exemptLabel && (
                                      <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold text-[11px] min-w-0">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                        <span className="truncate">{exemptLabel}</span>
                                      </span>
                                    )}
                                    {showContribute && (
                                      <button
                                        onClick={() => setIsOfferingModalOpen(true)}
                                        className="px-2.5 min-h-[34px] py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-bold text-[11px] rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                                      >
                                        <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
                                        <span>Contribuir</span>
                                      </button>
                                    )}
                                  </div>
                                );
                              })()
                            ) : (
                              <div className="space-y-1.5 py-0.5">
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setIsAdInfoOpen(prev => !prev)}
                                    className="flex items-center gap-1.5 text-slate-600 font-bold text-[11px] min-h-[34px] cursor-pointer"
                                  >
                                    <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                    <span className="truncate">{adConfig?.disableContributionMessages ? 'Info da aula' : 'Mensagens de apoio'}</span>
                                    {isAdInfoOpen ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
                                  </button>

                                  {!adConfig?.disableContributionMessages && (
                                    <button
                                      onClick={() => setIsOfferingModalOpen(true)}
                                      className="px-2.5 min-h-[34px] py-1 bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                                    >
                                      <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
                                      <span>Contribuir</span>
                                    </button>
                                  )}
                                </div>

                                {isAdInfoOpen && (
                                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-600">
                                    {adConfig?.triggerModes?.timeBasedEnabled && secondsUntilNextTimeAd !== null && (
                                      <span className="inline-flex items-center gap-1.5 font-semibold bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 tabular-nums">
                                        Próximo: <strong className="text-sky-700">{formatCountdownTime(secondsUntilNextTimeAd)}</strong>
                                      </span>
                                    )}
                                    {adConfig?.triggerModes?.lessonCountEnabled && (
                                      <span className="inline-flex items-center gap-1.5 font-semibold bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                                        {((adConfig.frequencyLessons || 1) - lessonsViewedCount) <= 1
                                          ? 'Vídeo de apoio na próxima'
                                          : `Apoio em ${((adConfig.frequencyLessons || 1) - lessonsViewedCount)} aulas`}
                                      </span>
                                    )}
                                    {adConfig?.triggerModes?.afterQuizEnabled && (
                                      <span className="font-semibold bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">Após o Quiz</span>
                                    )}
                                    {adConfig?.triggerModes?.afterLessonEnabled && (
                                      <span className="font-semibold bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">Ao concluir aula</span>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Video Lesson Description Box (Collapsible) */}
                      {selectedLesson.description && (
                        <ExpandableSection
                          title="Sobre esta Videoaula"
                          summary={selectedLesson.description}
                          icon={<BookOpen className="w-4 h-4 text-sky-600" />}
                          defaultOpen={false}
                          expandLabel="Ver descrição"
                          collapseLabel="Recolher"
                        >
                          <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-medium pt-2 break-words">
                            {selectedLesson.description}
                          </p>
                        </ExpandableSection>
                      )}

                      {/* Mark as Watched / Complete Lesson & Status */}
                      {(() => {
                        const mode = getLessonCompletionMode(selectedLesson);
                        const isManualDone = Boolean(currentLessonProgress.manualCompleted);
                        const activityReq = Boolean(selectedLesson?.interactiveActivity?.enabled && selectedLesson?.interactiveActivity?.requiredToPass);

                        const hasGame = lessonHasGameTask(selectedLesson);
                        const gamePending = hasGame && !currentLessonProgress.gameCompleted;
                        const statusHelperText = mode === 'free'
                          ? (isManualDone
                              ? (activityReq && !currentLessonProgress.interactiveActivityPassed
                                  ? 'Concluída! Finalize a atividade no teclado para avançar.'
                                  : gamePending
                                  ? 'Concluída! Agora abra a aba Joguinho e marque como jogado.'
                                  : 'Aula concluída! Próxima aula liberada.')
                              : '')
                          : mode === 'video_only'
                          ? (currentLessonProgress.watchedVideo
                              ? (activityReq && !currentLessonProgress.interactiveActivityPassed
                                  ? 'Vídeo assistido! Conclua a atividade no teclado para avançar.'
                                  : gamePending
                                  ? 'Vídeo assistido! Agora abra a aba Joguinho.'
                                  : 'Concluída! Sem quiz obrigatório.')
                              : 'Assista ao vídeo e marque como assistida.')
                          : (currentLessonProgress.watchedVideo
                              ? 'Vídeo assistido! Agora faça o Quiz.'
                              : 'Marque o vídeo como assistido ao terminar.');

                        return (
                          <div className={`pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-4 ${statusHelperText ? 'justify-between' : 'justify-end'}`}>
                            {statusHelperText && (
                              <p className="text-xs text-slate-600 font-medium leading-snug">
                                {statusHelperText}
                              </p>
                            )}

                            <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                              <button
                                id="btn-mark-video-watched"
                                onClick={handleMarkVideoWatched}
                                className={`w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap ${
                                  currentLessonProgress.watchedVideo
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : mode === 'free'
                                    ? 'bg-white hover:bg-sky-50 text-sky-800 border border-sky-200'
                                    : 'bg-sky-600 hover:bg-sky-700 text-white shadow-xs'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>{currentLessonProgress.watchedVideo ? 'Assistida' : 'Marcar Assistida'}</span>
                              </button>

                              {mode === 'free' && (
                                <button
                                  id="btn-complete-lesson-free"
                                  type="button"
                                  onClick={handleMarkLessonCompletedManual}
                                  disabled={isManualDone}
                                  className={`w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap ${
                                    isManualDone
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                                      : 'bg-sky-600 hover:bg-sky-700 text-white shadow-xs cursor-pointer active:scale-95'
                                  }`}
                                >
                                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                                  <span>{isManualDone ? 'Concluída' : 'Concluir Aula'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Download PDF Section - Gated by lesson unlock rule and pdfEnabled toggle */}
                      {selectedLesson.pdfEnabled !== false && (() => {
                        const isUnlocked = isLessonUnlocked(selectedLesson.id);
                        return (
                          <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                            isUnlocked
                              ? 'bg-slate-50 border-slate-200'
                              : 'bg-slate-100 border-slate-200 opacity-70'
                          }`}>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="flex items-start gap-3">
                                <div className={`p-3 rounded-2xl shrink-0 ${
                                  isUnlocked
                                    ? 'bg-sky-600 text-white'
                                    : 'bg-slate-200 text-slate-500'
                                }`}>
                                  <FileText className="w-6 h-6" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-bold text-slate-900 text-sm">Material de Apoio (PDF / Cifra)</h4>
                                    {!isUnlocked && (
                                      <span className="text-[10px] font-bold bg-sky-50 text-sky-800 px-2 py-0.5 rounded-md border border-sky-200 flex items-center gap-1">
                                        <Lock className="w-3 h-3" /> Bloqueado
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs font-semibold text-slate-800 mt-0.5 break-words">{selectedLesson.pdfTitle}</p>
                                  {selectedLesson.pdfSummary && (
                                    <ExpandableText
                                      text={selectedLesson.pdfSummary}
                                      collapsedLines={2}
                                      className="text-xs text-slate-700 font-semibold mt-1 leading-relaxed"
                                    />
                                  )}
                                </div>
                              </div>

                              {isUnlocked ? (
                                <a
                                  href={selectedLesson.pdfUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  download={selectedLesson.pdfTitle || "Material_Apoio.pdf"}
                                  className="w-full sm:w-auto px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-xl shadow-xs transition-all shrink-0 flex items-center justify-center gap-2 border border-slate-200 cursor-pointer"
                                >
                                  <Download className="w-4 h-4 text-sky-600" />
                                  <span>Baixar PDF / Cifra</span>
                                </a>
                              ) : (
                                <div className="text-[11px] text-slate-800 bg-white p-2.5 rounded-xl border border-slate-200 shrink-0 max-w-xs font-semibold">
                                  🔒 <strong>Aula Bloqueada:</strong> O material em PDF será liberado assim que esta aula for desbloqueada (certifique-se de ter acesso ativo e conclua a aula anterior).
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* TAB CONTENT 2: QUIZ */}
                  {activeTab === 'quiz' && lessonRequiresQuiz(selectedLesson) && (
                    <div className="space-y-6 animate-in fade-in">
                      <QuizView
                        key={selectedLesson.id}
                        lessonTitle={selectedLesson.title}
                        questions={selectedLesson.quiz}
                        onQuizCompleted={handleQuizCompleted}
                        previousScore={currentLessonProgress.quizScore}
                        isAlreadyPassed={currentLessonProgress.quizPassed}
                        passingScorePercentage={selectedLesson.passingScorePercentage ?? 70}
                      />
                    </div>
                  )}

                  {/* TAB CONTENT 3: JOGUINHO (External Game Stage) */}
                  {activeTab === 'game' && (() => {
                    const safeGameUrl = selectedLesson.gameTask?.enabled
                      ? sanitizeSafeExternalUrl(selectedLesson.gameTask.url)
                      : null;
                    if (!safeGameUrl) return null;
                    const isGameDone = Boolean(currentLessonProgress.gameCompleted);

                    return (
                      <div className="py-10 sm:py-14 px-4 flex flex-col items-center justify-center gap-6 bg-slate-50/70 border border-slate-200 rounded-2xl animate-in fade-in">
                        <LessonGameLogo url={safeGameUrl} size="md" />

                        <button
                          id="btn-mark-game-completed"
                          type="button"
                          onClick={handleToggleGameCompleted}
                          className={`min-h-[44px] px-6 py-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-xs ${
                            isGameDone
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-sky-600 hover:bg-sky-700 text-white'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{isGameDone ? 'Joguinho concluído' : 'Marcar como jogado'}</span>
                        </button>
                      </div>
                    );
                  })()}

                  {/* TAB CONTENT 4: INTERACTIVE ACTIVITY VIEW */}
                  {activeTab === 'activity' && selectedLesson?.interactiveActivity?.enabled && (
                    <div className="space-y-6 animate-in fade-in">
                      <InteractiveActivityView
                        activity={selectedLesson.interactiveActivity}
                        lessonTitle={selectedLesson.title}
                        isCompleted={Boolean(currentLessonProgress.interactiveActivityPassed)}
                        onActivityCompleted={handleInteractiveActivityCompleted}
                      />
                    </div>
                  )}

                  {/* Bottom Next Lesson Progression Button */}
                  {nextLesson && (
                    <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-700 font-bold">Próxima Aula na Sequência:</p>
                        <p className="text-xs font-bold text-slate-900">{nextLesson.title}</p>
                      </div>

                      {(() => {
                        const mode = getLessonCompletionMode(selectedLesson);
                        const activityReq = selectedLesson?.interactiveActivity?.enabled && selectedLesson?.interactiveActivity?.requiredToPass;
                        const gameReq = lessonHasGameTask(selectedLesson);
                        const canAdvance = isLessonCompleted(selectedLesson, currentLessonProgress);
                        const baseDone = mode === 'free'
                          ? Boolean(currentLessonProgress.manualCompleted)
                          : mode === 'video_only'
                          ? Boolean(currentLessonProgress.watchedVideo)
                          : Boolean(currentLessonProgress.watchedVideo && currentLessonProgress.quizPassed);

                        const lockReason =
                          activityReq && !currentLessonProgress.interactiveActivityPassed
                            ? 'Conclua a Atividade Prática no Teclado para liberar'
                            : baseDone && gameReq && !currentLessonProgress.gameCompleted
                            ? 'Abra a aba Joguinho e marque como jogado para liberar'
                            : mode === 'free'
                            ? 'Clique em "Concluir Aula" para liberar a próxima aula'
                            : mode === 'video_only'
                            ? 'Marque o vídeo como assistido para liberar a próxima aula'
                            : gameReq
                            ? 'Conclua o vídeo, o Quiz e o Joguinho para liberar a próxima aula'
                            : 'Conclua o vídeo e passe no Quiz para liberar a próxima aula';

                        return canAdvance ? (
                          <button
                            id="btn-go-next-lesson"
                            onClick={() => handleSelectLesson(nextLesson.id)}
                            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <span>Próxima Aula</span>
                            <ChevronRight className="w-4 h-4 shrink-0" />
                          </button>
                        ) : (
                          <div className="w-full sm:w-auto text-[11px] text-slate-700 font-semibold bg-slate-50 px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 border border-slate-200">
                            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{lockReason}</span>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
          )}
        </div>

        {/* Modules Sidebar (hidden on mobile where the fixed selector button handles navigation; shown on desktop) */}
        <div className="hidden lg:block lg:order-1 lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-sky-600" />
              Módulos do Curso
            </h2>
            <span className="text-xs text-slate-700 font-bold">
              {activeCourse?.subModules?.length || 1} Módulo(s)
            </span>
          </div>

          <div className="space-y-4">
            {(() => {
              const hasSubModules = activeCourse?.subModules && activeCourse.subModules.length > 0;
              const hasDirectLessons = activeCourse?.lessons && activeCourse.lessons.length > 0;
              const modTheme = getCourseTheme(appThemes?.studentThemeId || 'nordic_slate');

              return (
                <>
                  {/* Direct Course Lessons (if any) */}
                  {hasDirectLessons && (
                    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                      <div className="bg-slate-50 p-4 border-b border-slate-200">
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-md border ${modTheme.badgeAccentBg} ${modTheme.badgeAccentText} ${modTheme.badgeAccentBorder}`}>
                            {activeCourse.level || 'Geral'}
                          </span>
                          <span className="text-xs text-slate-700 font-bold">{(activeCourse.lessons || []).length} aulas</span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm">
                          {hasSubModules ? 'Aulas Introdutórias' : activeCourse.title}
                        </h3>
                        {activeCourse.description && (
                          <ExpandableText
                            text={activeCourse.description}
                            collapsedLines={2}
                            className="text-xs text-slate-700 mt-1 font-medium leading-relaxed"
                          />
                        )}
                      </div>

                      <div className="divide-y divide-slate-100">
                        {(activeCourse.lessons || []).map((les) => {
                          const isUnlocked = isLessonUnlocked(les.id);
                          const isSelected = les.id === selectedLessonId;
                          const prog = userProgress[les.id];
                          const pwdPending = isLessonPasswordPending(les);
                          const statusInfo = getLessonStatusInfo(
                            isUnlocked,
                            prog,
                            les.passingScorePercentage ?? 70,
                            pwdPending,
                            getLessonCompletionMode(les),
                            les
                          );

                          return (
                            <button
                              key={les.id}
                              id={`btn-select-lesson-${les.id}`}
                              onClick={() => handleSelectLesson(les.id)}
                              disabled={!isUnlocked}
                              className={`w-full text-left p-3.5 transition-all flex items-center justify-between gap-3 ${
                                isSelected
                                  ? 'bg-sky-50 font-semibold ring-1 ring-inset ring-sky-300'
                                  : isUnlocked
                                  ? 'hover:bg-slate-50 cursor-pointer'
                                  : 'opacity-50 bg-slate-100 cursor-not-allowed'
                              }`}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                {statusInfo.iconType === 'check' && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                )}
                                {statusInfo.iconType === 'x' && (
                                  <XCircle className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
                                )}
                                {statusInfo.iconType === 'clock' && (
                                  <Clock className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                                )}
                                {statusInfo.iconType === 'play' && (
                                  <PlayCircle className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-sky-600' : 'text-slate-400'}`} />
                                )}
                                {statusInfo.iconType === 'lock' && (
                                  <Lock className={`w-4 h-4 shrink-0 mt-0.5 ${pwdPending && isUnlocked ? 'text-sky-600' : 'text-slate-400'}`} />
                                )}

                                <div className="min-w-0">
                                  <p className={`text-xs font-semibold truncate ${isSelected ? 'text-slate-900 font-bold' : 'text-slate-700'}`}>
                                    {les.title}
                                  </p>
                                  {((les.customBadges && les.customBadges.length > 0) || les.isCertificateMilestone) && (
                                    <div className="flex flex-wrap items-center gap-1 mt-1">
                                      {(les.customBadges || []).map((badge) => {
                                        const bg = sanitizeBadgeHexColor(badge.color);
                                        const fg = getReadableBadgeTextColor(bg);
                                        return (
                                          <span
                                            key={badge.id}
                                            style={{ backgroundColor: bg, color: fg }}
                                            className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none tracking-wide whitespace-nowrap shrink-0"
                                          >
                                            {badge.text}
                                          </span>
                                        );
                                      })}
                                      {les.isCertificateMilestone && (
                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold leading-none bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shrink-0">
                                          <Award className="w-2.5 h-2.5 shrink-0" />
                                          <span>Certificado</span>
                                        </span>
                                      )}
                                    </div>
                                  )}
                                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-600 font-medium">
                                    <span className="tabular-nums">{les.durationMinutes} min</span>
                                    {statusInfo.shortLabel && (
                                      <>
                                        <span>·</span>
                                        <span className={`font-bold ${statusInfo.badgeText}`}>
                                          {statusInfo.shortLabel}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {isLessonComingSoon(les) ? (
                                <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap">
                                  {formatComingSoonDate(les.comingSoonDate) ? formatComingSoonDate(les.comingSoonDate) : 'Em Breve'}
                                </span>
                              ) : !isUnlocked && (
                                <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap">
                                  Bloqueado
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* SubModules */}
                  {hasSubModules && activeCourse.subModules!.map((subM) => {
                    const subLessons = subM.lessons || [];
                    return (
                      <div key={subM.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                        <div className="bg-slate-50 p-4 border-b border-slate-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className={`text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-md border ${modTheme.badgeAccentBg} ${modTheme.badgeAccentText} ${modTheme.badgeAccentBorder}`}>
                              {activeCourse.level || 'Todos'}
                            </span>
                            <span className="text-xs text-slate-700 font-bold">{subLessons.length} aulas</span>
                          </div>
                          <h3 className="font-bold text-slate-900 text-sm">{subM.title}</h3>
                          {subM.description && (
                            <ExpandableText
                              text={subM.description}
                              collapsedLines={2}
                              className="text-xs text-slate-700 mt-1 font-medium leading-relaxed"
                            />
                          )}
                        </div>

                        <div className="divide-y divide-slate-100">
                          {subLessons.length === 0 ? (
                            <div className="p-4 text-center text-xs text-slate-600 italic bg-slate-50/50">
                              Nenhuma aula cadastrada ainda neste módulo.
                            </div>
                          ) : (
                            subLessons.map((les) => {
                              const isUnlocked = isLessonUnlocked(les.id);
                              const isSelected = les.id === selectedLessonId;
                              const prog = userProgress[les.id];
                              const pwdPending = isLessonPasswordPending(les);
                              const statusInfo = getLessonStatusInfo(
                                isUnlocked,
                                prog,
                                les.passingScorePercentage ?? 70,
                                pwdPending,
                                getLessonCompletionMode(les),
                                les
                              );

                              return (
                                <button
                                  key={les.id}
                                  id={`btn-select-lesson-${les.id}`}
                                  onClick={() => handleSelectLesson(les.id)}
                                  disabled={!isUnlocked}
                                  className={`w-full text-left p-3.5 transition-all flex items-center justify-between gap-3 ${
                                    isSelected
                                      ? 'bg-sky-50 font-semibold ring-1 ring-inset ring-sky-300'
                                      : isUnlocked
                                      ? 'hover:bg-slate-50 cursor-pointer'
                                      : 'opacity-50 bg-slate-100 cursor-not-allowed'
                                  }`}
                                >
                                  <div className="flex items-start gap-2.5 min-w-0">
                                    {statusInfo.iconType === 'check' && (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                    )}
                                    {statusInfo.iconType === 'x' && (
                                      <XCircle className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
                                    )}
                                    {statusInfo.iconType === 'clock' && (
                                      <Clock className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                                    )}
                                    {statusInfo.iconType === 'play' && (
                                      <PlayCircle className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-sky-600' : 'text-slate-400'}`} />
                                    )}
                                    {statusInfo.iconType === 'lock' && (
                                      <Lock className={`w-4 h-4 shrink-0 mt-0.5 ${pwdPending && isUnlocked ? 'text-sky-600' : 'text-slate-400'}`} />
                                    )}

                                    <div className="min-w-0">
                                      <p className={`text-xs font-semibold truncate ${isSelected ? 'text-slate-900 font-bold' : 'text-slate-700'}`}>
                                        {les.title}
                                      </p>
                                      {((les.customBadges && les.customBadges.length > 0) || les.isCertificateMilestone) && (
                                        <div className="flex flex-wrap items-center gap-1 mt-1">
                                          {(les.customBadges || []).map((badge) => {
                                            const bg = sanitizeBadgeHexColor(badge.color);
                                            const fg = getReadableBadgeTextColor(bg);
                                            return (
                                              <span
                                                key={badge.id}
                                                style={{ backgroundColor: bg, color: fg }}
                                                className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none tracking-wide whitespace-nowrap shrink-0"
                                              >
                                                {badge.text}
                                              </span>
                                            );
                                          })}
                                          {les.isCertificateMilestone && (
                                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold leading-none bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shrink-0">
                                              <Award className="w-2.5 h-2.5 shrink-0" />
                                              <span>Certificado</span>
                                            </span>
                                          )}
                                        </div>
                                      )}
                                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-600 font-medium">
                                        <span className="tabular-nums">{les.durationMinutes} min</span>
                                        {statusInfo.shortLabel && (
                                          <>
                                            <span>·</span>
                                            <span className={`font-bold ${statusInfo.badgeText}`}>
                                              {statusInfo.shortLabel}
                                            </span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {isLessonComingSoon(les) ? (
                                    <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap">
                                      {formatComingSoonDate(les.comingSoonDate) ? formatComingSoonDate(les.comingSoonDate) : 'Em Breve'}
                                    </span>
                                  ) : !isUnlocked && (
                                    <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap">
                                      Bloqueado
                                    </span>
                                  )}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </>
              );
            })()}
          </div>
        </div>
      </div>

      {/* FLOATING STICKY DOCK ON MOBILE (Compact 56px height with 44px touch targets) */}
      {!allLessonsComingSoonForStudent && (
      <div className="fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md text-slate-900 border-t border-sky-200 px-2.5 lg:hidden flex items-center justify-between gap-2 shadow-lg">
        <button
          id="btn-mobile-dock-prev"
          onClick={() => prevLesson && handleSelectLesson(prevLesson.id)}
          disabled={!prevLesson || !isPrevUnlocked}
          className="flex-none min-h-[44px] min-w-[44px] px-3 bg-sky-50 disabled:opacity-40 disabled:bg-slate-100 text-sky-950 rounded-xl text-xs font-black flex items-center justify-center gap-1 border border-sky-200 active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 shrink-0 text-sky-700" />
          <span className="hidden xs:inline">Anterior</span>
        </button>

        <button
          id="btn-mobile-dock-selector"
          onClick={() => setIsMobileSelectorOpen(true)}
          className="flex-1 min-w-0 min-h-[44px] px-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all whitespace-nowrap cursor-pointer"
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="truncate tabular-nums">Aulas ({currentIdx + 1}/{navList.length})</span>
        </button>

        <button
          id="btn-mobile-dock-next"
          onClick={() => nextLesson && handleSelectLesson(nextLesson.id)}
          disabled={!nextLesson || !isLessonCompleted(selectedLesson, currentLessonProgress)}
          className="flex-none min-h-[44px] min-w-[44px] px-3 bg-sky-600 disabled:opacity-40 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1 shadow-xs active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="hidden xs:inline">Próxima</span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
      )}

      {/* Certificate Modal */}
      <CertificateModal
        isOpen={isCertificateModalOpen}
        onClose={() => setIsCertificateModalOpen(false)}
        student={currentUser}
        modules={modules}
        pastorName={pastorMessage ? 'Pastor Responsável' : undefined}
        milestoneLessonTitle={certState.hasCertificateMilestone ? certState.milestoneLesson?.title : undefined}
        completedLessonsOverride={certState.hasCertificateMilestone ? certState.requiredLessons.length : undefined}
        courseTitleOverride={certState.hasCertificateMilestone && activeCourse?.title ? activeCourse.title : undefined}
      />

      {/* Ad Video Modal */}
      {activeAdVideo && (
        <AdModal
          isOpen={isAdModalOpen}
          adVideo={activeAdVideo}
          disableContributionMessages={adConfig?.disableContributionMessages}
          onSkipAd={() => setIsAdModalOpen(false)}
          onAdClick={() => {
            logAdEventInFirestore('click', undefined, currentUser.id, currentUser.name, currentUser.email);
          }}
          onOpenOfferingModal={() => {
            setIsAdModalOpen(false);
            setIsOfferingModalOpen(true);
          }}
          onOpenCodeModal={() => {
            setIsAdModalOpen(false);
            onOpenCodeModal();
          }}
        />
      )}

      {/* Offering & Ad Exemption Modal */}
      <OfferingModal
        isOpen={isOfferingModalOpen}
        onClose={() => setIsOfferingModalOpen(false)}
        currentUser={currentUser}
        adConfig={adConfig}
        pastorCodeValid={pastorCodeStatus.isValid}
        onSubmitOffering={onSubmitOffering}
        onOpenCodeModal={onOpenCodeModal}
      />
    </div>
  );
};
