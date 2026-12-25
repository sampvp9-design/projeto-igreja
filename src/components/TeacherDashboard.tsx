import React, { useState } from 'react';
import { User, CourseModule, CourseSubModule, Lesson, PastorCode } from '../types';
import { 
  PlusCircle, Edit, ChevronDown, ChevronUp, Save, Trash2, Video, 
  FileText, Music, Sparkles, HelpCircle, Layers, FolderPlus, 
  ArrowUp, ArrowDown, Copy, Search, Eye, CheckCircle2, RefreshCw, 
  Palette, BookOpen, AlertCircle, Play, Film, Check, X, AlertTriangle,
  KeyRound, ShieldCheck, Clock, Award, Gamepad2
} from 'lucide-react';
import { TeacherLessonModal } from './TeacherLessonModal';
import { TeacherCourseModal } from './TeacherCourseModal';
import { TeacherPastorAuthorization } from './TeacherPastorAuthorization';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';
import { getCourseTheme } from '../utils/courseThemes';
import { formatComingSoonDate, getLessonCompletionMode, getReadableBadgeTextColor, isLessonComingSoon, lessonRequiresQuiz, sanitizeBadgeHexColor, sanitizeSafeExternalUrl } from '../utils/lessonStatus';
import { saveAllModulesToFirestore } from '../lib/firebase';
import { ExpandableText } from './ExpandableText';

interface TeacherDashboardProps {
  currentUser: User;
  modules: CourseModule[];
  users?: User[];
  pastorCodes?: PastorCode[];
  onUpdateModules: (modules: CourseModule[]) => void;
  onTogglePastorAuthorization?: (pastorId: string, courseId: string | 'all') => Promise<void> | void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ 
  currentUser, 
  modules, 
  users = [],
  pastorCodes = [],
  onUpdateModules,
  onTogglePastorAuthorization
}) => {
  const [activeTeacherTab, setActiveTeacherTab] = useState<'courses' | 'pastors'>('courses');
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilterScope, setCourseFilterScope] = useState<'all' | 'mine'>('all');
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null);
  const [expandedSubModuleId, setExpandedSubModuleId] = useState<string | null>(null);

  // Sync Notification State
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'saved'>('idle');

  // Course Modal State
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseModule | null>(null);

  // Lesson Modal State
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [activeCourseIdForLesson, setActiveCourseIdForLesson] = useState<string>('');
  const [activeSubModuleIdForLesson, setActiveSubModuleIdForLesson] = useState<string | undefined>(undefined);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);

  // SubModule Create Inline
  const [newSubModuleName, setNewSubModuleName] = useState<Record<string, string>>({});
  const [editingSubModuleId, setEditingSubModuleId] = useState<string | null>(null);
  const [editingSubModuleTitle, setEditingSubModuleTitle] = useState('');

  // Delete Confirmation States (replaces window.confirm)
  const [courseToDelete, setCourseToDelete] = useState<{ id: string; title: string } | null>(null);
  const [subModuleToDelete, setSubModuleToDelete] = useState<{ courseId: string; subModId: string; title: string } | null>(null);
  const [lessonToDelete, setLessonToDelete] = useState<{ courseId: string; lessonId: string; subModuleId?: string; title: string } | null>(null);

  // Filter modules based on scope:
  // For professor, display their own courses OR courses where they are added as co-professor/auxiliary!
  const isGlobalAdmin = currentUser.role === 'admin';
  const myAssignedModules = modules.filter(m => 
    isGlobalAdmin || 
    m.professorId === currentUser.id || 
    m.professorName === currentUser.name ||
    m.coProfessorIds?.includes(currentUser.id) ||
    m.coProfessorNames?.includes(currentUser.name) ||
    (currentUser.id === 'prof_1' && m.id === 'course_teclado') ||
    (!m.professorId && (currentUser.role === 'professor' || currentUser.role === 'pastor'))
  );

  const displayedScopeModules = isGlobalAdmin 
    ? (courseFilterScope === 'mine' ? myAssignedModules : modules)
    : myAssignedModules;

  const filteredModules = displayedScopeModules.filter(m => 
    m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (m.description && m.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (m.category && m.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (m.professorName && m.professorName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Stats calculation
  const totalCourses = modules.length;
  let totalSubModules = 0;
  let totalLessons = 0;
  let totalPdfs = 0;
  let totalActivities = 0;
  let totalQuizzes = 0;
  let totalDurationMinutes = 0;

  modules.forEach(c => {
    // Top-level lessons
    if (c.lessons) {
      totalLessons += c.lessons.length;
      c.lessons.forEach(l => {
        if (l.pdfUrl || l.pdfEnabled) totalPdfs++;
        if (l.interactiveActivity?.enabled) totalActivities++;
        if (lessonRequiresQuiz(l) && l.quiz && l.quiz.length > 0) totalQuizzes++;
        totalDurationMinutes += l.durationMinutes || 0;
      });
    }
    // Submodules lessons
    if (c.subModules) {
      totalSubModules += c.subModules.length;
      c.subModules.forEach(sm => {
        if (sm.lessons) {
          totalLessons += sm.lessons.length;
          sm.lessons.forEach(l => {
            if (l.pdfUrl || l.pdfEnabled) totalPdfs++;
            if (l.interactiveActivity?.enabled) totalActivities++;
            if (lessonRequiresQuiz(l) && l.quiz && l.quiz.length > 0) totalQuizzes++;
            totalDurationMinutes += l.durationMinutes || 0;
          });
        }
      });
    }
  });

  // Sync with Firestore & State
  const updateAndSyncModules = async (newModules: CourseModule[]) => {
    onUpdateModules(newModules);
    setSyncStatus('syncing');
    try {
      await saveAllModulesToFirestore(newModules);
      setSyncStatus('saved');
      setTimeout(() => setSyncStatus('idle'), 3500);
    } catch (e) {
      console.error('Error saving modules to Firestore:', e);
      setSyncStatus('idle');
    }
  };

  // Course Handlers
  const handleOpenCreateCourse = () => {
    setEditingCourse(null);
    setIsCourseModalOpen(true);
  };

  const handleOpenEditCourse = (course: CourseModule) => {
    setEditingCourse(course);
    setIsCourseModalOpen(true);
  };

  const handleSaveCourse = (courseData: Partial<CourseModule>) => {
    if (editingCourse) {
      // Update existing course
      const updated = modules.map(m => {
        if (m.id === editingCourse.id) {
          return { 
            ...m, 
            ...courseData,
            professorName: courseData.professorName || m.professorName || currentUser.name,
            professorId: courseData.professorId || m.professorId || currentUser.id
          };
        }
        return m;
      });
      updateAndSyncModules(updated);
    } else {
      // Create new course
      const newMod: CourseModule = {
        id: `course_${Date.now()}`,
        title: courseData.title || 'Novo Curso de Louvor',
        description: courseData.description || 'Domine o teclado e a harmonia congregacional.',
        level: courseData.level || 'Iniciante',
        category: courseData.category || 'Louvor & Adoração',
        colorPaletteId: courseData.colorPaletteId || 'nordic_slate',
        professorName: currentUser.name,
        professorId: currentUser.id,
        order: modules.length + 1,
        lessons: [],
        subModules: [],
        coverImage: courseData.coverImage || 'https://images.unsplash.com/photo-1520523839898-507127053c37?w=800&auto=format&fit=crop&q=80',
        backdropImage: courseData.backdropImage || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1600&auto=format&fit=crop&q=80',
        trailerVideoId: courseData.trailerVideoId,
        badgeText: courseData.badgeText || 'NOVO',
        isOriginal: courseData.isOriginal ?? true,
        isComingSoon: courseData.isComingSoon ?? false,
        tags: courseData.tags || ['#Teclado', '#Louvor', '#Adoração'],
        features: courseData.features || ['Videoaulas completas no YouTube', 'Apostilas em PDF para download', 'Teclado interativo e Quiz de fixação'],
        isFree: courseData.isFree ?? false,
        price: courseData.price ?? 0
      };
      updateAndSyncModules([...modules, newMod]);
      setExpandedCourseId(newMod.id);
    }
    setIsCourseModalOpen(false);
  };

  const handleConfirmDeleteCourse = () => {
    if (!courseToDelete) return;
    const updated = modules.filter(m => m.id !== courseToDelete.id);
    updateAndSyncModules(updated);
    setCourseToDelete(null);
  };

  const handleDuplicateCourse = (course: CourseModule) => {
    const duplicated: CourseModule = {
      ...JSON.parse(JSON.stringify(course)),
      id: `course_${Date.now()}`,
      title: `${course.title} (Cópia)`,
      order: modules.length + 1
    };
    updateAndSyncModules([...modules, duplicated]);
  };

  // Sub-module Handlers
  const handleAddSubModule = (courseId: string) => {
    const title = (newSubModuleName[courseId] || '').trim();
    if (!title) return;

    const updated = modules.map(m => {
      if (m.id === courseId) {
        const subMods = m.subModules || [];
        const newSubMod: CourseSubModule = {
          id: `submod_${Date.now()}`,
          title,
          order: subMods.length + 1,
          lessons: []
        };
        return { ...m, subModules: [...subMods, newSubMod] };
      }
      return m;
    });

    updateAndSyncModules(updated);
    setNewSubModuleName({ ...newSubModuleName, [courseId]: '' });
  };

  const handleSaveSubModuleTitle = (courseId: string, subModId: string) => {
    if (!editingSubModuleTitle.trim()) return;

    const updated = modules.map(m => {
      if (m.id === courseId && m.subModules) {
        const nextSubs = m.subModules.map(sm => {
          if (sm.id === subModId) {
            return { ...sm, title: editingSubModuleTitle.trim() };
          }
          return sm;
        });
        return { ...m, subModules: nextSubs };
      }
      return m;
    });

    updateAndSyncModules(updated);
    setEditingSubModuleId(null);
    setEditingSubModuleTitle('');
  };

  const handleConfirmDeleteSubModule = () => {
    if (!subModuleToDelete) return;
    const { courseId, subModId } = subModuleToDelete;
    const updated = modules.map(m => {
      if (m.id === courseId && m.subModules) {
        return { ...m, subModules: m.subModules.filter(sm => sm.id !== subModId) };
      }
      return m;
    });
    updateAndSyncModules(updated);
    setSubModuleToDelete(null);
  };

  const handleMoveSubModule = (courseId: string, subModIndex: number, direction: 'up' | 'down') => {
    const updated = modules.map(m => {
      if (m.id === courseId && m.subModules) {
        const nextSubs = [...m.subModules];
        const targetIndex = direction === 'up' ? subModIndex - 1 : subModIndex + 1;
        if (targetIndex >= 0 && targetIndex < nextSubs.length) {
          const temp = nextSubs[subModIndex];
          nextSubs[subModIndex] = nextSubs[targetIndex];
          nextSubs[targetIndex] = temp;
          // Re-index orders
          nextSubs.forEach((sm, i) => { sm.order = i + 1; });
          return { ...m, subModules: nextSubs };
        }
      }
      return m;
    });
    updateAndSyncModules(updated);
  };

  // Lesson Handlers
  const handleOpenCreateLesson = (courseId: string, subModuleId?: string) => {
    setActiveCourseIdForLesson(courseId);
    setActiveSubModuleIdForLesson(subModuleId);
    setEditingLesson(null);
    setIsLessonModalOpen(true);
  };

  const handleOpenEditLesson = (courseId: string, lesson: Lesson, subModuleId?: string) => {
    setActiveCourseIdForLesson(courseId);
    setActiveSubModuleIdForLesson(subModuleId);
    setEditingLesson(lesson);
    setIsLessonModalOpen(true);
  };

  const handleSaveLesson = (lesson: Lesson, courseId: string, subModuleId?: string) => {
    const updated = modules.map(m => {
      if (m.id === courseId) {
        if (subModuleId) {
          // Inside a subModule
          const updatedSubs = (m.subModules || []).map(sm => {
            if (sm.id === subModuleId) {
              const currentLessons = sm.lessons || [];
              const existingIndex = currentLessons.findIndex(l => l.id === lesson.id);
              let nextLessons: Lesson[];
              if (existingIndex >= 0) {
                nextLessons = [...currentLessons];
                nextLessons[existingIndex] = lesson;
              } else {
                nextLessons = [...currentLessons, lesson];
              }
              return { ...sm, lessons: nextLessons };
            }
            return sm;
          });
          return { ...m, subModules: updatedSubs };
        } else {
          // Direct course lesson
          const currentLessons = m.lessons || [];
          const existingIndex = currentLessons.findIndex(l => l.id === lesson.id);
          let nextLessons: Lesson[];
          if (existingIndex >= 0) {
            nextLessons = [...currentLessons];
            nextLessons[existingIndex] = lesson;
          } else {
            nextLessons = [...currentLessons, lesson];
          }
          return { ...m, lessons: nextLessons };
        }
      }
      return m;
    });

    updateAndSyncModules(updated);
    setIsLessonModalOpen(false);
  };

  const handleToggleLessonComingSoon = (courseId: string, lessonId: string, subModuleId?: string) => {
    const updated = modules.map(m => {
      if (m.id !== courseId) return m;
      if (subModuleId) {
        return {
          ...m,
          subModules: (m.subModules || []).map(sm =>
            sm.id === subModuleId
              ? {
                  ...sm,
                  lessons: (sm.lessons || []).map(l =>
                    l.id === lessonId
                      ? { ...l, isComingSoon: !l.isComingSoon, comingSoonDate: l.isComingSoon ? undefined : l.comingSoonDate }
                      : l
                  )
                }
              : sm
          )
        };
      }
      return {
        ...m,
        lessons: (m.lessons || []).map(l =>
          l.id === lessonId
            ? { ...l, isComingSoon: !l.isComingSoon, comingSoonDate: l.isComingSoon ? undefined : l.comingSoonDate }
            : l
        )
      };
    });
    updateAndSyncModules(updated);
  };

  const handleConfirmDeleteLesson = () => {
    if (!lessonToDelete) return;
    const { courseId, lessonId, subModuleId } = lessonToDelete;
    const updated = modules.map(m => {
      if (m.id === courseId) {
        if (subModuleId && m.subModules) {
          const updatedSubs = m.subModules.map(sm => {
            if (sm.id === subModuleId) {
              return { ...sm, lessons: (sm.lessons || []).filter(l => l.id !== lessonId) };
            }
            return sm;
          });
          return { ...m, subModules: updatedSubs };
        } else {
          return { ...m, lessons: (m.lessons || []).filter(l => l.id !== lessonId) };
        }
      }
      return m;
    });
    updateAndSyncModules(updated);
    setLessonToDelete(null);
  };

  const handleMoveLesson = (
    courseId: string, 
    lessonIndex: number, 
    direction: 'up' | 'down', 
    subModuleId?: string
  ) => {
    const updated = modules.map(m => {
      if (m.id === courseId) {
        if (subModuleId && m.subModules) {
          const updatedSubs = m.subModules.map(sm => {
            if (sm.id === subModuleId) {
              const nextLessons = [...(sm.lessons || [])];
              const targetIndex = direction === 'up' ? lessonIndex - 1 : lessonIndex + 1;
              if (targetIndex >= 0 && targetIndex < nextLessons.length) {
                const temp = nextLessons[lessonIndex];
                nextLessons[lessonIndex] = nextLessons[targetIndex];
                nextLessons[targetIndex] = temp;
                nextLessons.forEach((l, i) => { l.order = i + 1; });
                return { ...sm, lessons: nextLessons };
              }
            }
            return sm;
          });
          return { ...m, subModules: updatedSubs };
        } else {
          const nextLessons = [...(m.lessons || [])];
          const targetIndex = direction === 'up' ? lessonIndex - 1 : lessonIndex + 1;
          if (targetIndex >= 0 && targetIndex < nextLessons.length) {
            const temp = nextLessons[lessonIndex];
            nextLessons[lessonIndex] = nextLessons[targetIndex];
            nextLessons[targetIndex] = temp;
            nextLessons.forEach((l, i) => { l.order = i + 1; });
            return { ...m, lessons: nextLessons };
          }
        }
      }
      return m;
    });
    updateAndSyncModules(updated);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 text-slate-800 space-y-8 animate-in fade-in duration-300">
      
      {/* Top Banner & Profile */}
      <div className="bg-sky-50 p-6 sm:p-8 rounded-3xl text-slate-900 shadow-sm border-2 border-sky-200 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-sky-600 border-2 border-sky-300 overflow-hidden shadow-md shrink-0 flex items-center justify-center font-black text-2xl text-white">
              {currentUser.avatar ? (
                <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
              ) : (
                currentUser.name.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900 border border-sky-200">
                  Estúdio do Professor / Mestre
                </span>
                {syncStatus === 'syncing' && (
                  <span className="text-[11px] font-bold text-sky-700 flex items-center gap-1">
                    <RefreshCw className="w-3 h-3 animate-spin" /> Sincronizando...
                  </span>
                )}
                {syncStatus === 'saved' && (
                  <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Salvo no Firestore
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black mt-1 text-slate-900">
                {currentUser.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Gerencie todos os cursos, módulos, vídeos do YouTube, apostilas em PDF, atividades interativas de piano e quizzes.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              id="btn-teacher-create-course"
              onClick={handleOpenCreateCourse}
              className="px-5 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-sm transition-all shadow-md flex items-center gap-2 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <PlusCircle className="w-5 h-5" />
              <span>Criar Novo Curso</span>
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-sky-200 text-center">
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs">
            <div className="text-xl sm:text-2xl font-black text-slate-900">{totalCourses}</div>
            <div className="text-[11px] text-slate-500 font-semibold">Cursos no Sistema</div>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs">
            <div className="text-xl sm:text-2xl font-black text-sky-700">{totalSubModules}</div>
            <div className="text-[11px] text-slate-500 font-semibold">Módulos Estruturados</div>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs">
            <div className="text-xl sm:text-2xl font-black text-emerald-700">{totalLessons}</div>
            <div className="text-[11px] text-slate-500 font-semibold">Aulas Totais</div>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs">
            <div className="text-xl sm:text-2xl font-black text-sky-700">{totalPdfs}</div>
            <div className="text-[11px] text-slate-500 font-semibold">Apostilas PDF</div>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs">
            <div className="text-xl sm:text-2xl font-black text-sky-700">{totalActivities}</div>
            <div className="text-[11px] text-slate-500 font-semibold">Teclado Interativo</div>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs">
            <div className="text-xl sm:text-2xl font-black text-sky-700">{totalQuizzes}</div>
            <div className="text-[11px] text-slate-500 font-semibold">Quizzes Criados</div>
          </div>
        </div>
      </div>

      {/* Sub-Tabs: Meus Cursos vs Autorização de Pastores */}
      <HorizontalScrollContainer
        ariaLabel="Abas do painel do professor"
        className="border-b border-slate-200 pb-3"
        scrollClassName="flex items-center gap-2"
        variant="compact"
      >
        <button
          id="tab-teacher-courses"
          onClick={() => setActiveTeacherTab('courses')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeTeacherTab === 'courses'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white hover:bg-sky-50 text-slate-700 border border-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{isGlobalAdmin ? 'Cursos da Plataforma' : 'Meus Cursos'} ({myAssignedModules.length})</span>
        </button>

        <button
          id="tab-teacher-pastors"
          onClick={() => setActiveTeacherTab('pastors')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeTeacherTab === 'pastors'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white hover:bg-sky-50 text-slate-700 border border-slate-200'
          }`}
        >
          <KeyRound className={`w-4 h-4 ${activeTeacherTab === 'pastors' ? 'text-white' : 'text-sky-600'}`} />
          <span>Autorização de Pastores & Cupons</span>
        </button>
      </HorizontalScrollContainer>

      {activeTeacherTab === 'pastors' ? (
        <TeacherPastorAuthorization
          currentUser={currentUser}
          modules={modules}
          users={users}
          pastorCodes={pastorCodes}
          onTogglePastorAuthorization={onTogglePastorAuthorization || (() => {})}
          onUpdateModules={updateAndSyncModules}
        />
      ) : (
        <>
          {/* Course Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2">
              {isGlobalAdmin && (
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button
                    onClick={() => setCourseFilterScope('all')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      courseFilterScope === 'all'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Todos os Cursos ({modules.length})
                  </button>
                  {myAssignedModules.length > 0 && (
                    <button
                      onClick={() => setCourseFilterScope('mine')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        courseFilterScope === 'mine'
                          ? 'bg-sky-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Meus Cursos ({myAssignedModules.length})
                    </button>
                  )}
                </div>
              )}
              {!isGlobalAdmin && (
                <span className="text-xs font-bold text-slate-700 bg-sky-50 px-3 py-1.5 rounded-xl border border-sky-200 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-sky-600" />
                  <span>Seus Cursos Vinculados ({myAssignedModules.length})</span>
                </span>
              )}
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por título, categoria ou tag..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
              />
            </div>
          </div>

      {/* Courses List */}
      <div className="space-y-6">
        {filteredModules.length > 0 ? (
          filteredModules.map((course, cIndex) => {
            const theme = getCourseTheme(course.colorPaletteId);
            const isExpanded = expandedCourseId === course.id;

            // Direct course lessons
            const directLessons = course.lessons || [];
            // Sub-modules
            const subModules = course.subModules || [];
            const courseTotalLessons = directLessons.length + subModules.reduce((acc, sm) => acc + (sm.lessons?.length || 0), 0);

            return (
              <div 
                key={course.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs hover:shadow-md transition-all"
              >
                {/* Course Header Bar */}
                <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-slate-100">
                  <div className="flex items-start gap-4">
                    {/* Cover Thumbnail */}
                    <div className="w-20 h-24 sm:w-24 sm:h-32 rounded-2xl overflow-hidden bg-sky-50 shrink-0 relative shadow-sm border border-sky-200">
                      <img 
                        src={course.coverImage || 'https://images.unsplash.com/photo-1520523839898-507127053c37?w=800'} 
                        alt={course.title}
                        className="w-full h-full object-cover"
                      />
                      {course.badgeText && (
                        <span className="absolute top-1.5 left-1.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-sky-600 text-white tracking-tight">
                          {course.badgeText}
                        </span>
                      )}
                    </div>

                    {/* Course Info */}
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200">
                          {course.category || 'Louvor & Adoração'}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          Nível {course.level || 'Iniciante'}
                        </span>
                        {course.isOriginal && (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                            Destaque
                          </span>
                        )}
                        <span className="text-[10px] font-semibold text-slate-500">
                          Prof: <strong>{course.professorName || currentUser.name}</strong>
                        </span>
                      </div>

                      <h2 className="text-lg sm:text-xl font-black text-slate-900 truncate">
                        {course.title}
                      </h2>

                      <ExpandableText
                        text={course.description || 'Sem descrição cadastrada.'}
                        collapsedLines={2}
                        className="text-xs text-slate-500 leading-relaxed"
                      />

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600 font-semibold">
                        <span className="flex items-center gap-1 text-slate-700 tabular-nums">
                          <Layers className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <strong>{subModules.length}</strong> {subModules.length === 1 ? 'módulo' : 'módulos'}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="flex items-center gap-1 text-slate-700 tabular-nums">
                          <Video className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <strong>{courseTotalLessons}</strong> {courseTotalLessons === 1 ? 'aula' : 'aulas'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Course Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-end lg:self-center">
                    <button
                      onClick={() => handleOpenEditCourse(course)}
                      className="min-h-[40px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      title="Editar Detalhes do Curso (Capa, Tema, Preço, Categoria)"
                    >
                      <Edit className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span>Editar Curso</span>
                    </button>

                    <button
                      onClick={() => handleDuplicateCourse(course)}
                      className="w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all cursor-pointer shrink-0"
                      title="Duplicar Curso"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setCourseToDelete({ id: course.id, title: course.title })}
                      className="w-10 h-10 flex items-center justify-center text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-all cursor-pointer shrink-0"
                      title="Excluir Curso"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setExpandedCourseId(isExpanded ? null : course.id)}
                      className={`min-h-[40px] px-4 py-2 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                        isExpanded
                          ? 'bg-sky-600 text-white shadow-xs'
                          : 'bg-sky-50 text-sky-700 hover:bg-sky-100'
                      }`}
                    >
                      <span>{isExpanded ? 'Ocultar Estrutura' : 'Gerenciar Aulas'}</span>
                      {isExpanded ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Course Hierarchy (Módulos & Aulas) */}
                {isExpanded && (
                  <div className="p-5 sm:p-6 bg-slate-50/50 space-y-6 animate-in slide-in-from-top duration-200">
                    
                    {/* Direct Lessons of this Course (if any or to add quickly) */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                          <Video className="w-4 h-4 text-emerald-600" />
                          <span>Aulas Diretas do Curso ({directLessons.length})</span>
                        </div>

                        <button
                          onClick={() => handleOpenCreateLesson(course.id)}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-xs shrink-0 cursor-pointer"
                        >
                          <PlusCircle className="w-4 h-4" />
                          <span>Adicionar Aula Direta ao Curso</span>
                        </button>
                      </div>

                      {directLessons.length > 0 ? (
                        <div className="space-y-2">
                          {directLessons.map((lesson, lIndex) => (
                            <div 
                              key={lesson.id} 
                              className="p-3 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-black flex items-center justify-center shrink-0">
                                  {lIndex + 1}
                                </span>
                                <div>
                                  <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                                    {lesson.title}
                                  </h4>
                                  <div className="flex flex-wrap items-center gap-2 mt-1">
                                    {lesson.durationMinutes && (
                                      <span className="text-[10px] font-semibold text-slate-500">
                                        {lesson.durationMinutes} min
                                      </span>
                                    )}
                                    {lesson.youtubeUrl && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md">
                                        <Play className="w-2.5 h-2.5 fill-red-600" /> Vídeo YouTube
                                      </span>
                                    )}
                                    {(lesson.pdfUrl || lesson.pdfEnabled) && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                                        <FileText className="w-2.5 h-2.5" /> PDF
                                      </span>
                                    )}
                                    {lesson.chordsHighlight && lesson.chordsHighlight.length > 0 && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md">
                                        <Music className="w-2.5 h-2.5" /> {lesson.chordsHighlight.length} Cifras
                                      </span>
                                    )}
                                    {lesson.interactiveActivity?.enabled && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md">
                                        <Sparkles className="w-2.5 h-2.5" /> Teclado Interativo
                                      </span>
                                    )}
                                    {(lesson.customBadges || []).map((badge) => {
                                      const bg = sanitizeBadgeHexColor(badge.color);
                                      const fg = getReadableBadgeTextColor(bg);
                                      return (
                                        <span
                                          key={badge.id}
                                          style={{ backgroundColor: bg, color: fg }}
                                          className="px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide whitespace-nowrap shrink-0 shadow-xs"
                                        >
                                          {badge.text}
                                        </span>
                                      );
                                    })}
                                    {lesson.isCertificateMilestone && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
                                        <Award className="w-2.5 h-2.5 text-emerald-600" /> Marco Certificado
                                      </span>
                                    )}
                                    {lesson.gameTask?.enabled && sanitizeSafeExternalUrl(lesson.gameTask.url) && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-800 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
                                        <Gamepad2 className="w-2.5 h-2.5 text-sky-600" /> Joguinho
                                      </span>
                                    )}
                                    {isLessonComingSoon(lesson) ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-800 whitespace-nowrap">
                                        <Clock className="w-3 h-3 text-sky-600 shrink-0" />
                                        <span>
                                          Em Breve{formatComingSoonDate(lesson.comingSoonDate) ? ` · ${formatComingSoonDate(lesson.comingSoonDate)}` : ''}
                                        </span>
                                      </span>
                                    ) : (() => {
                                      const mode = getLessonCompletionMode(lesson);
                                      if (mode === 'free') {
                                        return (
                                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                                            <CheckCircle2 className="w-2.5 h-2.5" /> Acesso Livre
                                          </span>
                                        );
                                      }
                                      if (mode === 'video_only') {
                                        return (
                                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                                            <Video className="w-2.5 h-2.5" /> Só Vídeo
                                          </span>
                                        );
                                      }
                                      if (lesson.quiz && lesson.quiz.length > 0) {
                                        return (
                                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                                            <HelpCircle className="w-2.5 h-2.5" /> Quiz ({lesson.quiz.length})
                                          </span>
                                        );
                                      }
                                      return null;
                                    })()}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 self-stretch sm:self-center justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleToggleLessonComingSoon(course.id, lesson.id)}
                                  className={`min-h-[36px] px-2.5 py-1.5 text-[11px] font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap border ${
                                    isLessonComingSoon(lesson)
                                      ? 'bg-sky-600 text-white border-sky-600 hover:bg-sky-700'
                                      : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50 hover:text-sky-800'
                                  }`}
                                  title={isLessonComingSoon(lesson) ? 'Publicar aula agora' : 'Marcar aula como Em Breve'}
                                >
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                  <span>{isLessonComingSoon(lesson) ? 'Publicar' : 'Em Breve'}</span>
                                </button>
                                <button
                                  disabled={lIndex === 0}
                                  onClick={() => handleMoveLesson(course.id, lIndex, 'up')}
                                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg disabled:opacity-30 cursor-pointer"
                                  title="Mover Aula para Cima"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  disabled={lIndex === directLessons.length - 1}
                                  onClick={() => handleMoveLesson(course.id, lIndex, 'down')}
                                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg disabled:opacity-30 cursor-pointer"
                                  title="Mover Aula para Baixo"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleOpenEditLesson(course.id, lesson)}
                                  className="min-h-[36px] px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                >
                                  <Edit className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                  <span>Editar</span>
                                </button>
                                <button
                                  onClick={() => setLessonToDelete({ courseId: course.id, lessonId: lesson.id, title: lesson.title })}
                                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-rose-500 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                                  title="Excluir Aula"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">
                          Nenhuma aula direta. Você pode adicionar aulas aqui ou organizar por módulos abaixo.
                        </p>
                      )}
                    </div>

                    {/* Sub-modules Section */}
                    <div className="space-y-4">
                      {/* Add Sub-module Header Bar */}
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                        <div className="flex items-center gap-2 text-slate-800 font-black text-sm">
                          <Layers className="w-5 h-5 text-sky-600" />
                          <span>Módulos do Curso ({subModules.length})</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Nome do novo módulo (Ex: Módulo 2)..."
                            value={newSubModuleName[course.id] || ''}
                            onChange={e => setNewSubModuleName({ ...newSubModuleName, [course.id]: e.target.value })}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddSubModule(course.id);
                              }
                            }}
                            className="px-3.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 w-52 sm:w-64"
                          />
                          <button
                            onClick={() => handleAddSubModule(course.id)}
                            className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <FolderPlus className="w-4 h-4" />
                            <span>Criar Módulo</span>
                          </button>
                        </div>
                      </div>

                      {/* Sub-modules List */}
                      {subModules.length > 0 ? (
                        subModules.map((subMod, smIndex) => {
                          const isSubExpanded = expandedSubModuleId === subMod.id || expandedSubModuleId === null;

                          return (
                            <div 
                              key={subMod.id} 
                              className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
                            >
                              {/* Submodule Bar */}
                              <div className="p-4 bg-slate-100/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3 flex-1 min-w-[240px]">
                                  <span className="w-7 h-7 rounded-xl bg-sky-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                                    {smIndex + 1}
                                  </span>

                                  {editingSubModuleId === subMod.id ? (
                                    <div className="flex items-center gap-2 flex-1">
                                      <input
                                        type="text"
                                        value={editingSubModuleTitle}
                                        onChange={e => setEditingSubModuleTitle(e.target.value)}
                                        className="px-3 py-1 text-sm bg-white border border-sky-400 rounded-lg focus:outline-none flex-1"
                                      />
                                      <button
                                        onClick={() => handleSaveSubModuleTitle(course.id, subMod.id)}
                                        className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold"
                                      >
                                        Salvar
                                      </button>
                                      <button
                                        onClick={() => setEditingSubModuleId(null)}
                                        className="px-2 py-1 text-slate-500 hover:bg-slate-200 rounded-lg text-xs"
                                      >
                                        Cancelar
                                      </button>
                                    </div>
                                  ) : (
                                    <div>
                                      <h3 className="font-extrabold text-slate-900 text-sm">
                                        {subMod.title}
                                      </h3>
                                      <span className="text-[11px] text-slate-500 font-semibold">
                                        {subMod.lessons?.length || 0} aulas cadastradas
                                      </span>
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => handleOpenCreateLesson(course.id, subMod.id)}
                                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1"
                                  >
                                    <PlusCircle className="w-3.5 h-3.5" />
                                    <span>Adicionar Aula ao Módulo</span>
                                  </button>

                                  <button
                                    disabled={smIndex === 0}
                                    onClick={() => handleMoveSubModule(course.id, smIndex, 'up')}
                                    className="p-1.5 text-slate-500 hover:bg-slate-200 rounded-lg disabled:opacity-30"
                                    title="Mover Módulo para Cima"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    disabled={smIndex === subModules.length - 1}
                                    onClick={() => handleMoveSubModule(course.id, smIndex, 'down')}
                                    className="p-1.5 text-slate-500 hover:bg-slate-200 rounded-lg disabled:opacity-30"
                                    title="Mover Módulo para Baixo"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    onClick={() => {
                                      setEditingSubModuleId(subMod.id);
                                      setEditingSubModuleTitle(subMod.title);
                                    }}
                                    className="p-1.5 text-slate-500 hover:bg-slate-200 rounded-lg"
                                    title="Renomear Módulo"
                                  >
                                    <Edit className="w-3.5 h-3.5 text-sky-600" />
                                  </button>

                                  <button
                                    onClick={() => setSubModuleToDelete({ courseId: course.id, subModId: subMod.id, title: subMod.title })}
                                    className="p-1.5 text-rose-500 hover:bg-rose-100 rounded-lg"
                                    title="Excluir Módulo"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    onClick={() => setExpandedSubModuleId(isSubExpanded ? 'none' : subMod.id)}
                                    className="p-1.5 text-slate-500 hover:bg-slate-200 rounded-lg"
                                  >
                                    {isSubExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                  </button>
                                </div>
                              </div>

                              {/* Lessons inside Submodule */}
                              {isSubExpanded && (
                                <div className="p-4 space-y-2.5 bg-slate-50/40">
                                  {subMod.lessons && subMod.lessons.length > 0 ? (
                                    subMod.lessons.map((lesson, lIndex) => (
                                      <div
                                        key={lesson.id}
                                        className="p-3 bg-white border border-slate-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs hover:border-sky-300 transition-all"
                                      >
                                        <div className="flex items-center gap-3">
                                          <span className="w-6 h-6 rounded-lg bg-sky-100 text-sky-800 text-xs font-black flex items-center justify-center shrink-0">
                                            {lIndex + 1}
                                          </span>
                                          <div>
                                            <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                                              {lesson.title}
                                            </h4>
                                            <div className="flex flex-wrap items-center gap-2 mt-1">
                                              {lesson.durationMinutes && (
                                                <span className="text-[10px] font-semibold text-slate-500">
                                                  {lesson.durationMinutes} min
                                                </span>
                                              )}
                                              {lesson.youtubeUrl && (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md">
                                                  <Play className="w-2.5 h-2.5 fill-red-600" /> Vídeo YouTube
                                                </span>
                                              )}
                                              {(lesson.pdfUrl || lesson.pdfEnabled) && (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                                                  <FileText className="w-2.5 h-2.5" /> PDF
                                                </span>
                                              )}
                                              {lesson.chordsHighlight && lesson.chordsHighlight.length > 0 && (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md">
                                                  <Music className="w-2.5 h-2.5" /> {lesson.chordsHighlight.length} Cifras
                                                </span>
                                              )}
                                              {lesson.interactiveActivity?.enabled && (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md">
                                                  <Sparkles className="w-2.5 h-2.5" /> Teclado Interativo
                                                </span>
                                              )}
                                              {(lesson.customBadges || []).map((badge) => {
                                                const bg = sanitizeBadgeHexColor(badge.color);
                                                const fg = getReadableBadgeTextColor(bg);
                                                return (
                                                  <span
                                                    key={badge.id}
                                                    style={{ backgroundColor: bg, color: fg }}
                                                    className="px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide whitespace-nowrap shrink-0 shadow-xs"
                                                  >
                                                    {badge.text}
                                                  </span>
                                                );
                                              })}
                                              {lesson.isCertificateMilestone && (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
                                                  <Award className="w-2.5 h-2.5 text-emerald-600" /> Marco Certificado
                                                </span>
                                              )}
                                              {lesson.gameTask?.enabled && sanitizeSafeExternalUrl(lesson.gameTask.url) && (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-800 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
                                                  <Gamepad2 className="w-2.5 h-2.5 text-sky-600" /> Joguinho
                                                </span>
                                              )}
                                              {isLessonComingSoon(lesson) ? (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-800 whitespace-nowrap">
                                                  <Clock className="w-3 h-3 text-sky-600 shrink-0" />
                                                  <span>
                                                    Em Breve{formatComingSoonDate(lesson.comingSoonDate) ? ` · ${formatComingSoonDate(lesson.comingSoonDate)}` : ''}
                                                  </span>
                                                </span>
                                              ) : (() => {
                                                const mode = getLessonCompletionMode(lesson);
                                                if (mode === 'free') {
                                                  return (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                                                      <CheckCircle2 className="w-2.5 h-2.5" /> Acesso Livre
                                                    </span>
                                                  );
                                                }
                                                if (mode === 'video_only') {
                                                  return (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                                                      <Video className="w-2.5 h-2.5" /> Só Vídeo
                                                    </span>
                                                  );
                                                }
                                                if (lesson.quiz && lesson.quiz.length > 0) {
                                                  return (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                                                      <HelpCircle className="w-2.5 h-2.5" /> Quiz ({lesson.quiz.length})
                                                    </span>
                                                  );
                                                }
                                                return null;
                                              })()}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-1.5 self-stretch sm:self-center justify-end">
                                          <button
                                            type="button"
                                            onClick={() => handleToggleLessonComingSoon(course.id, lesson.id, subMod.id)}
                                            className={`min-h-[36px] px-2.5 py-1.5 text-[11px] font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap border ${
                                              isLessonComingSoon(lesson)
                                                ? 'bg-sky-600 text-white border-sky-600 hover:bg-sky-700'
                                                : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50 hover:text-sky-800'
                                            }`}
                                            title={isLessonComingSoon(lesson) ? 'Publicar aula agora' : 'Marcar aula como Em Breve'}
                                          >
                                            <Clock className="w-3.5 h-3.5 shrink-0" />
                                            <span>{isLessonComingSoon(lesson) ? 'Publicar' : 'Em Breve'}</span>
                                          </button>
                                          <button
                                            disabled={lIndex === 0}
                                            onClick={() => handleMoveLesson(course.id, lIndex, 'up', subMod.id)}
                                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg disabled:opacity-30 cursor-pointer"
                                            title="Mover Aula para Cima"
                                          >
                                            <ArrowUp className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            disabled={lIndex === (subMod.lessons?.length || 0) - 1}
                                            onClick={() => handleMoveLesson(course.id, lIndex, 'down', subMod.id)}
                                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg disabled:opacity-30 cursor-pointer"
                                            title="Mover Aula para Baixo"
                                          >
                                            <ArrowDown className="w-3.5 h-3.5" />
                                          </button>

                                          <button
                                            onClick={() => handleOpenEditLesson(course.id, lesson, subMod.id)}
                                            className="min-h-[36px] px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                          >
                                            <Edit className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                            <span>Editar</span>
                                          </button>

                                          <button
                                            onClick={() => setLessonToDelete({ courseId: course.id, lessonId: lesson.id, subModuleId: subMod.id, title: lesson.title })}
                                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-rose-500 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                                            title="Excluir Aula"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    ))
                                  ) : (
                                    <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl space-y-2">
                                      <p className="text-xs text-slate-500 font-semibold">Nenhuma aula cadastrada neste módulo.</p>
                                      <button
                                        onClick={() => handleOpenCreateLesson(course.id, subMod.id)}
                                        className="px-4 py-2 bg-sky-50 text-sky-700 hover:bg-sky-100 font-bold text-xs rounded-xl inline-flex items-center gap-1.5"
                                      >
                                        <PlusCircle className="w-4 h-4" />
                                        <span>Criar Aula com Vídeo e PDF</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="p-6 text-center bg-white border border-dashed border-slate-300 rounded-2xl space-y-2">
                          <p className="text-xs text-slate-500">
                            Organize este curso criando módulos temáticos (ex: <em>Fundamentos, Acordes, Escalas, Louvores</em>) no campo acima.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-white p-12 text-center rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-800">Nenhum curso encontrado</h3>
              <p className="text-xs text-slate-500">
                Crie um novo curso agora com capas, apostilas, teclado interativo e links do YouTube.
              </p>
            </div>
            <button
              onClick={handleOpenCreateCourse}
              className="px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl transition-all shadow-md inline-flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Criar Novo Curso</span>
            </button>
          </div>
        )}
      </div>

      {/* Course Modal */}
      <TeacherCourseModal
        isOpen={isCourseModalOpen}
        editingCourse={editingCourse}
        professorName={currentUser.name}
        professorId={currentUser.id}
        allUsers={users}
        onClose={() => setIsCourseModalOpen(false)}
        onSave={handleSaveCourse}
      />

      {/* Lesson Modal */}
      <TeacherLessonModal
        isOpen={isLessonModalOpen}
        moduleId={activeCourseIdForLesson}
        subModuleId={activeSubModuleIdForLesson}
        editingLesson={editingLesson}
        onClose={() => setIsLessonModalOpen(false)}
        onSave={handleSaveLesson}
      />
      </>
      )}

      {/* Course Delete Confirmation Modal */}
      {courseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl w-fit border border-rose-200">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Excluir Curso Permanentemente</h3>
              <p className="text-xs text-slate-500 mt-1">
                Tem certeza que deseja excluir o curso <strong className="text-slate-800">"{courseToDelete.title}"</strong> e todo o seu conteúdo (aulas, vídeos, PDFs e quizzes)? Esta ação não pode ser desfeita.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCourseToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCourse}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Sim, Excluir Curso</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SubModule Delete Confirmation Modal */}
      {subModuleToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl w-fit border border-rose-200">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Excluir Módulo</h3>
              <p className="text-xs text-slate-500 mt-1">
                Tem certeza que deseja excluir o módulo <strong className="text-slate-800">"{subModuleToDelete.title}"</strong> e suas aulas associadas?
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubModuleToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSubModule}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Sim, Excluir Módulo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lesson Delete Confirmation Modal */}
      {lessonToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl w-fit border border-rose-200">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Excluir Aula</h3>
              <p className="text-xs text-slate-500 mt-1">
                Tem certeza que deseja excluir a aula <strong className="text-slate-800">"{lessonToDelete.title}"</strong>? O vídeo e materiais vinculados serão removidos.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLessonToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteLesson}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Sim, Excluir Aula</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
