import React, { useState, useMemo, useEffect } from 'react';
import { User, CourseModule, Lesson, StudentLessonProgress, AppThemeConfig, AdConfig, AdVideoItem } from '../types';
import { PlayCircle, CheckCircle2, Lock, FileText, Download, Award, KeyRound, Sparkles, Church, BookOpen, ChevronRight, ChevronLeft, ListFilter, HelpCircle, XCircle, Clock, Circle, HeartHandshake, Eye, EyeOff } from 'lucide-react';
import { InteractivePiano } from './InteractivePiano';
import { QuizView } from './QuizView';
import { InteractiveActivityView } from './InteractiveActivityView';
import { MobileLessonSelector } from './MobileLessonSelector';
import { CertificateModal } from './CertificateModal';
import { AdModal } from './AdModal';
import { OfferingModal } from './OfferingModal';
import { DEFAULT_AD_CONFIG } from '../utils/adDefaults';
import { getLessonCompletionMode, getLessonStatusInfo, isLessonCompleted, lessonRequiresQuiz } from '../utils/lessonStatus';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';
import { getYouTubeEmbedUrl, extractYouTubeVideoId } from '../utils/youtube';
import { getCourseTheme } from '../utils/courseThemes';
import { logAdEventInFirestore } from '../lib/firebase';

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

  // Find all lessons combining direct course lessons and submodule lessons
  const allLessons = useMemo(() => {
    if (!activeCourse) return [];
    const directLessons = activeCourse.lessons || [];
    const subModuleLessons = activeCourse.subModules && activeCourse.subModules.length > 0
      ? activeCourse.subModules.flatMap(sm => sm.lessons || [])
      : [];
    return [...directLessons, ...subModuleLessons];
  }, [activeCourse]);

  const [selectedLessonId, setSelectedLessonId] = useState<string>(() => targetLessonId || allLessons[0]?.id || 'les_1_1');

  useEffect(() => {
    if (targetLessonId && targetLessonId !== selectedLessonId) {
      setSelectedLessonId(targetLessonId);
    }
  }, [targetLessonId]);
  const [activeTab, setActiveTab] = useState<'video' | 'quiz' | 'activity'>('video');
  const [isMobileSelectorOpen, setIsMobileSelectorOpen] = useState(false);
  const [isPianoExpanded, setIsPianoExpanded] = useState(false);
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false);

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

  // Auto sync selectedLessonId if current selected lesson was deleted or changed
  React.useEffect(() => {
    if (allLessons.length > 0) {
      const exists = allLessons.some(l => l && l.id === selectedLessonId);
      if (!exists) {
        setSelectedLessonId(allLessons[0].id);
      }
    }
  }, [allLessons, selectedLessonId]);

  // Per-lesson Password Lock state
  const [lessonPasswordInput, setLessonPasswordInput] = useState('');
  const [lessonPasswordError, setLessonPasswordError] = useState<string | null>(null);
  const [showLessonPassword, setShowLessonPassword] = useState(false);

  useEffect(() => {
    setLessonPasswordInput('');
    setLessonPasswordError(null);
    setShowLessonPassword(false);
  }, [selectedLessonId]);

  const selectedLesson = (allLessons.find(l => l && l.id === selectedLessonId) || allLessons[0]) || null;

  useEffect(() => {
    if (activeTab === 'quiz' && selectedLesson && !lessonRequiresQuiz(selectedLesson)) {
      setActiveTab('video');
    }
  }, [activeTab, selectedLesson?.id, selectedLesson?.completionMode]);

  if (!selectedLesson || allLessons.length === 0) {
    return (
      <div className="bg-white border border-sky-200 rounded-3xl p-8 sm:p-12 text-center space-y-4 max-w-xl mx-auto my-8 shadow-xs">
        <div className="w-14 h-14 bg-sky-100 text-sky-600 rounded-2xl flex items-center justify-center mx-auto border border-sky-200">
          <Church className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-extrabold text-slate-900">Nenhuma aula cadastrada ainda</h3>
        <p className="text-xs text-slate-600">
          {currentUser.role === 'professor' 
            ? 'Adicione uma nova aula ou módulo no Estúdio do Professor para visualizá-la aqui.' 
            : 'Aguarde o professor disponibilizar as aulas ou contate o coordenador do curso.'}
        </p>
      </div>
    );
  }

  const userProgress = currentUser?.progress || {};
  const currentLessonProgress = (selectedLesson?.id ? userProgress[selectedLesson.id] : null) || { watchedVideo: false, quizPassed: false, quizScore: 0, attempts: 0 };

  // Calculate course-wide Quiz evolution metrics
  let quizAprovadosCount = 0;
  let quizReprovadosCount = 0;
  let quizAindaARealizarCount = 0;

  allLessons.forEach(l => {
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

    // If pastor code is invalid, all materials are restricted
    if (!pastorCodeStatus.isValid && !activeCourse?.isFree) return false;

    const lessonIndex = allLessons.findIndex(l => l?.id === lessonId);
    if (lessonIndex <= 0) return true; // first lesson unlocked if pastor code active

    // Otherwise previous lesson must satisfy its own completion rule (video_and_quiz, video_only, or free) and any required activity
    const prevLesson = allLessons[lessonIndex - 1];
    if (!prevLesson?.id) return true;
    const prevProg = userProgress[prevLesson.id];
    return isLessonCompleted(prevLesson, prevProg);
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

  // Find prev & next lesson
  const currentIdx = allLessons.findIndex(l => l?.id === selectedLesson.id);
  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;
  const nextLesson = currentIdx >= 0 && currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null;

  const isPrevUnlocked = prevLesson ? isLessonUnlocked(prevLesson.id) : false;
  const isNextUnlocked = nextLesson ? isLessonUnlocked(nextLesson.id) : false;

  const totalCompleted = allLessons.filter(l => l?.id && isLessonCompleted(l, userProgress[l.id])).length;
  const progressPercentage = Math.round((totalCompleted / (allLessons.length || 1)) * 100);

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
    <div className="space-y-6 pb-24 lg:pb-12">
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

      {/* Top Welcome Banner & Pastoral Word */}
      <div className="rounded-3xl p-5 sm:p-8 bg-sky-50 text-slate-900 border-2 border-sky-200 shadow-sm relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-15 pointer-events-none transform translate-x-10 -translate-y-10 text-sky-200">
          <Church className="w-80 h-80" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-sky-300 bg-sky-100 text-sky-950 text-xs font-bold">
              <Church className="w-3.5 h-3.5 text-sky-700" />
              <span>Escola de Música no Louvor da Igreja</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-sky-950">
              Paz do Senhor, {currentUser.name}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-800 max-w-xl font-bold">
              {availableCourses.length === 1 ? `Curso Vinculado: ${activeCourse?.title || ''}` : 'Escolha seu curso abaixo e domine as técnicas para tocar nos cultos com unção.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 relative z-20">
            {!pastorCodeStatus.isValid && !adConfig?.disableContributionMessages && (
              <button
                id="btn-banner-offering"
                onClick={() => setIsOfferingModalOpen(true)}
                className="px-4 py-3 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer border border-sky-500 active:scale-95 shrink-0 whitespace-nowrap"
              >
                <HeartHandshake className="w-4 h-4" />
                <span>Oferta & Isenção de Anúncios</span>
              </button>
            )}

            {availableCourses.length > 1 && (
              <div className="bg-white/90 backdrop-blur-md p-3.5 sm:p-4 rounded-2xl border border-sky-200 shadow-sm shrink-0 flex flex-col gap-1.5 w-full sm:w-auto sm:min-w-[240px]">
                <label className="text-[10px] font-black uppercase text-sky-950 tracking-wider">Seus Cursos Vinculados ({availableCourses.length}):</label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => {
                    const newCourseId = e.target.value;
                    setSelectedCourseId(newCourseId);
                  }}
                  className="w-full bg-white text-slate-800 border border-slate-300 font-extrabold text-xs py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
                >
                  {availableCourses.map(c => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Pastoral Encouragement Message */}
        {pastorMessage ? (
          <div className="mt-4 pt-4 sm:mt-6 sm:pt-5 border-t border-sky-200 flex items-start gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-sky-200 shadow-xs">
            <div className="p-2 rounded-xl shrink-0 bg-sky-100 text-sky-950 border border-sky-200">
              <Church className="w-5 h-5 text-sky-700" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider mb-0.5 text-sky-950">
                Mensagem do seu Pastor:
              </p>
              <p className="text-xs text-slate-900 italic font-bold">"{pastorMessage}"</p>
            </div>
          </div>
        ) : (
          <div className="mt-4 pt-4 sm:mt-6 sm:pt-5 border-t border-sky-200 flex items-start gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-sky-200 shadow-xs">
            <div className="p-2 bg-sky-100 text-sky-950 rounded-xl shrink-0 border border-sky-200">
              <Church className="w-5 h-5 text-sky-700" />
            </div>
            <div>
              <p className="text-xs font-black text-slate-800 uppercase tracking-wider mb-0.5">
                Mensagem Pastoral:
              </p>
              <p className="text-xs text-slate-700 font-bold">
                Você ainda não está afiliado a um pastor. Peça ao seu pastor para vinculá-lo no painel dele para receber mensagens pastorais exclusivas.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 100% Completion Glorious Celebration Banner */}
      {progressPercentage === 100 && (
        <div className="bg-emerald-50 rounded-3xl p-5 sm:p-6 text-slate-900 shadow-sm border-2 border-emerald-200 relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-4 animate-in zoom-in-95 duration-300">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-emerald-100 text-emerald-950 rounded-2xl shadow-sm shrink-0 border border-emerald-200">
              <Award className="w-8 h-8 text-emerald-700" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-100 text-emerald-950 border border-emerald-300 rounded-full text-[11px] font-black uppercase tracking-wider mb-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                <span>Curso 100% Concluído</span>
              </div>
              <h3 className="font-black text-lg sm:text-xl tracking-tight text-sky-950">
                Parabéns! Seu Certificado Oficial de Conclusão está Pronto!
              </h3>
              <p className="text-xs text-slate-800 font-bold max-w-xl mt-0.5">
                Você concluiu todas as {allLessons.length} aulas do curso. Emita agora o seu certificado oficial em PDF.
              </p>
            </div>
          </div>

          <button
            id="btn-banner-emit-certificate"
            onClick={() => setIsCertificateModalOpen(true)}
            className="w-full sm:w-auto px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm rounded-2xl shadow-xl transition-all active:scale-95 shrink-0 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Award className="w-5 h-5" />
            <span>Emitir Certificado Oficial</span>
          </button>
        </div>
      )}

      {/* Platform Access Pending Warning Banner */}
      {!pastorCodeStatus.isValid && (
        <div className="bg-sky-50 border-2 border-sky-200 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-sky-100 text-sky-700 rounded-2xl shrink-0 shadow-xs border border-sky-300">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">
                Acesso à Plataforma Pendente de Liberação!
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Seu cadastro foi realizado. Peça ao pastor da sua congregação para liberar seu acesso no painel pastoral.
              </p>
            </div>
          </div>

          <button
            id="btn-banner-enter-pastor-code"
            onClick={onOpenCodeModal}
            className="w-full md:w-auto px-5 py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-md transition-all shrink-0 flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>Verificar Status do Acesso</span>
          </button>
        </div>
      )}

      {/* Main Layout: Flex Col on Mobile (Player First!), Grid on Desktop */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8">
        {/* Selected Lesson Player & Workspace (ORDER 1 on mobile so video is on top!) */}
        <div id="lesson-player-container" className="order-1 lg:order-2 lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-8 shadow-xs space-y-5 sm:space-y-6">
            
            {/* Mobile Fast Bar above Player */}
            <div className={`flex items-center justify-between p-3 rounded-2xl lg:hidden shadow-xs border ${currentTheme.badgeAccentBg} ${currentTheme.badgeAccentBorder}`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-lg shrink-0 ${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`}>
                  Aula {currentIdx + 1}/{allLessons.length}
                </span>
                <span className="text-xs font-bold text-slate-900 truncate">
                  {selectedLesson.title}
                </span>
              </div>
              <button
                id="btn-fast-open-mobile-drawer"
                onClick={() => setIsMobileSelectorOpen(true)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer ${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`}
              >
                <ListFilter className="w-4 h-4" />
                <span>Mudar Aula</span>
              </button>
            </div>

            {/* Lesson Title & Header */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-md border ${currentTheme.badgeAccentBg} ${currentTheme.badgeAccentText} ${currentTheme.badgeAccentBorder}`}>
                    {currentModule?.title || 'Curso de Teclado'}
                  </span>
                  <span className="text-xs text-slate-700 font-semibold">• {selectedLesson.durationMinutes} minutos</span>
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 leading-tight break-words">
                  {selectedLesson.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-800 mt-1 font-medium leading-relaxed break-words">
                  {selectedLesson.subtitle}
                </p>
              </div>

              {/* Lesson Status & Evolution Banner */}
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

                return (
                  <div className={`p-4 rounded-2xl border ${statusInfo.badgeBg} ${statusInfo.badgeBorder} space-y-3 shadow-2xs`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">Status Geral:</span>
                        <span className={`text-xs font-extrabold px-3 py-1 rounded-full border shadow-2xs flex items-center gap-1.5 ${statusInfo.badgeBg} ${statusInfo.badgeText} ${statusInfo.badgeBorder}`}>
                          {statusInfo.iconType === 'check' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                          {statusInfo.iconType === 'x' && <XCircle className="w-3.5 h-3.5 text-slate-600 shrink-0" />}
                          {statusInfo.iconType === 'clock' && <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                          {statusInfo.iconType === 'play' && <PlayCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                          {statusInfo.iconType === 'lock' && <Lock className={`w-3.5 h-3.5 shrink-0 ${passwordPending ? 'text-sky-600' : 'text-slate-400'}`} />}
                          <span>{statusInfo.label}</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-800 font-semibold">{statusInfo.description}</p>
                    </div>

                    {/* Dynamic Checklist Indicator based on completionMode */}
                    {completionMode === 'free' ? (
                      <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className={`flex-1 p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                          manualDone ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-white border-sky-200 text-slate-700'
                        }`}>
                          <div className="flex items-center gap-2 min-w-0">
                            {manualDone ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-sky-500 shrink-0" />
                            )}
                            <span className="text-xs font-bold truncate">Acesso Livre (vídeo opcional e sem quiz)</span>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded whitespace-nowrap ${
                            manualDone ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-sky-50 text-sky-800 border border-sky-200'
                          }`}>
                            {manualDone ? 'Concluída' : 'Livre'}
                          </span>
                        </div>
                        {isUnlocked && !passwordPending && (
                          <button
                            id="btn-banner-complete-lesson-free"
                            type="button"
                            onClick={handleMarkLessonCompletedManual}
                            disabled={manualDone}
                            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                              manualDone
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                                : 'bg-sky-600 hover:bg-sky-700 text-white shadow-sm cursor-pointer active:scale-95'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{manualDone ? 'Aula Concluída' : 'Concluir Aula'}</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className={`grid grid-cols-1 ${requiresQuiz ? 'sm:grid-cols-2' : ''} gap-2 pt-2 border-t border-slate-200`}>
                        {/* Step 1: Video */}
                        <div className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                          videoDone ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}>
                          <div className="flex items-center gap-2 min-w-0">
                            {videoDone ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className="text-xs font-bold truncate">
                              {requiresQuiz ? '1. Assistir ao Vídeo da Aula' : 'Assistir ao Vídeo da Aula (Sem Quiz)'}
                            </span>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded whitespace-nowrap ${
                            videoDone ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-800 font-semibold'
                          }`}>
                            {videoDone ? 'Concluído' : 'Pendente'}
                          </span>
                        </div>

                        {/* Step 2: Quiz (only when required) */}
                        {requiresQuiz && (
                          <div className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                            quizPassed
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : quizFailed
                              ? 'bg-slate-100 border-slate-300 text-slate-800'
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
                              <span className="text-xs font-bold truncate">2. Passar no Quiz (Mín. {requiredScore}%)</span>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded whitespace-nowrap tabular-nums ${
                              quizPassed
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : quizFailed
                                ? 'bg-sky-50 text-sky-900 border border-sky-200'
                                : 'bg-slate-100 text-slate-800 font-bold'
                            }`}>
                              {quizPassed
                                ? `Aprovado (${quizScore}%)`
                                : quizFailed
                                ? `Nota ${quizScore}% · Refazer`
                                : 'Não Iniciado'}
                            </span>
                          </div>
                        )}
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
                    className="border-b border-slate-200 pb-1.5"
                    scrollClassName="flex flex-nowrap w-full max-w-full whitespace-nowrap"
                    barContainerClassName="px-2"
                    variant="compact"
                  >
                    <button
                      id="btn-tab-video"
                      onClick={() => setActiveTab('video')}
                      className={`px-3.5 sm:px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                        activeTab === 'video'
                          ? `${currentTheme.tabActiveBorder} ${currentTheme.tabActiveText} ${currentTheme.tabActiveBg}`
                          : 'border-transparent text-slate-600 hover:text-slate-900 font-semibold'
                      }`}
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>Vídeo da Aula</span>
                      {currentLessonProgress.watchedVideo && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>

                    {lessonRequiresQuiz(selectedLesson) && (
                      <button
                        id="btn-tab-quiz"
                        onClick={() => setActiveTab('quiz')}
                        className={`px-3.5 sm:px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                          activeTab === 'quiz'
                            ? `${currentTheme.tabActiveBorder} ${currentTheme.tabActiveText} ${currentTheme.tabActiveBg}`
                            : 'border-transparent text-slate-600 hover:text-slate-900 font-semibold'
                        }`}
                      >
                        <Award className="w-4 h-4" />
                        <span>Quiz da Aula</span>
                        {currentLessonProgress.quizPassed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : ((currentLessonProgress.attempts && currentLessonProgress.attempts > 0) || (currentLessonProgress.quizScore !== undefined && currentLessonProgress.quizScore > 0)) ? (
                          <XCircle className="w-3.5 h-3.5 text-slate-600" />
                        ) : null}
                      </button>
                    )}

                    {selectedLesson?.interactiveActivity?.enabled && (
                      <button
                        id="btn-tab-activity"
                        onClick={() => setActiveTab('activity')}
                        className={`px-3.5 sm:px-4 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                          activeTab === 'activity'
                            ? `${currentTheme.tabActiveBorder} ${currentTheme.tabActiveText} ${currentTheme.tabActiveBg}`
                            : 'border-transparent text-slate-600 hover:text-slate-900 font-semibold'
                        }`}
                      >
                        <Sparkles className="w-4 h-4 text-sky-600" />
                        <span>Atividade no Teclado</span>
                        {currentLessonProgress.interactiveActivityPassed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      </button>
                    )}
                  </HorizontalScrollContainer>

                  {/* TAB CONTENT 1: VIDEO WITH INTERACTIVE PIANO */}
                  {activeTab === 'video' && (
                    <div className="space-y-6 animate-in fade-in">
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
                        <div className="space-y-4">
                          {/* YouTube Video Player Embed */}
                          {(() => {
                            const embedUrl = getYouTubeEmbedUrl(selectedLesson.youtubeVideoId || selectedLesson.youtubeUrl);
                            if (embedUrl) {
                              return (
                                <div className="relative aspect-video bg-slate-900 rounded-2xl sm:rounded-3xl overflow-hidden shadow-lg border border-sky-200">
                                  <iframe
                                    src={embedUrl}
                                    title={selectedLesson.title}
                                    className="w-full h-full border-0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                  />
                                </div>
                              );
                            }
                            return (
                              <div className="relative aspect-video bg-sky-50 rounded-2xl sm:rounded-3xl overflow-hidden shadow-xs border-2 border-sky-200 flex flex-col items-center justify-center text-slate-700 p-6 text-center space-y-2">
                                <PlayCircle className="w-12 h-12 text-sky-600" />
                                <p className="text-sm font-bold text-slate-900">Vídeo não configurado para esta aula</p>
                                <p className="text-xs text-slate-600">O conteúdo de texto, cifras e materiais continuam disponíveis abaixo.</p>
                              </div>
                            );
                          })()}

                          {/* Visual Ad Progress / Exemption Transparency Indicator */}
                          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-4 text-xs">
                            {isStudentExemptFromAds ? (
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 w-full">
                                <div className="flex items-center gap-2.5 text-emerald-800 font-semibold text-left">
                                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                                  <span>
                                    {pastorCodeStatus.isValid 
                                      ? 'Acesso livre de mensagens por Código de Pastor ativo! Bons estudos.' 
                                      : currentUser.adFreeUntil && new Date(currentUser.adFreeUntil) > new Date()
                                      ? `Acesso livre por Oferta Solidária ativa! Isenção até ${new Date(currentUser.adFreeUntil).toLocaleDateString('pt-BR')}.`
                                      : !activeCourse?.isFree && (activeCourse?.price || 0) > 0
                                      ? 'Este é um curso pago e está 100% livre de mensagens de apoio!'
                                      : 'Mensagens de apoio suspensas para esta aula.'}
                                  </span>
                                </div>

                                {!adConfig?.disableContributionMessages && (
                                  <button
                                    onClick={() => setIsOfferingModalOpen(true)}
                                    className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-black text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 justify-center w-full md:w-auto whitespace-nowrap"
                                  >
                                    <HeartHandshake className="w-4 h-4 shrink-0" />
                                    <span>Contribuir com a Obra</span>
                                  </button>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                                  <div className="flex items-center gap-2 text-slate-700 font-extrabold text-xs">
                                    <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                                    <span>{adConfig?.disableContributionMessages ? 'Acompanhamento de Aulas' : 'Mensagens de Apoio ao Projeto 💖'}</span>
                                  </div>

                                  {!adConfig?.disableContributionMessages && (
                                    <button
                                      onClick={() => setIsOfferingModalOpen(true)}
                                      className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-black text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 justify-center w-full sm:w-auto whitespace-nowrap"
                                    >
                                      <HeartHandshake className="w-4 h-4 shrink-0" />
                                      <span>Contribuir com a Obra</span>
                                    </button>
                                  )}
                                </div>

                                {/* Render specific active triggers countdowns */}
                                <div className="flex flex-wrap items-center gap-2.5 w-full justify-start">
                                  {/* 1. Time-Based trigger indicator */}
                                  {adConfig?.triggerModes?.timeBasedEnabled && secondsUntilNextTimeAd !== null && (
                                    <div className="w-full sm:w-64 space-y-1">
                                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                                        <span>Próxima mensagem em tempo</span>
                                        <span className="font-extrabold text-sky-800 bg-sky-100 px-1.5 py-0.5 rounded text-[10px]">
                                          {formatCountdownTime(secondsUntilNextTimeAd)}
                                        </span>
                                      </div>
                                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                        <div 
                                          className="h-full bg-sky-500 rounded-full transition-all duration-1000 ease-linear"
                                          style={{ width: `${Math.max(0, Math.min(100, (secondsUntilNextTimeAd / maxSecondsForTimeBased) * 100))}%` }}
                                        />
                                      </div>
                                    </div>
                                  )}

                                  {/* 2. Lesson-based trigger indicator */}
                                  {adConfig?.triggerModes?.lessonCountEnabled && (
                                    <div className="flex items-center gap-2 text-[11px] text-slate-600 font-semibold bg-white px-3 py-1.5 rounded-xl border border-slate-200 shrink-0">
                                      <BookOpen className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                      <span>
                                        Próxima aula: {((adConfig.frequencyLessons || 1) - lessonsViewedCount) <= 1 
                                          ? 'Vídeo de Apoio' 
                                          : `Vídeo de Apoio em ${((adConfig.frequencyLessons || 1) - lessonsViewedCount)} aulas`}
                                      </span>
                                    </div>
                                  )}

                                  {/* 3. Quiz trigger indicator */}
                                  {adConfig?.triggerModes?.afterQuizEnabled && (
                                    <div className="flex items-center gap-2 text-[11px] text-slate-600 font-semibold bg-white px-3 py-1.5 rounded-xl border border-slate-200 shrink-0">
                                      <FileText className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                      <span>Vídeo de Apoio após o Quiz</span>
                                    </div>
                                  )}

                                  {/* 4. Lesson Complete trigger indicator */}
                                  {adConfig?.triggerModes?.afterLessonEnabled && (
                                    <div className="flex items-center gap-2 text-[11px] text-slate-600 font-semibold bg-white px-3 py-1.5 rounded-xl border border-slate-200 shrink-0">
                                      <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                      <span>Vídeo de Apoio ao assistir aula</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Interactive Piano Right Under Video with minimal gap */}
                          {isPianoExpanded && (
                            <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300 pt-1">
                              <InteractivePiano />

                              <div className="bg-sky-50 border border-sky-200 p-2.5 rounded-xl text-xs text-sky-800 flex items-center justify-between gap-2">
                                <p className="font-medium flex items-center gap-2 text-xs">
                                  <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
                                  <span>Teclado Prático Ativo — Toque nas teclas enquanto assiste à aula!</span>
                                </p>
                                <button
                                  onClick={() => setIsPianoExpanded(false)}
                                  className="text-[11px] font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-300 shrink-0 shadow-xs cursor-pointer"
                                >
                                  Fechar Teclado
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Quick Toggle Button when in Video Tab and piano is closed */}
                          {!isPianoExpanded && (
                            <div className="flex justify-end pt-1">
                              <button
                                id="btn-toggle-piano-under-video"
                                onClick={() => setIsPianoExpanded(true)}
                                className="px-4 py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                              >
                                <Sparkles className="w-4 h-4 text-sky-600" />
                                <span>Abrir Teclado Prático em Baixo da Videoaula</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Video Lesson Description Box */}
                      {selectedLesson.description && (
                        <div className="p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                          <h4 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-sky-600" />
                            <span>Sobre esta Videoaula:</span>
                          </h4>
                          <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-medium">
                            {selectedLesson.description}
                          </p>
                        </div>
                      )}

                      {/* Mark as Watched / Complete Lesson & Status */}
                      {(() => {
                        const mode = getLessonCompletionMode(selectedLesson);
                        const isManualDone = Boolean(currentLessonProgress.manualCompleted);
                        const activityReq = Boolean(selectedLesson?.interactiveActivity?.enabled && selectedLesson?.interactiveActivity?.requiredToPass);

                        return (
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                            <div>
                              <p className="text-xs font-bold text-slate-900">Status de Aprendizado da Aula:</p>
                              <p className="text-xs text-slate-800 mt-0.5 font-medium">
                                {mode === 'free'
                                  ? (isManualDone
                                      ? (activityReq && !currentLessonProgress.interactiveActivityPassed
                                          ? '✅ Aula concluída! Falta apenas finalizar a Atividade Prática no Teclado para liberar a próxima.'
                                          : '✅ Aula concluída! A próxima aula já está liberada.')
                                      : 'O vídeo desta aula é opcional. Assista se desejar ou clique em "Concluir Aula" para avançar.')
                                  : mode === 'video_only'
                                  ? (currentLessonProgress.watchedVideo
                                      ? (activityReq && !currentLessonProgress.interactiveActivityPassed
                                          ? '✅ Vídeo assistido! Conclua a Atividade Prática no Teclado para liberar a próxima aula.'
                                          : '✅ Vídeo assistido! Esta aula não exige quiz e a próxima aula já está liberada.')
                                      : 'Assista ao vídeo e clique no botão para concluir esta aula e liberar a próxima.')
                                  : (currentLessonProgress.watchedVideo
                                      ? '✅ Vídeo assistido! Agora faça o Quiz abaixo para liberar a próxima aula.'
                                      : 'Assista ao vídeo e clique no botão para registrar que concluiu a visualização.')}
                              </p>
                            </div>

                            <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                              <button
                                id="btn-mark-video-watched"
                                onClick={handleMarkVideoWatched}
                                className={`w-full sm:w-auto px-4 py-3 sm:py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer whitespace-nowrap ${
                                  currentLessonProgress.watchedVideo
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : mode === 'free'
                                    ? 'bg-white hover:bg-sky-50 text-sky-800 border border-sky-200'
                                    : 'bg-sky-600 hover:bg-sky-700 text-white shadow-md'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>{currentLessonProgress.watchedVideo ? 'Vídeo Assistido (Concluído)' : 'Marcar Aula como Assistida'}</span>
                              </button>

                              {mode === 'free' && (
                                <button
                                  id="btn-complete-lesson-free"
                                  type="button"
                                  onClick={handleMarkLessonCompletedManual}
                                  disabled={isManualDone}
                                  className={`w-full sm:w-auto px-4 py-3 sm:py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 shrink-0 whitespace-nowrap ${
                                    isManualDone
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                                      : 'bg-sky-600 hover:bg-sky-700 text-white shadow-md cursor-pointer active:scale-95'
                                  }`}
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>{isManualDone ? 'Aula Concluída' : 'Concluir Aula'}</span>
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
                                  <p className="text-xs font-semibold text-slate-800 mt-0.5">{selectedLesson.pdfTitle}</p>
                                  <p className="text-xs text-slate-700 font-semibold mt-1">{selectedLesson.pdfSummary}</p>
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

                  {/* TAB CONTENT 3: INTERACTIVE ACTIVITY VIEW */}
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
                        const canAdvance = isLessonCompleted(selectedLesson, currentLessonProgress);
                        const lockReason =
                          activityReq && !currentLessonProgress.interactiveActivityPassed
                            ? 'Conclua a Atividade Prática no Teclado para liberar'
                            : mode === 'free'
                            ? 'Clique em "Concluir Aula" para liberar a próxima aula'
                            : mode === 'video_only'
                            ? 'Marque o vídeo como assistido para liberar a próxima aula'
                            : 'Conclua o vídeo e passe no Quiz para liberar a próxima aula';

                        return canAdvance ? (
                          <button
                            id="btn-go-next-lesson"
                            onClick={() => handleSelectLesson(nextLesson.id)}
                            className="w-full sm:w-auto px-5 py-3 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                          >
                            <span>Avançar para Próxima Aula</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="w-full sm:w-auto text-[11px] text-slate-800 font-bold bg-slate-100 px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 border border-slate-200">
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
        </div>

        {/* Modules Sidebar (ORDER 2 on mobile, sidebar on desktop) */}
        <div className="order-2 lg:order-1 lg:col-span-4 space-y-4">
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
                          <p className="text-xs text-slate-700 mt-1 line-clamp-2 font-medium">{activeCourse.description}</p>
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

                                <div className="truncate">
                                  <p className={`text-xs font-semibold truncate ${isSelected ? 'text-slate-900 font-bold' : 'text-slate-700'}`}>
                                    {les.title}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-[11px] text-slate-700 font-semibold">{les.durationMinutes} min</span>
                                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${statusInfo.badgeBg} ${statusInfo.badgeText} ${statusInfo.badgeBorder}`}>
                                      {statusInfo.shortLabel}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {!isUnlocked && (
                                <span className="text-[10px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md shrink-0">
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
                            <p className="text-xs text-slate-700 mt-1 line-clamp-2 font-medium">{subM.description}</p>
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

                                    <div className="truncate">
                                      <p className={`text-xs font-semibold truncate ${isSelected ? 'text-slate-900 font-bold' : 'text-slate-700'}`}>
                                        {les.title}
                                      </p>
                                      <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[11px] text-slate-700 font-semibold">{les.durationMinutes} min</span>
                                        <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${statusInfo.badgeBg} ${statusInfo.badgeText} ${statusInfo.badgeBorder}`}>
                                          {statusInfo.shortLabel}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {!isUnlocked && (
                                    <span className="text-[10px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md shrink-0">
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

      {/* FLOATING STICKY DOCK ON MOBILE (Allows instant 1-tap lesson changes without scrolling) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white text-slate-900 border-t-2 border-sky-300 px-3 py-2.5 lg:hidden flex items-center justify-between gap-2 shadow-2xl">
        <button
          id="btn-mobile-dock-prev"
          onClick={() => prevLesson && handleSelectLesson(prevLesson.id)}
          disabled={!prevLesson || !isPrevUnlocked}
          className="flex-none py-2.5 px-3 bg-sky-50 disabled:opacity-40 disabled:bg-slate-100 text-sky-950 rounded-xl text-xs font-black flex items-center justify-center gap-1 border border-sky-200 active:scale-95 transition-all"
        >
          <ChevronLeft className="w-4 h-4 shrink-0 text-sky-700" />
          <span className="hidden xs:inline">Anterior</span>
        </button>

        <button
          id="btn-mobile-dock-selector"
          onClick={() => setIsMobileSelectorOpen(true)}
          className="flex-1 min-w-0 py-2.5 px-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="truncate">Aulas ({currentIdx + 1}/{allLessons.length})</span>
        </button>

        <button
          id="btn-mobile-dock-next"
          onClick={() => nextLesson && handleSelectLesson(nextLesson.id)}
          disabled={!nextLesson || !isLessonCompleted(selectedLesson, currentLessonProgress)}
          className="flex-none py-2.5 px-3 bg-sky-600 disabled:opacity-40 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1 shadow-xs active:scale-95 transition-all"
        >
          <span className="hidden xs:inline">Próxima</span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>

      {/* Certificate Modal */}
      <CertificateModal
        isOpen={isCertificateModalOpen}
        onClose={() => setIsCertificateModalOpen(false)}
        student={currentUser}
        modules={modules}
        pastorName={pastorMessage ? 'Pastor Responsável' : undefined}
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
