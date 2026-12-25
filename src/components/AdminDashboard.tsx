import React, { useState } from 'react';
import { User, CourseModule, CourseSubModule, Lesson, LessonBadge, LessonGameTask, LessonCompletionMode, UserRole, QuizQuestion, StudentLessonProgress, PastorCode, AppThemeConfig, CourseThemeId, AdConfig, OfferingRecord } from '../types';
import { Shield, Users, BookOpen, Award, Search, Filter, Plus, Edit, Trash2, Eye, EyeOff, CheckCircle2, KeyRound, BarChart2, TrendingUp, Sparkles, Youtube, FileText, Upload, FileUp, FileCheck, Pencil, Paperclip, X, Phone, UserCheck, Check, Church, Clock, Printer, Save, RefreshCw, CloudUpload, AlertCircle, ArrowUp, ArrowDown, ListOrdered, Palette, Layers, FolderPlus, HeartHandshake, Database, HelpCircle, Lock, Gamepad2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, CartesianGrid } from 'recharts';
import { StudentReportModal } from './StudentReportModal';
import { ClassReportPrintModal } from './ClassReportPrintModal';
import { ApprovalDurationModal } from './ApprovalDurationModal';
import { CourseStructureReorderModal } from './CourseStructureReorderModal';
import { AdminAdSection } from './AdminAdSection';
import { AdminBackupSection } from './AdminBackupSection';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';
import { LocalQuizSmartImporter } from './LocalQuizSmartImporter';
import { LessonBadgeEditor } from './LessonBadgeEditor';
import { LessonGameTaskEditor } from './LessonGameTaskEditor';
import { looksLikeUnseparatedQuestionBlob, parseQuizWithLocalAI } from '../utils/localQuizParser';
import { syncModulesWithFirestore, deleteModuleFromFirestore, saveUserToFirestore, RestoreBackupResult } from '../lib/firebase';
import { extractYouTubeVideoId, formatYouTubeWatchUrl } from '../utils/youtube';
import { COURSE_THEMES, getCourseTheme } from '../utils/courseThemes';
import { formatComingSoonDate, getLessonCompletionMode, getPublishedLessons, getReadableBadgeTextColor, isLessonComingSoon, isLessonCompleted, lessonRequiresQuiz, sanitizeBadgeHexColor, sanitizeSafeExternalUrl } from '../utils/lessonStatus';
import { ExpandableText } from './ExpandableText';
import { PhotoUploader } from './PhotoUploader';

interface AdminDashboardProps {
  adminUser: User;
  users: User[];
  modules: CourseModule[];
  pastorCodes?: PastorCode[];
  appThemes?: AppThemeConfig;
  adConfig?: AdConfig;
  offerings?: OfferingRecord[];
  onUpdateAppThemes?: (newThemes: AppThemeConfig, applyToAllModules?: boolean) => void;
  onUpdateModules: (modules: CourseModule[]) => void;
  onChangeUserRole: (userId: string, newRole: UserRole) => void;
  onApproveStudentDirectly: (studentId: string, durationHours?: number) => void;
  onRevokeUserAccess?: (studentId: string) => void;
  onDeleteUser?: (userId: string) => void;
  onUpdateUserByAdmin?: (userId: string, updatedData: Partial<User>) => void;
  onSaveAdConfig?: (config: AdConfig) => Promise<void>;
  onApproveOffering?: (offeringId: string) => Promise<void>;
  onRejectOffering?: (offeringId: string) => Promise<void>;
  onAddManualOffering?: (studentId: string, amountReais: number, note: string) => Promise<void>;
  onBackupRestored?: (result: RestoreBackupResult) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminUser,
  users,
  modules,
  pastorCodes = [],
  appThemes,
  adConfig,
  offerings = [],
  onUpdateAppThemes,
  onUpdateModules,
  onChangeUserRole,
  onApproveStudentDirectly,
  onRevokeUserAccess,
  onDeleteUser,
  onUpdateUserByAdmin,
  onSaveAdConfig = async () => {},
  onApproveOffering = async () => {},
  onRejectOffering = async () => {},
  onAddManualOffering = async () => {},
  onBackupRestored
}) => {
  const [activeTab, setActiveTab] = useState<'reports' | 'content' | 'users' | 'pastores' | 'logins' | 'vendas' | 'ads' | 'backup'>('reports');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudentForReport, setSelectedStudentForReport] = useState<User | null>(null);
  const [isClassReportOpen, setIsClassReportOpen] = useState(false);

  // Deletion confirmation modals state
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [moduleToDelete, setModuleToDelete] = useState<{ id: string; title: string } | null>(null);
  const [subModuleToDelete, setSubModuleToDelete] = useState<{ courseId: string; subModuleId: string; title: string } | null>(null);
  const [lessonToDelete, setLessonToDelete] = useState<{ moduleId: string; lessonId: string; title: string } | null>(null);

  // Admin user edit modal state
  const [approvingUserForAdmin, setApprovingUserForAdmin] = useState<User | null>(null);
  const [editingUserForAdmin, setEditingUserForAdmin] = useState<User | null>(null);
  const [adminUserForm, setAdminUserForm] = useState<{
    name: string;
    email: string;
    phone: string;
    password: string;
    role: UserRole;
    congregation: string;
    churchRole: string;
  }>({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'aluno',
    congregation: '',
    churchRole: ''
  });

  // Content editing state
  const [editingModule, setEditingModule] = useState<CourseModule | null>(null);
  const [showAddModuleModal, setShowAddModuleModal] = useState(false);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newModuleDesc, setNewModuleDesc] = useState('');
  const [newModuleLevel, setNewModuleLevel] = useState<'Iniciante' | 'Intermediário' | 'Avançado'>('Iniciante');
  const [newModuleColorPaletteId, setNewModuleColorPaletteId] = useState<CourseThemeId>('nordic_slate');
  const [isSavingModules, setIsSavingModules] = useState(false);
  const [saveSuccessFeedback, setSaveSuccessFeedback] = useState<string | null>(null);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);

  // Appearance & Theme management state
  const [selectedStudentTheme, setSelectedStudentTheme] = useState<CourseThemeId>(appThemes?.studentThemeId || 'nordic_slate');
  const [selectedPastorTheme, setSelectedPastorTheme] = useState<CourseThemeId>(appThemes?.pastorThemeId || 'nordic_slate');
  const [selectedAdminTheme, setSelectedAdminTheme] = useState<CourseThemeId>(appThemes?.adminThemeId || 'nordic_slate');
  const [applyStudentThemeToAllModules, setApplyStudentThemeToAllModules] = useState<boolean>(true);
  const [savingThemes, setSavingThemes] = useState<boolean>(false);
  const [themesSaveState, setThemesSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [themesSaveFeedback, setThemesSaveFeedback] = useState<string | null>(null);

  // Sync state when appThemes prop updates
  React.useEffect(() => {
    if (appThemes) {
      if (appThemes.studentThemeId) setSelectedStudentTheme(appThemes.studentThemeId);
      if (appThemes.pastorThemeId) setSelectedPastorTheme(appThemes.pastorThemeId);
      if (appThemes.adminThemeId) setSelectedAdminTheme(appThemes.adminThemeId);
    }
  }, [appThemes]);

  const handleSaveAppThemes = async () => {
    if (!onUpdateAppThemes) return;
    setSavingThemes(true);
    setThemesSaveState('saving');
    setThemesSaveFeedback(null);
    try {
      const newThemesConfig: AppThemeConfig = {
        studentThemeId: selectedStudentTheme,
        pastorThemeId: selectedPastorTheme,
        adminThemeId: selectedAdminTheme
      };
      await onUpdateAppThemes(newThemesConfig, applyStudentThemeToAllModules);
      setThemesSaveState('saved');
      setThemesSaveFeedback('Paletas de cores salvas com sucesso para o curso inteiro, visão do pastor e visão do admin!');
      setTimeout(() => {
        setThemesSaveState('idle');
        setThemesSaveFeedback(null);
      }, 4500);
    } catch (err) {
      console.error('Erro ao salvar paletas:', err);
      setThemesSaveState('error');
      setThemesSaveFeedback('Erro ao sincronizar paletas de cores com o Firestore. Tente novamente.');
    } finally {
      setSavingThemes(false);
    }
  };

  // SubModule (Módulos do Curso) State
  const [showAddSubModuleModal, setShowAddSubModuleModal] = useState<{ courseId: string; subModule?: CourseSubModule } | null>(null);
  const [subModuleTitle, setSubModuleTitle] = useState('');
  const [subModuleDesc, setSubModuleDesc] = useState('');

  // Lesson state (Add & Edit)
  const [showAddLessonModal, setShowAddLessonModal] = useState<{ moduleId: string; subModuleId?: string } | null>(null); // holds moduleId and optional subModuleId
  const [editingLessonData, setEditingLessonData] = useState<{ moduleId: string; subModuleId?: string; lesson: Lesson } | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonSub, setLessonSub] = useState('');
  const [lessonDescription, setLessonDescription] = useState('');
  const [lessonDuration, setLessonDuration] = useState(20);
  const [lessonYtUrl, setLessonYtUrl] = useState('');
  const [lessonPdfTitle, setLessonPdfTitle] = useState('');
  const [lessonPdfUrl, setLessonPdfUrl] = useState('');
  const [lessonPdfSummary, setLessonPdfSummary] = useState('');
  const [pdfFileName, setPdfFileName] = useState('');
  const [lessonPdfEnabled, setLessonPdfEnabled] = useState(true);
  const [lessonModalTab, setLessonModalTab] = useState<'video' | 'quiz' | 'security'>('video');
  const [lessonCompletionMode, setLessonCompletionMode] = useState<LessonCompletionMode>('video_and_quiz');
  const [lessonIsComingSoon, setLessonIsComingSoon] = useState<boolean>(false);
  const [lessonComingSoonDate, setLessonComingSoonDate] = useState<string>('');
  const [lessonCustomBadges, setLessonCustomBadges] = useState<LessonBadge[]>([]);
  const [lessonIsCertificateMilestone, setLessonIsCertificateMilestone] = useState<boolean>(false);
  const [lessonGameTask, setLessonGameTask] = useState<LessonGameTask>({ enabled: false, url: '' });
  const [lessonQuiz, setLessonQuiz] = useState<QuizQuestion[]>([]);
  const [lessonPassingScore, setLessonPassingScore] = useState<number>(70);
  const [lessonPasswordLockEnabled, setLessonPasswordLockEnabled] = useState<boolean>(false);
  const [lessonUnlockPassword, setLessonUnlockPassword] = useState<string>('');
  const [showLessonUnlockPassword, setShowLessonUnlockPassword] = useState<boolean>(false);
  const [lessonFormError, setLessonFormError] = useState<string | null>(null);

  // Professor & pricing state for Add/Edit Module
  const [newModuleProfessorId, setNewModuleProfessorId] = useState('');
  const [newModuleCoProfessorIds, setNewModuleCoProfessorIds] = useState<string[]>([]);
  const [newModulePrice, setNewModulePrice] = useState<number>(0);
  const [newModuleIsFree, setNewModuleIsFree] = useState<boolean>(false);

  // Modal specifically for linking Professors / Pastors to a course
  const [courseToAssignProfessors, setCourseToAssignProfessors] = useState<CourseModule | null>(null);
  const [selectedCoProfIds, setSelectedCoProfIds] = useState<string[]>([]);
  const [coProfSearchTerm, setCoProfSearchTerm] = useState('');

  // Landing Page (Course Catalog Presentation) customization fields
  const [newModuleTagline, setNewModuleTagline] = useState('');
  const [newModuleCategory, setNewModuleCategory] = useState<'Louvor & Adoração' | 'Harmonia & Teoria' | 'Hinos da Harpa' | 'Worship Contemporâneo' | 'Ministério de Louvor'>('Louvor & Adoração');
  const [newModuleCoverImage, setNewModuleCoverImage] = useState('');
  const [newModuleBackdropImage, setNewModuleBackdropImage] = useState('');
  const [newModuleTrailerVideoId, setNewModuleTrailerVideoId] = useState('');
  const [newModuleBadgeText, setNewModuleBadgeText] = useState('');
  const [newModuleIsOriginal, setNewModuleIsOriginal] = useState<boolean>(false);
  const [newModuleIsComingSoon, setNewModuleIsComingSoon] = useState<boolean>(false);
  const [newModuleTagsStr, setNewModuleTagsStr] = useState('');
  const [newModuleFeaturesStr, setNewModuleFeaturesStr] = useState('');

  // Modal to add new professor/admin
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [addUserForm, setAddUserForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'professor' as UserRole,
    congregation: '',
    churchRole: ''
  });

  const students = users.filter(u => u.role === 'aluno');
  const visibleModules = adminUser.role === 'admin' 
    ? modules 
    : modules.filter(m => m.professorId === adminUser.id || !m.professorId);
  
  const allLessons = getPublishedLessons(visibleModules.flatMap(m => {
    if (m.subModules && m.subModules.length > 0) {
      return m.subModules.flatMap(sm => sm.lessons || []);
    }
    return m.lessons || [];
  }));

  // Stats calculations
  const totalStudents = students.length;
  const activeStudentsInCult = students.filter(s => Boolean(s.activeCodeUntil && new Date(s.activeCodeUntil) > new Date())).length;

  let totalCompletedLessons = 0;
  let totalQuizAttempts = 0;
  let totalQuizPasses = 0;

  students.forEach(s => {
    const prog = s.progress || {};
    allLessons.forEach(l => {
      if (!l?.id) return;
      const p = prog[l.id];
      if (!p) return;
      if (isLessonCompleted(l, p)) totalCompletedLessons++;
      if (lessonRequiresQuiz(l)) {
        if (p.quizPassed) {
          totalQuizPasses++;
        }
        if (p.attempts > 0 || p.quizPassed) {
          totalQuizAttempts += p.attempts || 1;
        }
      }
    });
  });

  const quizPassRate = totalQuizAttempts > 0 ? Math.round((totalQuizPasses / totalQuizAttempts) * 100) : 100;

  // Trigger manual or automatic system-wide course persistence
  const handleTriggerSaveSystem = async (customModules?: CourseModule[], successMessage?: string) => {
    const modulesToSync = customModules || modules;
    setIsSavingModules(true);
    try {
      onUpdateModules(modulesToSync);
      await syncModulesWithFirestore(modulesToSync);
      const timeStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastSavedTime(timeStr);
      setSaveSuccessFeedback(successMessage || 'Mudanças salvas no sistema e sincronizadas com o banco de dados com sucesso!');
      setTimeout(() => {
        setSaveSuccessFeedback(null);
      }, 5000);
    } catch (err) {
      console.error('Erro ao salvar módulos no sistema:', err);
    } finally {
      setIsSavingModules(false);
    }
  };

  // Chart Data for Recharts
  const chartModulePerformance = visibleModules.map(m => {
    let sumScore = 0;
    let count = 0;
    const modLessons = [
      ...(m.lessons || []),
      ...((m.subModules || []).flatMap(sm => sm.lessons || []))
    ];
    students.forEach(st => {
      modLessons.forEach(l => {
        if (!lessonRequiresQuiz(l)) return;
        const p = st.progress?.[l.id];
        if (p?.quizPassed) {
          sumScore += p.quizScore;
          count++;
        }
      });
    });
    return {
      name: m.title.split(':')[0] || m.title,
      mediaQuiz: count > 0 ? Math.round(sumScore / count) : 85,
      alunos: students.length
    };
  });

  const chartDailyActivity = [
    { dia: 'Seg', aulas: 12, quizzes: 10 },
    { dia: 'Ter', aulas: 18, quizzes: 15 },
    { dia: 'Qua', aulas: 25, quizzes: 22 },
    { dia: 'Qui', aulas: 45, quizzes: 40 },
    { dia: 'Sex', aulas: 30, quizzes: 28 },
    { dia: 'Sáb', aulas: 38, quizzes: 35 },
    { dia: 'Dom', aulas: 60, quizzes: 58 }
  ];

  // Filter students
  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.congregation.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Dedicated handlers to assign professors/pastors to a course
  const handleOpenAssignProfessorsModal = (course: CourseModule) => {
    setCourseToAssignProfessors(course);
    setSelectedCoProfIds(course.coProfessorIds || []);
    setCoProfSearchTerm('');
  };

  const handleToggleCoProfInModal = (userId: string) => {
    setSelectedCoProfIds(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const handleSaveCoProfessors = async () => {
    if (!courseToAssignProfessors) return;
    const names = selectedCoProfIds
      .map(id => users.find(u => u.id === id)?.name)
      .filter(Boolean) as string[];

    const updatedModules = modules.map(m =>
      m.id === courseToAssignProfessors.id
        ? {
            ...m,
            coProfessorIds: selectedCoProfIds,
            coProfessorNames: names
          }
        : m
    );

    setCourseToAssignProfessors(null);
    await handleTriggerSaveSystem(
      updatedModules,
      `Professores e Pastores relacionados ao curso "${courseToAssignProfessors.title}" atualizados com sucesso!`
    );
  };

  // Module Modal Handlers (Add & Edit)
  const handleOpenAddModuleModal = () => {
    setEditingModule(null);
    setNewModuleTitle('');
    setNewModuleDesc('');
    setNewModuleLevel('Iniciante');
    setNewModuleColorPaletteId('nordic_slate');
    setNewModuleProfessorId(adminUser.role === 'professor' ? adminUser.id : '');
    setNewModuleCoProfessorIds([]);
    setNewModulePrice(0);
    setNewModuleIsFree(false);
    
    // Reset landing page fields
    setNewModuleTagline('');
    setNewModuleCategory('Louvor & Adoração');
    setNewModuleCoverImage('');
    setNewModuleBackdropImage('');
    setNewModuleTrailerVideoId('');
    setNewModuleBadgeText('');
    setNewModuleIsOriginal(false);
    setNewModuleIsComingSoon(false);
    setNewModuleTagsStr('');
    setNewModuleFeaturesStr('');
    
    setShowAddModuleModal(true);
  };

  const handleOpenEditModuleModal = (mod: CourseModule) => {
    setEditingModule(mod);
    setNewModuleTitle(mod.title);
    setNewModuleDesc(mod.description || '');
    setNewModuleLevel((mod.level as any) || 'Iniciante');
    setNewModuleColorPaletteId(mod.colorPaletteId || 'nordic_slate');
    setNewModuleProfessorId(mod.professorId || '');
    setNewModuleCoProfessorIds(mod.coProfessorIds || []);
    setNewModulePrice(mod.price || 0);
    setNewModuleIsFree(mod.isFree || false);
    
    // Load landing page fields
    setNewModuleTagline(mod.tagline || '');
    setNewModuleCategory(mod.category || 'Louvor & Adoração');
    setNewModuleCoverImage(mod.coverImage || '');
    setNewModuleBackdropImage(mod.backdropImage || '');
    setNewModuleTrailerVideoId(mod.trailerVideoId || '');
    setNewModuleBadgeText(mod.badgeText || '');
    setNewModuleIsOriginal(mod.isOriginal || false);
    setNewModuleIsComingSoon(mod.isComingSoon || false);
    setNewModuleTagsStr(mod.tags ? mod.tags.join(', ') : '');
    setNewModuleFeaturesStr(mod.features ? mod.features.join('\n') : '');
    
    setShowAddModuleModal(true);
  };

  const handleChangeModulePaletteQuick = async (moduleId: string, newPaletteId: CourseThemeId) => {
    const targetMod = modules.find(m => m.id === moduleId);
    if (!targetMod) return;
    const themeObj = getCourseTheme(newPaletteId);
    const updatedModules = modules.map(m => m.id === moduleId ? { ...m, colorPaletteId: newPaletteId } : m);
    await handleTriggerSaveSystem(updatedModules, `Paleta do módulo "${targetMod.title}" alterada para "${themeObj.name}" com sucesso!`);
  };

  const handleSaveModuleForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModuleTitle.trim()) return;

    let updatedModules: CourseModule[];
    const resolvedProfessorId = adminUser.role === 'professor' ? adminUser.id : newModuleProfessorId || undefined;
    const resolvedProfessorName = adminUser.role === 'professor' ? adminUser.name : (users.find(u => u.id === newModuleProfessorId)?.name || undefined);
    
    const resolvedCoProfessorIds = newModuleCoProfessorIds;
    const resolvedCoProfessorNames = newModuleCoProfessorIds
      .map(id => users.find(u => u.id === id)?.name)
      .filter(Boolean) as string[];

    const landingPageFields = {
      tagline: newModuleTagline.trim() || undefined,
      category: newModuleCategory,
      coverImage: newModuleCoverImage.trim() || undefined,
      backdropImage: newModuleBackdropImage.trim() || undefined,
      trailerVideoId: newModuleTrailerVideoId.trim() || undefined,
      badgeText: newModuleBadgeText.trim() || undefined,
      isOriginal: newModuleIsOriginal,
      isComingSoon: newModuleIsComingSoon,
      tags: newModuleTagsStr ? newModuleTagsStr.split(',').map(t => t.trim()).filter(Boolean) : undefined,
      features: newModuleFeaturesStr ? newModuleFeaturesStr.split('\n').map(f => f.trim()).filter(Boolean) : undefined
    };

    if (editingModule) {
      // Edit existing module
      const updatedMod: CourseModule = {
        ...editingModule,
        title: newModuleTitle.trim(),
        description: newModuleDesc.trim() || 'Descrição do curso',
        level: newModuleLevel,
        colorPaletteId: newModuleColorPaletteId,
        professorId: resolvedProfessorId,
        professorName: resolvedProfessorName,
        coProfessorIds: resolvedCoProfessorIds,
        coProfessorNames: resolvedCoProfessorNames,
        price: Number(newModulePrice),
        isFree: newModuleIsFree,
        ...landingPageFields
      };
      updatedModules = modules.map(m => m.id === editingModule.id ? updatedMod : m);
      setShowAddModuleModal(false);
      setEditingModule(null);
      setNewModuleTitle('');
      setNewModuleDesc('');
      await handleTriggerSaveSystem(updatedModules, `Curso "${updatedMod.title}" atualizado e salvo no sistema com sucesso!`);
    } else {
      // Create new module
      const newMod: CourseModule = {
        id: `mod_${Date.now()}`,
        title: newModuleTitle.trim(),
        description: newModuleDesc.trim() || 'Descrição do curso',
        level: newModuleLevel,
        order: modules.length + 1,
        colorPaletteId: newModuleColorPaletteId,
        lessons: [],
        professorId: resolvedProfessorId,
        professorName: resolvedProfessorName,
        coProfessorIds: resolvedCoProfessorIds,
        coProfessorNames: resolvedCoProfessorNames,
        price: Number(newModulePrice),
        isFree: newModuleIsFree,
        ...landingPageFields
      };
      updatedModules = [...modules, newMod];
      setShowAddModuleModal(false);
      setEditingModule(null);
      setNewModuleTitle('');
      setNewModuleDesc('');
      await handleTriggerSaveSystem(updatedModules, `Novo curso "${newMod.title}" criado e salvo no sistema com sucesso!`);
    }
  };

  // Handlers for Lesson Modal
  const createDefaultQuizQuestion = (titleHint = ''): QuizQuestion => ({
    id: `q_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    question: titleHint ? `Qual o conceito principal abordado na aula "${titleHint}"?` : 'Nova pergunta de fixação da aula?',
    options: ['Opção Correta 1', 'Opção Incorreta 2', 'Opção Incorreta 3', 'Opção Incorreta 4'],
    correctOptionIndex: 0,
    explanation: 'Esta é a resposta correta de acordo com o conteúdo ensinado na aula.'
  });

  const handleOpenNewLessonModal = (moduleId: string, subModuleId?: string) => {
    setShowAddLessonModal({ moduleId, subModuleId });
    setEditingLessonData(null);
    setLessonModalTab('video');
    setLessonFormError(null);
    setLessonTitle('');
    setLessonSub('');
    setLessonDescription('');
    setLessonDuration(20);
    setLessonYtUrl('');
    setLessonPdfTitle('');
    setLessonPdfUrl('');
    setLessonPdfSummary('');
    setPdfFileName('');
    setLessonPdfEnabled(true);
    setLessonCompletionMode('video_and_quiz');
    setLessonIsComingSoon(false);
    setLessonComingSoonDate('');
    setLessonCustomBadges([]);
    setLessonIsCertificateMilestone(false);
    setLessonGameTask({ enabled: false, url: '' });
    setLessonQuiz([createDefaultQuizQuestion()]);
    setLessonPassingScore(70);
    setLessonPasswordLockEnabled(false);
    setLessonUnlockPassword('');
    setShowLessonUnlockPassword(false);
  };

  const handleOpenEditLessonModal = (moduleId: string, lesson: Lesson, subModuleId?: string) => {
    setShowAddLessonModal({ moduleId, subModuleId });
    setEditingLessonData({ moduleId, subModuleId, lesson });
    setLessonModalTab('video');
    setLessonFormError(null);
    setLessonTitle(lesson.title);
    setLessonSub(lesson.subtitle || '');
    setLessonDescription(lesson.description || '');
    setLessonDuration(lesson.durationMinutes || 20);
    setLessonYtUrl(lesson.youtubeUrl || '');
    setLessonPdfTitle(lesson.pdfTitle || '');
    setLessonPdfUrl(lesson.pdfUrl || '');
    setLessonPdfSummary(lesson.pdfSummary || '');
    setPdfFileName(lesson.pdfUrl && lesson.pdfUrl.startsWith('data:') ? (lesson.pdfTitle || 'pdf_anexado.pdf') : '');
    setLessonPdfEnabled(lesson.pdfEnabled !== false);
    setLessonQuiz(
      lesson.quiz && lesson.quiz.length > 0
        ? lesson.quiz.map(q => ({ ...q, options: [...(q.options || ['', '', '', ''])] }))
        : [createDefaultQuizQuestion(lesson.title)]
    );
    setLessonPassingScore(
      typeof lesson.passingScorePercentage === 'number'
        ? Math.min(100, Math.max(0, lesson.passingScorePercentage))
        : 70
    );
    setLessonCompletionMode(lesson.completionMode || 'video_and_quiz');
    setLessonIsComingSoon(Boolean(lesson.isComingSoon));
    setLessonComingSoonDate(lesson.comingSoonDate || '');
    setLessonCustomBadges(
      Array.isArray(lesson.customBadges)
        ? lesson.customBadges.map((b) => ({
            id: b.id || `badge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            text: b.text || '',
            color: sanitizeBadgeHexColor(b.color)
          }))
        : []
    );
    setLessonIsCertificateMilestone(Boolean(lesson.isCertificateMilestone));
    setLessonGameTask({
      enabled: Boolean(lesson.gameTask?.enabled),
      url: lesson.gameTask?.url || ''
    });
    setLessonPasswordLockEnabled(Boolean(lesson.passwordLockEnabled));
    setLessonUnlockPassword(lesson.unlockPassword || '');
    setShowLessonUnlockPassword(false);
  };

  const handleAddLessonQuizQuestion = () => {
    setLessonFormError(null);
    setLessonQuiz(prev => [...prev, createDefaultQuizQuestion()]);
  };

  const handleUpdateLessonQuizQuestion = (qIndex: number, updated: Partial<QuizQuestion>) => {
    setLessonQuiz(prev => prev.map((q, idx) => (idx === qIndex ? { ...q, ...updated } : q)));
  };

  const handleUpdateLessonQuizOption = (qIndex: number, optIndex: number, value: string) => {
    setLessonQuiz(prev =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const nextOpts = [...q.options];
        nextOpts[optIndex] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const handleDeleteLessonQuizQuestion = (qIndex: number) => {
    if (lessonQuiz.length <= 1) {
      setLessonFormError('A aula deve possuir pelo menos 1 pergunta no quiz.');
      return;
    }
    setLessonFormError(null);
    setLessonQuiz(prev => prev.filter((_, idx) => idx !== qIndex));
  };

  const handleImportAdminQuizQuestions = (imported: QuizQuestion[], mode: 'append' | 'replace') => {
    setLessonFormError(null);
    if (mode === 'replace') {
      setLessonQuiz(imported);
      return;
    }
    setLessonQuiz(prev => {
      const onlyBlankPlaceholder =
        prev.length === 1 &&
        prev[0].question.trim() === 'Nova pergunta de fixação?';
      return onlyBlankPlaceholder ? imported : [...prev, ...imported];
    });
  };

  const handleSplitSingleAdminQuizQuestion = (qIndex: number) => {
    const target = lessonQuiz[qIndex];
    if (!target) return;
    const parsed = parseQuizWithLocalAI(target.question);
    if (parsed.questions.length === 0) return;

    const [first, ...rest] = parsed.questions;
    setLessonQuiz(prev => {
      const next = [...prev];
      next[qIndex] = {
        ...next[qIndex],
        question: first.question,
        options: first.options,
        correctOptionIndex: first.correctOptionIndex,
        explanation: first.explanation || next[qIndex].explanation
      };
      if (rest.length > 0) {
        const extraQuestions: QuizQuestion[] = rest.map((pq, i) => ({
          id: `q_admin_split_${Date.now()}_${i}`,
          question: pq.question,
          options: pq.options,
          correctOptionIndex: pq.correctOptionIndex,
          explanation: pq.explanation || ''
        }));
        next.splice(qIndex + 1, 0, ...extraQuestions);
      }
      return next;
    });
    setLessonFormError(null);
  };

  const handlePdfFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setLessonFormError('Por favor, escolha um arquivo PDF válido.');
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        setLessonFormError('O arquivo PDF ultrapassa o limite de 15MB.');
        return;
      }
      setLessonFormError(null);
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setLessonPdfUrl(result);
        setPdfFileName(file.name);
        if (!lessonPdfTitle || lessonPdfTitle === 'Apostila de Apoio da Aula.pdf') {
          setLessonPdfTitle(file.name);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Save Lesson Handler (Add or Edit)
  const handleSaveLesson = async () => {
    if (!showAddLessonModal) return;
    const { moduleId, subModuleId } = showAddLessonModal;

    if (!lessonTitle.trim()) {
      setLessonFormError('Por favor, informe o título da aula na aba 1. Vídeo & Material PDF.');
      setLessonModalTab('video');
      return;
    }

    const sanitizedQuiz = lessonQuiz.map(q => ({
      ...q,
      question: q.question.trim(),
      options: q.options.map(opt => opt.trim()),
      explanation: (q.explanation || '').trim()
    }));

    if (
      lessonCompletionMode === 'video_and_quiz' &&
      (sanitizedQuiz.length === 0 ||
        sanitizedQuiz.some(q => !q.question || q.options.some(opt => !opt)))
    ) {
      setLessonFormError('Preencha o enunciado e todas as alternativas de cada pergunta do Quiz.');
      setLessonModalTab('quiz');
      return;
    }

    const clampedPassingScore = Math.min(100, Math.max(0, Math.round(Number(lessonPassingScore) || 0)));

    if (lessonPasswordLockEnabled && !lessonUnlockPassword.trim()) {
      setLessonFormError('Informe uma senha de desbloqueio para esta aula ou desative a proteção por senha.');
      setLessonModalTab('security');
      return;
    }

    const safeGameUrl = sanitizeSafeExternalUrl(lessonGameTask.url);
    if (lessonGameTask.enabled && !safeGameUrl) {
      setLessonFormError('Informe um link válido (começando com http:// ou https://) para o joguinho ou desative a opção.');
      setLessonModalTab('video');
      return;
    }
    const resolvedGameTask: LessonGameTask | undefined =
      lessonGameTask.enabled && safeGameUrl
        ? { enabled: true, url: safeGameUrl }
        : undefined;

    setLessonFormError(null);

    // Accurately extract YouTube Video ID or allow completely empty video
    const trimmedYtUrl = lessonYtUrl.trim();
    const extractedYtId = extractYouTubeVideoId(trimmedYtUrl);
    const finalYtUrl = extractedYtId
      ? (trimmedYtUrl.startsWith('http') ? trimmedYtUrl : formatYouTubeWatchUrl(extractedYtId))
      : (trimmedYtUrl || '');

    // Accurately handle PDF attachments or allow completely removing PDF
    const trimmedPdfUrl = lessonPdfUrl.trim();
    const trimmedPdfTitle = lessonPdfTitle.trim();
    const finalPdfTitle = trimmedPdfTitle || (trimmedPdfUrl ? 'Apostila de Apoio da Aula.pdf' : '');

    let updated: CourseModule[];
    const isEditing = Boolean(editingLessonData);

    const sanitizedBadges: LessonBadge[] = lessonCustomBadges
      .map((b) => ({
        id: b.id || `badge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: b.text.trim(),
        color: sanitizeBadgeHexColor(b.color)
      }))
      .filter((b) => b.text.length > 0);
    const canManageBadges = adminUser.role === 'admin' || adminUser.role === 'professor';
    const canManageMilestone = adminUser.role === 'admin';

    if (isEditing && editingLessonData) {
      // Edit existing lesson
      const resolvedBadges = canManageBadges
        ? (sanitizedBadges.length > 0 ? sanitizedBadges : undefined)
        : editingLessonData.lesson.customBadges;
      const resolvedMilestone = canManageMilestone
        ? (lessonIsCertificateMilestone ? true : undefined)
        : editingLessonData.lesson.isCertificateMilestone;

      const updatedLesson: Lesson = {
        ...editingLessonData.lesson,
        title: lessonTitle.trim(),
        subtitle: lessonSub.trim() || 'Subtítulo da aula',
        description: lessonDescription.trim() || '',
        durationMinutes: Number(lessonDuration) || 20,
        youtubeUrl: finalYtUrl,
        youtubeVideoId: extractedYtId || undefined,
        pdfTitle: finalPdfTitle,
        pdfUrl: trimmedPdfUrl,
        pdfSummary: lessonPdfSummary.trim(),
        pdfEnabled: lessonPdfEnabled,
        completionMode: lessonCompletionMode,
        isComingSoon: lessonIsComingSoon,
        comingSoonDate: lessonIsComingSoon && lessonComingSoonDate.trim() ? lessonComingSoonDate.trim() : undefined,
        customBadges: resolvedBadges,
        isCertificateMilestone: resolvedMilestone,
        gameTask: resolvedGameTask,
        quiz: sanitizedQuiz,
        passingScorePercentage: clampedPassingScore,
        passwordLockEnabled: lessonPasswordLockEnabled,
        unlockPassword: lessonPasswordLockEnabled ? lessonUnlockPassword.trim() : undefined
      };

      updated = modules.map(m => {
        if (m.id === moduleId) {
          const clearOtherMilestones = (l: Lesson) =>
            resolvedMilestone && l.id !== editingLessonData.lesson.id && l.isCertificateMilestone
              ? { ...l, isCertificateMilestone: undefined }
              : l;

          return {
            ...m,
            lessons: m.lessons.map(l =>
              !subModuleId && l.id === editingLessonData.lesson.id ? updatedLesson : clearOtherMilestones(l)
            ),
            subModules: (m.subModules || []).map(sm => ({
              ...sm,
              lessons: sm.lessons.map(l =>
                subModuleId === sm.id && l.id === editingLessonData.lesson.id
                  ? updatedLesson
                  : clearOtherMilestones(l)
              )
            }))
          };
        }
        return m;
      });
    } else {
      // Create new lesson
      const newLes: Lesson = {
        id: `les_${Date.now()}`,
        moduleId,
        title: lessonTitle.trim(),
        subtitle: lessonSub.trim() || 'Subtítulo da aula',
        description: lessonDescription.trim() || '',
        durationMinutes: Number(lessonDuration) || 20,
        youtubeUrl: finalYtUrl,
        youtubeVideoId: extractedYtId || undefined,
        pdfTitle: finalPdfTitle,
        pdfUrl: trimmedPdfUrl,
        pdfSummary: lessonPdfSummary.trim(),
        pdfEnabled: lessonPdfEnabled,
        chordsHighlight: ['C', 'G', 'Am', 'F'],
        order: 10,
        completionMode: lessonCompletionMode,
        isComingSoon: lessonIsComingSoon,
        comingSoonDate: lessonIsComingSoon && lessonComingSoonDate.trim() ? lessonComingSoonDate.trim() : undefined,
        customBadges: canManageBadges && sanitizedBadges.length > 0 ? sanitizedBadges : undefined,
        isCertificateMilestone: canManageMilestone && lessonIsCertificateMilestone ? true : undefined,
        gameTask: resolvedGameTask,
        quiz: sanitizedQuiz,
        passingScorePercentage: clampedPassingScore,
        passwordLockEnabled: lessonPasswordLockEnabled,
        unlockPassword: lessonPasswordLockEnabled ? lessonUnlockPassword.trim() : undefined
      };

      updated = modules.map(m => {
        if (m.id === moduleId) {
          const clearOtherMilestones = (l: Lesson) =>
            newLes.isCertificateMilestone && l.isCertificateMilestone
              ? { ...l, isCertificateMilestone: undefined }
              : l;

          const baseLessons = m.lessons.map(clearOtherMilestones);
          const baseSubModules = (m.subModules || []).map(sm => ({
            ...sm,
            lessons: sm.lessons.map(clearOtherMilestones)
          }));

          if (subModuleId) {
            return {
              ...m,
              lessons: baseLessons,
              subModules: baseSubModules.map(sm =>
                sm.id === subModuleId
                  ? { ...sm, lessons: [...sm.lessons, newLes] }
                  : sm
              )
            };
          } else {
            return {
              ...m,
              lessons: [...baseLessons, newLes],
              subModules: baseSubModules
            };
          }
        }
        return m;
      });
    }

    setShowAddLessonModal(null);
    setEditingLessonData(null);
    await handleTriggerSaveSystem(
      updated,
      isEditing
        ? `Aula "${lessonTitle.trim()}" atualizada e salva no sistema com sucesso!`
        : `Nova aula "${lessonTitle.trim()}" criada e salva no sistema com sucesso!`
    );
  };

  const handleToggleLessonComingSoon = async (moduleId: string, lesson: Lesson, subModuleId?: string) => {
    const nextValue = !lesson.isComingSoon;
    const updated = modules.map(m => {
      if (m.id !== moduleId) return m;
      if (subModuleId) {
        return {
          ...m,
          subModules: (m.subModules || []).map(sm =>
            sm.id === subModuleId
              ? {
                  ...sm,
                  lessons: (sm.lessons || []).map(l =>
                    l.id === lesson.id
                      ? { ...l, isComingSoon: nextValue, comingSoonDate: nextValue ? l.comingSoonDate : undefined }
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
          l.id === lesson.id
            ? { ...l, isComingSoon: nextValue, comingSoonDate: nextValue ? l.comingSoonDate : undefined }
            : l
        )
      };
    });
    await handleTriggerSaveSystem(
      updated,
      nextValue
        ? `Aula "${lesson.title}" marcada como Em Breve.`
        : `Aula "${lesson.title}" publicada novamente.`
    );
  };

  const COURSE_PRESETS = [
    {
      label: '🎸 Curso de Guitarra Worship',
      title: 'Curso de Guitarra Worship no Louvor',
      desc: 'Do iniciante ao avançado: pegada gospel, acordes abertos, voicings de adoração, riffs e ambiência com delays e reverbs.',
      level: 'Intermediário' as const,
      category: 'Worship Contemporâneo' as const,
      tagline: 'Domine a guitarra e conduza a igreja em adoração profunda',
      coverImage: 'https://images.unsplash.com/photo-1550291652-6ea9114a47b1?w=800&auto=format&fit=crop&q=80',
      backdropImage: 'https://images.unsplash.com/photo-1550291652-6ea9114a47b1?w=1600&auto=format&fit=crop&q=80',
      trailerVideoId: 'J---aiyznGQ',
      tags: ['#Guitarra', '#Worship', '#Louvor', '#Efeitos'],
      colorPaletteId: 'nordic_slate' as const
    },
    {
      label: '🥁 Curso de Bateria no Louvor',
      title: 'Curso de Bateria para Ministérios de Louvor',
      desc: 'Técnica de baquetas, dinâmicas de culto, condução suave em adoração e viradas precisas para o louvor congregacional.',
      level: 'Iniciante' as const,
      category: 'Ministério de Louvor' as const,
      tagline: 'Ritmo, precisão e unção na condução do louvor',
      coverImage: 'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=800&auto=format&fit=crop&q=80',
      backdropImage: 'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=1600&auto=format&fit=crop&q=80',
      trailerVideoId: 'J---aiyznGQ',
      tags: ['#Bateria', '#Groove', '#Louvor', '#Dinâmica'],
      colorPaletteId: 'nordic_slate' as CourseThemeId
    },
    {
      label: '🎸 Curso de Contrabaixo Gospel',
      title: 'Curso de Contrabaixo para Louvor & Adoração',
      desc: 'Fundamentos do groove congregacional, escalas pentatônicas, condução harmônica, preenchimento e notas de passagem.',
      level: 'Intermediário' as const,
      category: 'Louvor & Adoração' as const,
      tagline: 'A base sólida e expressiva que sustenta o louvor',
      coverImage: 'https://images.unsplash.com/photo-1559418386-8bba9c5ec89d?w=800&auto=format&fit=crop&q=80',
      backdropImage: 'https://images.unsplash.com/photo-1559418386-8bba9c5ec89d?w=1600&auto=format&fit=crop&q=80',
      trailerVideoId: 'J---aiyznGQ',
      tags: ['#Baixo', '#Groove', '#Harmonia', '#Slap'],
      colorPaletteId: 'nordic_slate' as CourseThemeId
    },
    {
      label: '🎤 Curso de Vocal & Backing Vocal',
      title: 'Curso de Canto e Backing Vocal na Igreja',
      desc: 'Aquecimento vocal, afinação precisa, divisão de vozes (soprano, contralto, tenor), interpretação e saúde vocal.',
      level: 'Iniciante' as const,
      category: 'Louvor & Adoração' as const,
      tagline: 'Vozes afinadas e harmonizadas para o Reino de Deus',
      coverImage: 'https://images.unsplash.com/photo-1516280440503-6618a03f4aa1?w=800&auto=format&fit=crop&q=80',
      backdropImage: 'https://images.unsplash.com/photo-1516280440503-6618a03f4aa1?w=1600&auto=format&fit=crop&q=80',
      trailerVideoId: 'J---aiyznGQ',
      tags: ['#Canto', '#Voz', '#BackingVocal', '#HarmoniaVocal'],
      colorPaletteId: 'nordic_slate' as CourseThemeId
    },
    {
      label: '🎹 Curso de Teclado Louvor do Zero',
      title: 'Curso de Teclado do Zero ao Altar',
      desc: 'Aprenda do zero absoluto: formação de acordes, cifras da harpa e do louvor moderno, ritmos e técnicas com teclado interativo.',
      level: 'Iniciante' as const,
      category: 'Louvor & Adoração' as const,
      tagline: 'Toque seu primeiro hino de louvor em poucas semanas',
      coverImage: 'https://images.unsplash.com/photo-1520523839898-507127053c37?w=800&auto=format&fit=crop&q=80',
      backdropImage: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1600&auto=format&fit=crop&q=80',
      trailerVideoId: 'J---aiyznGQ',
      tags: ['#Teclado', '#Piano', '#Louvor', '#HarpaCristã'],
      colorPaletteId: 'nordic_slate' as const
    }
  ];

  const handleApplyPresetToNewCourse = (preset: typeof COURSE_PRESETS[0]) => {
    setNewModuleTitle(preset.title);
    setNewModuleDesc(preset.desc);
    setNewModuleLevel(preset.level);
    setNewModuleCategory(preset.category);
    setNewModuleTagline(preset.tagline);
    setNewModuleCoverImage(preset.coverImage);
    setNewModuleBackdropImage(preset.backdropImage);
    setNewModuleTrailerVideoId(preset.trailerVideoId);
    setNewModuleTagsStr(preset.tags.join(', '));
    setNewModuleColorPaletteId(preset.colorPaletteId);
  };

  // SubModule (Módulos do Curso) Handlers
  const handleOpenAddSubModuleModal = (courseId: string, subModule?: CourseSubModule) => {
    setShowAddSubModuleModal({ courseId, subModule });
    if (subModule) {
      setSubModuleTitle(subModule.title);
      setSubModuleDesc(subModule.description || '');
    } else {
      setSubModuleTitle('');
      setSubModuleDesc('');
    }
  };

  const handleSaveSubModuleForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showAddSubModuleModal || !subModuleTitle.trim()) return;
    const { courseId, subModule } = showAddSubModuleModal;

    const targetCourse = modules.find(m => m.id === courseId);
    if (!targetCourse) return;

    let updatedSubModules: CourseSubModule[];
    if (subModule) {
      // Edit existing subModule
      updatedSubModules = (targetCourse.subModules || []).map(sm => 
        sm.id === subModule.id 
          ? { ...sm, title: subModuleTitle.trim(), description: subModuleDesc.trim() || 'Descrição do módulo' }
          : sm
      );
    } else {
      // Create new subModule
      const newSub: CourseSubModule = {
        id: `sub_mod_${Date.now()}`,
        title: subModuleTitle.trim(),
        description: subModuleDesc.trim() || 'Descrição do módulo',
        order: (targetCourse.subModules?.length || 0) + 1,
        lessons: []
      };
      updatedSubModules = [...(targetCourse.subModules || []), newSub];
    }

    const updatedModules = modules.map(m => m.id === courseId ? { ...m, subModules: updatedSubModules } : m);
    setShowAddSubModuleModal(null);
    setSubModuleTitle('');
    setSubModuleDesc('');
    await handleTriggerSaveSystem(
      updatedModules, 
      subModule 
        ? `Módulo "${subModuleTitle.trim()}" atualizado com sucesso!` 
        : `Novo módulo "${subModuleTitle.trim()}" adicionado ao curso!`
    );
  };

  const handleDeleteSubModule = (courseId: string, subModuleId: string, subModuleTitle: string) => {
    setSubModuleToDelete({ courseId, subModuleId, title: subModuleTitle });
  };

  const handleConfirmDeleteSubModule = async () => {
    if (!subModuleToDelete) return;
    const { courseId, subModuleId, title } = subModuleToDelete;
    const targetCourse = modules.find(m => m.id === courseId);
    if (!targetCourse) {
      setSubModuleToDelete(null);
      return;
    }

    const updatedSubModules = (targetCourse.subModules || []).filter(sm => sm.id !== subModuleId);
    const updatedModules = modules.map(m => m.id === courseId ? { ...m, subModules: updatedSubModules } : m);
    setSubModuleToDelete(null);
    await handleTriggerSaveSystem(updatedModules, `Módulo "${title}" excluído com sucesso!`);
  };

  const handleMoveSubModuleInline = async (courseId: string, subModuleIndex: number, direction: 'up' | 'down') => {
    const targetCourse = modules.find(m => m.id === courseId);
    if (!targetCourse || !targetCourse.subModules) return;

    const targetSubIdx = direction === 'up' ? subModuleIndex - 1 : subModuleIndex + 1;
    if (targetSubIdx < 0 || targetSubIdx >= targetCourse.subModules.length) return;

    const subList = [...targetCourse.subModules];
    const [moved] = subList.splice(subModuleIndex, 1);
    subList.splice(targetSubIdx, 0, moved);

    const reindexedSubs = subList.map((sm, idx) => ({ ...sm, order: idx + 1 }));
    const updatedModules = modules.map(m => m.id === courseId ? { ...m, subModules: reindexedSubs } : m);
    await handleTriggerSaveSystem(updatedModules, `Ordem do módulo "${moved.title}" alterada para #${targetSubIdx + 1}!`);
  };

  // Delete Module Handler
  const handleDeleteModule = (moduleId: string, moduleTitle: string) => {
    setModuleToDelete({ id: moduleId, title: moduleTitle });
  };

  // Delete Lesson Handler
  const handleDeleteLesson = (moduleId: string, lessonId: string, lessonTitle: string) => {
    setLessonToDelete({ moduleId, lessonId, title: lessonTitle });
  };

  // Confirm delete module and sync with system
  const handleConfirmDeleteModule = async () => {
    if (!moduleToDelete) return;
    const targetId = moduleToDelete.id;
    const targetTitle = moduleToDelete.title;
    const remainingModules = modules.filter(m => m.id !== targetId);
    setModuleToDelete(null);
    try {
      await deleteModuleFromFirestore(targetId);
    } catch (e) {
      console.warn('Erro ao deletar documento individual:', e);
    }
    await handleTriggerSaveSystem(remainingModules, `Curso "${targetTitle}" excluído e mudanças salvas no sistema com sucesso!`);
  };

  // Confirm delete lesson and sync with system (handles both root lessons & subModule lessons)
  const handleConfirmDeleteLesson = async () => {
    if (!lessonToDelete) return;
    const targetTitle = lessonToDelete.title;
    const updated = modules.map(m => {
      if (m.id === lessonToDelete.moduleId) {
        return {
          ...m,
          lessons: (m.lessons || []).filter(l => l.id !== lessonToDelete.lessonId),
          subModules: (m.subModules || []).map(sm => ({
            ...sm,
            lessons: (sm.lessons || []).filter(l => l.id !== lessonToDelete.lessonId)
          }))
        };
      }
      return m;
    });
    setLessonToDelete(null);
    await handleTriggerSaveSystem(updated, `Aula "${targetTitle}" excluída e mudanças salvas no sistema com sucesso!`);
  };

  // Reordering handlers
  const [isReorderModalOpen, setIsReorderModalOpen] = useState(false);

  const handleMoveModuleInline = async (moduleIndex: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? moduleIndex - 1 : moduleIndex + 1;
    if (targetIndex < 0 || targetIndex >= modules.length) return;

    const list = [...modules];
    const [moved] = list.splice(moduleIndex, 1);
    list.splice(targetIndex, 0, moved);

    const reindexed = list.map((m, idx) => ({
      ...m,
      order: idx + 1
    }));

    await handleTriggerSaveSystem(reindexed, `Ordem do curso "${moved.title}" alterada para #${targetIndex + 1}!`);
  };

  const handleMoveLessonInline = async (moduleId: string, lessonIndex: number, direction: 'up' | 'down', subModuleId?: string) => {
    const modIdx = modules.findIndex(m => m.id === moduleId);
    if (modIdx === -1) return;

    const targetModule = modules[modIdx];
    let updatedModule: CourseModule;

    if (subModuleId && targetModule.subModules) {
      const subIdx = targetModule.subModules.findIndex(sm => sm.id === subModuleId);
      if (subIdx === -1) return;
      const targetSub = targetModule.subModules[subIdx];
      const lessons = [...(targetSub.lessons || [])];
      const targetLessonIdx = direction === 'up' ? lessonIndex - 1 : lessonIndex + 1;
      if (targetLessonIdx < 0 || targetLessonIdx >= lessons.length) return;
      const [movedLesson] = lessons.splice(lessonIndex, 1);
      lessons.splice(targetLessonIdx, 0, movedLesson);

      const updatedSubModules = [...targetModule.subModules];
      updatedSubModules[subIdx] = { ...targetSub, lessons };
      updatedModule = { ...targetModule, subModules: updatedSubModules };
    } else {
      const lessons = [...(targetModule.lessons || [])];
      const targetLessonIdx = direction === 'up' ? lessonIndex - 1 : lessonIndex + 1;
      if (targetLessonIdx < 0 || targetLessonIdx >= lessons.length) return;
      const [movedLesson] = lessons.splice(lessonIndex, 1);
      lessons.splice(targetLessonIdx, 0, movedLesson);
      updatedModule = { ...targetModule, lessons };
    }

    const list = [...modules];
    list[modIdx] = updatedModule;
    await handleTriggerSaveSystem(list, `Ordem da aula alterada!`);
  };

  const adminTheme = getCourseTheme(appThemes?.adminThemeId || 'nordic_slate');

  return (
    <div className="space-y-8 pb-12">
      {/* Admin Header Banner */}
      <div className="bg-sky-50 rounded-2xl sm:rounded-3xl p-4 sm:p-8 text-slate-900 border-2 border-sky-200 shadow-sm relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-15 pointer-events-none transform translate-x-10 -translate-y-10 text-sky-200">
          <Church className="w-80 h-80" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-100 text-sky-950 rounded-full border border-sky-300 text-[10px] sm:text-xs font-bold max-w-full">
              <Shield className="w-3.5 h-3.5 shrink-0 text-sky-700" />
              <span className="truncate sm:whitespace-normal">Painel do Administrador & Coordenador de Ensino</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-black text-sky-950 tracking-tight leading-tight sm:leading-none">
              Monitoramento Completo da Plataforma EAD
            </h1>
            <p className="text-xs sm:text-sm text-slate-800 max-w-xl font-bold">
              Monitore a evolução dos alunos em tempo real, gerencie conteúdos, vídeos do YouTube, quizzes e usuários.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-sky-200 shrink-0 w-full sm:w-auto shadow-xs">
            <div className="flex items-center gap-3">
              <img
                src={adminUser.avatar}
                alt={adminUser.name}
                className="w-12 h-12 rounded-full border-2 border-sky-600 object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="font-bold text-sm text-sky-950 truncate">{adminUser.name}</p>
                <p className="text-xs text-slate-700 font-bold truncate">{adminUser.congregation}</p>
                <span className="text-[10px] bg-sky-600 text-white font-extrabold px-2 py-0.5 rounded-md mt-1 inline-block">
                  Administrador Geral
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Total de Alunos</span>
            <div className="p-2 bg-sky-50 text-sky-600 rounded-xl border border-sky-100">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900">{totalStudents}</p>
          <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Membros ativos no aprendizado
          </p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Acessos Liberados</span>
            <div className="p-2 bg-sky-50 text-sky-600 rounded-xl border border-sky-100">
              <KeyRound className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-sky-950">{activeStudentsInCult}</p>
          <p className="text-xs text-sky-700 font-semibold mt-1">
            Alunos com acesso ativo
          </p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Aulas Assistidas</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900">{totalCompletedLessons}</p>
          <p className="text-xs text-slate-500 font-medium mt-1">Em todos os módulos</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Taxa de Aprov. em Quizzes</span>
            <div className="p-2 bg-sky-50 text-sky-600 rounded-xl border border-sky-100">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900">{quizPassRate}%</p>
          <p className="text-xs text-sky-700 font-semibold mt-1">Média geral dos alunos</p>
        </div>
      </div>

      {/* Main Admin Navigation Tabs */}
      <HorizontalScrollContainer
        ariaLabel="Abas principais do administrador"
        className="border-b border-slate-200 pb-1.5"
        scrollClassName="flex flex-nowrap w-full max-w-full whitespace-nowrap"
        variant="compact"
      >
        <button
          id="btn-admin-tab-reports"
          onClick={() => setActiveTab('reports')}
          className={`px-5 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'reports'
              ? `${adminTheme.tabActiveBorder} ${adminTheme.tabActiveText} ${adminTheme.tabActiveBg}`
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>Relatórios e Desempenho em Tempo Real</span>
        </button>

        <button
          id="btn-admin-tab-content"
          onClick={() => setActiveTab('content')}
          className={`px-5 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'content'
              ? `${adminTheme.tabActiveBorder} ${adminTheme.tabActiveText} ${adminTheme.tabActiveBg}`
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Gestão de Conteúdos, Vídeos e Quizzes</span>
        </button>

        <button
          id="btn-admin-tab-vendas"
          onClick={() => setActiveTab('vendas')}
          className={`px-5 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'vendas'
              ? `${adminTheme.tabActiveBorder} ${adminTheme.tabActiveText} ${adminTheme.tabActiveBg}`
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Vincular, Vender & Acessos</span>
        </button>

        {adminUser.role === 'admin' && (
          <>
            <button
              id="btn-admin-tab-users"
              onClick={() => setActiveTab('users')}
              className={`px-5 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 ${
                activeTab === 'users'
                  ? `${adminTheme.tabActiveBorder} ${adminTheme.tabActiveText} ${adminTheme.tabActiveBg}`
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Gestão de Usuários e Permissões</span>
            </button>

            <button
              id="btn-admin-tab-pastores"
              onClick={() => setActiveTab('pastores')}
              className={`px-5 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 ${
                activeTab === 'pastores'
                  ? `${adminTheme.tabActiveBorder} ${adminTheme.tabActiveText} ${adminTheme.tabActiveBg}`
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Church className="w-4 h-4" />
              <span>Pastores & Afiliados</span>
            </button>

            <button
              id="btn-admin-tab-logins"
              onClick={() => setActiveTab('logins')}
              className={`px-5 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 ${
                activeTab === 'logins'
                  ? `${adminTheme.tabActiveBorder} ${adminTheme.tabActiveText} ${adminTheme.tabActiveBg}`
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Histórico de Logins</span>
            </button>

            <button
              id="btn-admin-tab-ads"
              onClick={() => setActiveTab('ads')}
              className={`px-5 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 ${
                activeTab === 'ads'
                  ? `${adminTheme.tabActiveBorder} ${adminTheme.tabActiveText} ${adminTheme.tabActiveBg}`
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <HeartHandshake className="w-4 h-4 text-sky-600" />
              <span>Anúncios & Ofertas</span>
            </button>

            <button
              id="btn-admin-tab-backup"
              onClick={() => setActiveTab('backup')}
              className={`px-5 py-3 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 shrink-0 ${
                activeTab === 'backup'
                  ? `${adminTheme.tabActiveBorder} ${adminTheme.tabActiveText} ${adminTheme.tabActiveBg}`
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Database className="w-4 h-4 text-sky-600" />
              <span>Backup & Restauração</span>
            </button>
          </>
        )}
      </HorizontalScrollContainer>

      {/* TAB: BACKUP & RESTAURAÇÃO */}
      {activeTab === 'backup' && adminUser.role === 'admin' && (
        <AdminBackupSection
          adminUser={adminUser}
          users={users}
          modules={modules}
          pastorCodes={pastorCodes}
          offerings={offerings}
          adConfig={adConfig}
          onBackupRestored={onBackupRestored}
        />
      )}

      {/* TAB: ANÚNCIOS & OFERTAS */}
      {activeTab === 'ads' && adConfig && (
        <AdminAdSection
          adConfig={adConfig}
          offerings={offerings}
          students={students}
          onSaveAdConfig={onSaveAdConfig}
          onApproveOffering={onApproveOffering}
          onRejectOffering={onRejectOffering}
          onAddManualOffering={onAddManualOffering}
        />
      )}

      {/* TAB: PASTORES & AFILIADOS */}
      {activeTab === 'pastores' && (
        <div className="space-y-8 animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Church className="w-5 h-5 text-sky-600" />
                  Dashboard de Pastores & Alunos Afiliados
                </h3>
                <p className="text-xs text-slate-500">Visão completa de todos os pastores, permissões concedidas e o progresso dos alunos afiliados.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold bg-sky-50 text-sky-900 px-3 py-1 rounded-xl border border-sky-200">
                  {users.filter(u => u.role === 'pastor').length} Pastor(es) Cadastrados
                </span>
              </div>
            </div>

            {/* Pastors List & Details */}
            <div className="space-y-6">
              {users.filter(u => u.role === 'pastor').map(pastor => {
                const affiliatedStudents = users.filter(u => u.affiliatedPastorId === pastor.id);
                const codesByPastor = (pastorCodes || []).filter(c => c.createdBy === pastor.id);
                const totalUsages = codesByPastor.reduce((sum, c) => sum + (c.usagesCount || 0), 0);
                const activeAffiliatesCount = affiliatedStudents.filter(s => Boolean(s.activeCodeUntil && new Date(s.activeCodeUntil) > new Date())).length;
                
                let pastorCompletedLessons = 0;
                affiliatedStudents.forEach(st => {
                  const prog = st.progress || {};
                  Object.values(prog).forEach((p: any) => {
                    if (p.watchedVideo) pastorCompletedLessons++;
                  });
                });

                return (
                  <div key={pastor.id} className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <img
                          src={pastor.avatar}
                          alt={pastor.name}
                          className="w-14 h-14 rounded-full object-cover border-2 border-sky-400 shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-slate-900 text-base">{pastor.name}</h4>
                            <span className="text-[10px] bg-sky-100 text-sky-800 font-bold px-2.5 py-0.5 rounded-full border border-sky-200">
                              Pastor Responsável
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 font-medium">{pastor.congregation} • {pastor.email} {pastor.phone ? `• ${pastor.phone}` : ''}</p>
                          {pastor.pastorMessage && (
                            <p className="text-xs text-sky-900 bg-sky-50 p-2 rounded-xl border border-sky-200 mt-2 italic">
                              💬 "<strong>Mensagem pastoral ativa:</strong> {pastor.pastorMessage}"
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
                        <div className="bg-white p-3 rounded-2xl border border-slate-200 text-center">
                          <p className="text-[10px] uppercase font-bold text-slate-400">Afiliados</p>
                          <p className="text-lg font-black text-slate-900">{affiliatedStudents.length}</p>
                        </div>
                        <div className="bg-white p-3 rounded-2xl border border-slate-200 text-center">
                          <p className="text-[10px] uppercase font-bold text-slate-400">Ativos Hoje</p>
                          <p className="text-lg font-black text-emerald-600">{activeAffiliatesCount}</p>
                        </div>
                        <div className="bg-white p-3 rounded-2xl border border-slate-200 text-center">
                          <p className="text-[10px] uppercase font-bold text-slate-400">Permissões (Códigos)</p>
                          <p className="text-lg font-black text-sky-600">{codesByPastor.length} ({totalUsages} usos)</p>
                        </div>
                        <div className="bg-white p-3 rounded-2xl border border-slate-200 text-center">
                          <p className="text-[10px] uppercase font-bold text-slate-400">Aulas Concluídas</p>
                          <p className="text-lg font-black text-sky-600">{pastorCompletedLessons}</p>
                        </div>
                      </div>
                    </div>

                    {/* Affiliated Students & Codes breakdown */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-slate-200/60">
                      {/* Affiliated Students */}
                      <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
                        <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-sky-600" />
                          Alunos Afiliados a este Pastor ({affiliatedStudents.length})
                        </h5>
                        {affiliatedStudents.length > 0 ? (
                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {affiliatedStudents.map(st => {
                              const isStActive = Boolean(st.activeCodeUntil && new Date(st.activeCodeUntil) > new Date());
                              let stCompleted = 0;
                              Object.values(st.progress || {}).forEach((p: any) => {
                                if (p.watchedVideo) stCompleted++;
                              });
                              const stMinutes = stCompleted * 30 + (st.accessHistory || []).reduce((acc: number, h: any) => acc + (h.durationMinutes || 15), 0);
                              const stStudyTime = `${Math.floor(stMinutes / 60)}h ${stMinutes % 60}m`;
                              const stLastAccess = st.lastLoginAt ? new Date(st.lastLoginAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Nunca acessou';

                              return (
                                <div key={st.id} className="p-3 bg-slate-50 rounded-xl space-y-1.5 border border-slate-100 text-xs">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 truncate">
                                      <img src={st.avatar} alt={st.name} className="w-7 h-7 rounded-full object-cover shrink-0" />
                                      <div className="truncate">
                                        <p className="font-bold text-slate-900 truncate">{st.name}</p>
                                        <p className="text-[10px] text-slate-500">{st.congregation}</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      {isStActive ? (
                                        <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">Liberado</span>
                                      ) : (
                                        <span className="text-[9px] bg-sky-50 text-sky-900 font-bold px-2 py-0.5 rounded-full border border-sky-200">Pendente</span>
                                      )}
                                      <span className="font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200 text-[10px]">
                                        ⏱️ {stStudyTime}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/50">
                                    <span>Último Acesso: <strong>{stLastAccess}</strong></span>
                                    <span>Acessos registrados: <strong>{st.accessHistory?.length || 0}</strong></span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic py-3 text-center">Nenhum aluno afiliado a este pastor no momento.</p>
                        )}
                      </div>

                      {/* Codes Created */}
                      <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
                        <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                          Códigos de Acesso Concedidos por este Pastor ({codesByPastor.length})
                        </h5>
                        {codesByPastor.length > 0 ? (
                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {codesByPastor.map(c => {
                              const isCodeActive = c.status === 'active' && new Date(c.expiresAt) > new Date();
                              return (
                                <div key={c.id} className="p-2.5 bg-slate-50 rounded-xl flex items-center justify-between gap-2 border border-slate-100 text-xs">
                                  <div>
                                    <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                                      {c.code}
                                    </span>
                                    <p className="text-[10px] text-slate-500 mt-0.5">{c.note || 'Acesso'}</p>
                                  </div>
                                  <div className="text-right">
                                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${isCodeActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                                      {isCodeActive ? 'Ativo' : 'Expirado'}
                                    </span>
                                    <p className="text-[10px] text-slate-600 mt-0.5">Usos: {c.usagesCount}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic py-3 text-center">Nenhum código gerado por este pastor ainda.</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {users.filter(u => u.role === 'pastor').length === 0 && (
                <p className="text-center py-12 text-slate-400 text-xs">Nenhum pastor cadastrado na plataforma no momento.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: REPORTS & REAL-TIME ANALYTICS */}
      {activeTab === 'reports' && (
        <div className="space-y-8 animate-in fade-in">
          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0 overflow-hidden">
            <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-xs overflow-hidden">
              <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-sky-600" />
                Média de Pontuação nos Quizzes por Módulo (%)
              </h3>
              <div className="w-full" style={{ height: 250, minHeight: 250, minWidth: 0 }}>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={chartModulePerformance}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="mediaQuiz" fill="#0284c7" radius={[8, 8, 0, 0]} name="Média %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-xs overflow-hidden">
              <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Atividade de Aulas Concluídas na Semana
              </h3>
              <div className="w-full" style={{ height: 250, minHeight: 250, minWidth: 0 }}>
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={chartDailyActivity}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="dia" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="aulas" stroke="#10b981" fill="#d1fae5" name="Aulas Assistidas" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

           {/* Student Performance Table */}
           <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
             <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
               <div>
                 <h3 className="font-bold text-slate-900 text-base">Relatório Detalhado por Aluno</h3>
                 <p className="text-xs text-slate-500">Monitore individualmente a evolução de cada membro da igreja</p>
               </div>
 
               <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                 {/* Search Bar */}
                 <div className="relative w-full sm:w-64">
                   <input
                     id="input-search-students"
                     type="text"
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     placeholder="Buscar aluno por nome..."
                     className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                   />
                   <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                 </div>

                 <button
                   id="btn-admin-export-pdf-report"
                   onClick={() => setIsClassReportOpen(true)}
                   className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl shadow-xs hover:shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
                 >
                   <Printer className="w-4 h-4 text-sky-100" />
                   <span>Exportar Relatório PDF</span>
                 </button>
               </div>
             </div>

            {/* Table */}
            <HorizontalScrollContainer ariaLabel="Tabela de desempenho dos alunos">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                    <th className="py-3 px-4 font-bold">Aluno</th>
                    <th className="py-3 px-4 font-bold">Congregação</th>
                    <th className="py-3 px-4 font-bold">Aulas Concluídas</th>
                    <th className="py-3 px-4 font-bold">Validação Pastor</th>
                    <th className="py-3 px-4 font-bold text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((st) => {
                    const isActive = Boolean(st.activeCodeUntil && new Date(st.activeCodeUntil) > new Date());
                    const prog = st.progress || {};
                    const completedCount = allLessons.filter(l => isLessonCompleted(l, prog[l.id])).length;

                    return (
                      <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                          <img
                            src={st.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                            alt={st.name}
                            className="w-8 h-8 rounded-full object-cover shrink-0"
                          />
                          <span>{st.name}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{st.congregation}</td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900">{completedCount}</span> / {allLessons.length}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            isActive ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-sky-50 text-sky-800 border-sky-200'
                          }`}>
                            {isActive ? 'Acesso Ativo' : 'Acesso Pendente'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            id={`btn-view-report-${st.id}`}
                            onClick={() => setSelectedStudentForReport(st)}
                            className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold rounded-xl transition-colors inline-flex items-center gap-1 border border-sky-200"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver Relatório</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </HorizontalScrollContainer>
          </div>
        </div>
      )}

      {/* TAB 2: CONTENT & LESSON MANAGER */}
      {activeTab === 'content' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Header & Main Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-xs">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 text-lg">Gerenciador de Cursos e Conteúdos</h3>
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Sincronizado</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Crie e gerencie os Cursos da Plataforma, adicione módulos de estudo, videoaulas e materiais em PDF.
                {lastSavedTime && (
                  <span className="ml-2 text-slate-400 font-medium">Último salvamento: {lastSavedTime}</span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                id="btn-open-reorder-structure"
                type="button"
                onClick={() => setIsReorderModalOpen(true)}
                className="px-4 py-2.5 bg-white hover:bg-sky-50 text-sky-800 border border-sky-200 font-bold text-xs rounded-xl shadow-xs transition-all active:scale-95 flex items-center gap-2 cursor-pointer whitespace-nowrap"
                title="Abrir painel para alterar ordem de todos os cursos, módulos e aulas"
              >
                <ListOrdered className="w-4 h-4 text-sky-600" />
                <span>Reorganizar Ordem Geral</span>
              </button>

              <button
                id="btn-save-system-changes"
                type="button"
                onClick={() => handleTriggerSaveSystem(modules, 'Todas as alterações dos cursos foram salvas no sistema com sucesso!')}
                disabled={isSavingModules}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-75 text-white font-extrabold text-xs rounded-xl shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {isSavingModules ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-emerald-200" />
                ) : (
                  <Save className="w-4 h-4 text-emerald-200" />
                )}
                <span>{isSavingModules ? 'Salvando no Sistema...' : 'Salvar Mudanças no Sistema'}</span>
              </button>

              <button
                id="btn-open-add-module"
                type="button"
                onClick={handleOpenAddModuleModal}
                className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>+ Adicionar Novo Curso</span>
              </button>
            </div>
          </div>

          {/* Success Feedback Banner */}
          {saveSuccessFeedback && (
            <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl flex items-center justify-between text-xs font-semibold shadow-xs animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-3">
                <div className="p-1.5 bg-emerald-600 text-white rounded-lg shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <span>{saveSuccessFeedback}</span>
              </div>
              <button
                onClick={() => setSaveSuccessFeedback(null)}
                className="text-emerald-700 hover:text-emerald-900 text-[11px] font-bold ml-3"
              >
                Fechar
              </button>
            </div>
          )}

          <div className="space-y-6">
            {visibleModules.map((m, mIdx) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-start gap-3">
                    {/* Inline Module Reordering Controls */}
                    <div className="flex flex-col items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
                      <button
                        id={`btn-move-module-up-${m.id}`}
                        type="button"
                        onClick={() => handleMoveModuleInline(mIdx, 'up')}
                        disabled={mIdx === 0}
                        title="Subir Ordem do Módulo"
                        className="p-1 text-slate-600 hover:text-sky-700 hover:bg-white disabled:opacity-25 rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[10px] font-black text-sky-900 px-1 my-0.5">
                        #{mIdx + 1}
                      </span>
                      <button
                        id={`btn-move-module-down-${m.id}`}
                        type="button"
                        onClick={() => handleMoveModuleInline(mIdx, 'down')}
                        disabled={mIdx === modules.length - 1}
                        title="Descer Ordem do Módulo"
                        className="p-1 text-slate-600 hover:text-sky-700 hover:bg-white disabled:opacity-25 rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-extrabold bg-sky-100 text-sky-900 px-2.5 py-0.5 rounded-md uppercase">
                          {m.level}
                        </span>
                        {m.professorName && (
                          <span className="text-[10px] font-extrabold bg-sky-100 text-sky-950 px-2.5 py-0.5 rounded-md uppercase">
                            Prof Principal: {m.professorName}
                          </span>
                        )}
                        {m.coProfessorNames && m.coProfessorNames.length > 0 && (
                          <span className="text-[10px] font-extrabold bg-sky-50 text-sky-900 border border-sky-200 px-2.5 py-0.5 rounded-md uppercase flex items-center gap-1">
                            <Users className="w-3 h-3 text-sky-600" />
                            Co-Profs/Pastores ({m.coProfessorNames.length}): {m.coProfessorNames.join(', ')}
                          </span>
                        )}
                        {m.isFree ? (
                          <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-md uppercase">
                            Gratuito
                          </span>
                        ) : m.price ? (
                          <span className="text-[10px] font-extrabold bg-sky-100 text-sky-950 px-2.5 py-0.5 rounded-md uppercase">
                            R$ {Number(m.price).toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-[10px] font-extrabold bg-slate-100 text-slate-800 px-2.5 py-0.5 rounded-md uppercase">
                            Não Configurado (Gratuito)
                          </span>
                        )}
                        {(() => {
                          const modTheme = getCourseTheme(m.colorPaletteId);
                          return (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-slate-100 border border-slate-200 rounded-md text-[11px] text-slate-700">
                              <Palette className="w-3 h-3 text-sky-600" />
                              <div className="flex items-center -space-x-1">
                                {modTheme.swatches.map((colorHex, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="w-2.5 h-2.5 rounded-full border border-white shadow-xs"
                                    style={{ backgroundColor: colorHex }}
                                  />
                                ))}
                              </div>
                              <span className="font-bold text-slate-900">{modTheme.name}</span>
                              <span className="text-[10px] text-slate-500 font-medium">({modTheme.tone})</span>
                            </div>
                          );
                        })()}
                      </div>
                      <h4 className="font-bold text-slate-900 text-base mt-1 break-words">{m.title}</h4>
                      {m.description && (
                        <ExpandableText
                          text={m.description}
                          collapsedLines={2}
                          className="text-xs text-slate-500 leading-relaxed"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      id={`btn-open-add-submodule-${m.id}`}
                      onClick={() => handleOpenAddSubModuleModal(m.id)}
                      className="px-3.5 py-2 bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold text-xs rounded-xl transition-colors border border-sky-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5 text-sky-600" />
                      <span>+ Novo Módulo de Estudo</span>
                    </button>

                    <button
                      id={`btn-open-add-lesson-${m.id}`}
                      onClick={() => handleOpenNewLessonModal(m.id)}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Aula Direta</span>
                    </button>

                    <button
                      id={`btn-assign-profs-module-${m.id}`}
                      onClick={() => handleOpenAssignProfessorsModal(m)}
                      title="Atribuir Professores e Pastores para ensinar este curso"
                      className="px-3.5 py-2 bg-sky-50 hover:bg-sky-100 text-sky-950 font-bold text-xs rounded-xl transition-colors border border-sky-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5 text-sky-600" />
                      <span>Relacionar Professores ({m.coProfessorIds?.length || 0})</span>
                    </button>

                    <button
                      id={`btn-edit-module-${m.id}`}
                      onClick={() => handleOpenEditModuleModal(m)}
                      title="Editar Detalhes do Curso e Landing Page"
                      className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-xl transition-colors border border-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-sky-600" />
                      <span>Editar Curso</span>
                    </button>

                    <button
                      id={`btn-delete-module-${m.id}`}
                      onClick={() => handleDeleteModule(m.id, m.title)}
                      title="Excluir Curso Completo"
                      className="px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-rose-200 flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Excluir Curso</span>
                    </button>
                  </div>
                </div>

                {/* SubModules & Lessons list in Course */}
                <div className="space-y-4 pt-2">
                  {m.subModules && m.subModules.length > 0 ? (
                    m.subModules.map((sm, smIdx) => (
                      <div key={sm.id} className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3">
                        {/* Submodule Header */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 pb-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* Submodule Reorder */}
                            <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleMoveSubModuleInline(m.id, smIdx, 'up')}
                                disabled={smIdx === 0}
                                title="Subir Módulo"
                                className="p-1 text-slate-600 hover:text-sky-700 disabled:opacity-25 rounded transition-colors cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <span className="text-[10px] font-black text-sky-900 px-1">
                                #{smIdx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleMoveSubModuleInline(m.id, smIdx, 'down')}
                                disabled={smIdx === (m.subModules?.length || 1) - 1}
                                title="Descer Módulo"
                                className="p-1 text-slate-600 hover:text-sky-700 disabled:opacity-25 rounded transition-colors cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>

                            <div className="p-1.5 bg-sky-100 text-sky-800 rounded-lg shrink-0">
                              <Layers className="w-4 h-4" />
                            </div>

                            <div className="min-w-0 flex-1">
                              <h4 className="font-extrabold text-slate-900 text-sm break-words">{sm.title}</h4>
                              {sm.description && (
                                <ExpandableText
                                  text={sm.description}
                                  collapsedLines={2}
                                  className="text-[11px] text-slate-500 leading-snug"
                                />
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              id={`btn-add-lesson-submod-${sm.id}`}
                              onClick={() => handleOpenNewLessonModal(m.id, sm.id)}
                              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>+ Adicionar Aula</span>
                            </button>

                            <button
                              onClick={() => handleOpenAddSubModuleModal(m.id, sm)}
                              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-lg border border-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                              title="Editar Módulo"
                            >
                              <Pencil className="w-3 h-3 text-slate-500" />
                              <span>Editar</span>
                            </button>

                            <button
                              onClick={() => handleDeleteSubModule(m.id, sm.id, sm.title)}
                              className="px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 font-semibold text-xs rounded-lg border border-rose-200 transition-colors flex items-center gap-1 cursor-pointer"
                              title="Excluir Módulo"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Excluir</span>
                            </button>
                          </div>
                        </div>

                        {/* Lessons inside this SubModule */}
                        <div className="divide-y divide-slate-200/50">
                          {(sm.lessons || []).length === 0 ? (
                            <div className="py-4 text-center text-xs text-slate-400 bg-white/60 rounded-xl border border-dashed border-slate-200">
                              Nenhuma aula cadastrada neste módulo ainda. Clique em <strong>"+ Adicionar Aula"</strong> acima para criar a primeira aula!
                            </div>
                          ) : (
                            (sm.lessons || []).map((les, lesIdx) => (
                              <div key={les.id} className="py-3 flex flex-wrap items-start justify-between gap-3 text-xs">
                                <div className="flex items-start gap-3 max-w-xl">
                                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shrink-0 mt-0.5">
                                    <button
                                      id={`btn-move-lesson-up-${les.id}`}
                                      type="button"
                                      onClick={() => handleMoveLessonInline(m.id, lesIdx, 'up', sm.id)}
                                      disabled={lesIdx === 0}
                                      title="Subir Ordem da Aula"
                                      className="p-1 text-slate-600 hover:text-sky-700 hover:bg-slate-50 disabled:opacity-25 rounded transition-colors cursor-pointer disabled:cursor-not-allowed"
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <span className="text-[10px] font-black text-slate-700 px-0.5">
                                      {lesIdx + 1}
                                    </span>
                                    <button
                                      id={`btn-move-lesson-down-${les.id}`}
                                      type="button"
                                      onClick={() => handleMoveLessonInline(m.id, lesIdx, 'down', sm.id)}
                                      disabled={lesIdx === (sm.lessons || []).length - 1}
                                      title="Descer Ordem da Aula"
                                      className="p-1 text-slate-600 hover:text-sky-700 hover:bg-slate-50 disabled:opacity-25 rounded transition-colors cursor-pointer disabled:cursor-not-allowed"
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <div className="p-2 bg-sky-50 text-sky-600 rounded-xl shrink-0 mt-0.5 border border-sky-100">
                                    <Youtube className="w-4 h-4" />
                                  </div>
                                  <div className="space-y-1 min-w-0 flex-1">
                                    <p className="font-bold text-slate-900 text-xs sm:text-sm break-words">{les.title}</p>
                                    {les.subtitle && (
                                      <ExpandableText
                                        text={les.subtitle}
                                        collapsedLines={1}
                                        minCharsForToggle={85}
                                        className="text-slate-500 text-[11px] font-medium leading-snug"
                                      />
                                    )}
                                    {les.description && (
                                      <div className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-100 space-y-0.5">
                                        <span className="font-bold text-slate-700">Descrição:</span>
                                        <ExpandableText
                                          text={les.description}
                                          collapsedLines={2}
                                          className="text-[11px] text-slate-600 leading-relaxed"
                                        />
                                      </div>
                                    )}
                                    <p className="text-slate-500 text-[11px] flex flex-wrap items-center gap-2 pt-0.5 font-medium">
                                      <span>ID YouTube: <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-slate-800">{les.youtubeVideoId || 'Nenhum'}</code></span>
                                      <span>• {les.durationMinutes || 20} min</span>
                                      <span>
                                        • {(() => {
                                          const mode = getLessonCompletionMode(les);
                                          if (mode === 'free') return 'Acesso Livre (Sem Quiz)';
                                          if (mode === 'video_only') return 'Só Vídeo (Sem Quiz)';
                                          return `${les.quiz.length} Pergunta(s) de Quiz (Mín. ${les.passingScorePercentage ?? 70}%)`;
                                        })()}
                                      </span>
                                    </p>
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-slate-500 text-[11px]">
                                  {(les.customBadges || []).map((badge) => {
                                    const bg = sanitizeBadgeHexColor(badge.color);
                                    const fg = getReadableBadgeTextColor(bg);
                                    return (
                                      <span
                                        key={badge.id}
                                        style={{ backgroundColor: bg, color: fg }}
                                        className="px-2.5 py-0.5 rounded-full font-extrabold text-[10px] tracking-wide whitespace-nowrap shrink-0 shadow-xs"
                                      >
                                        {badge.text}
                                      </span>
                                    );
                                  })}
                                  {les.isCertificateMilestone && (
                                    <span className="px-2.5 py-1 rounded-lg flex items-center gap-1 font-bold border bg-emerald-50 text-emerald-800 border-emerald-200 whitespace-nowrap shrink-0">
                                      <Award className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      <span>Marco Certificado</span>
                                    </span>
                                  )}
                                  {les.gameTask?.enabled && sanitizeSafeExternalUrl(les.gameTask.url) && (
                                    <span className="px-2.5 py-1 rounded-lg flex items-center gap-1 font-bold border bg-sky-50 text-sky-800 border-sky-200 whitespace-nowrap shrink-0">
                                      <Gamepad2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                      <span>Joguinho</span>
                                    </span>
                                  )}
                                  {isLessonComingSoon(les) && (
                                    <span className="inline-flex items-center gap-1 font-bold text-sky-800 whitespace-nowrap">
                                      <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                      <span>
                                        Em Breve{formatComingSoonDate(les.comingSoonDate) ? ` · ${formatComingSoonDate(les.comingSoonDate)}` : ''}
                                      </span>
                                    </span>
                                  )}
                                  {les.passwordLockEnabled && (
                                    <span className="px-2.5 py-1 rounded-lg flex items-center gap-1 font-semibold border bg-sky-50 text-sky-900 border-sky-200 whitespace-nowrap">
                                      <Lock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                      <span>Bloqueada por Senha</span>
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleToggleLessonComingSoon(m.id, les, sm.id)}
                                    className={`min-h-[36px] px-2.5 py-1.5 font-bold rounded-lg transition-colors border flex items-center gap-1 text-[11px] cursor-pointer whitespace-nowrap ${
                                      isLessonComingSoon(les)
                                        ? 'bg-sky-600 text-white border-sky-600 hover:bg-sky-700'
                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50 hover:text-sky-800'
                                    }`}
                                    title={isLessonComingSoon(les) ? 'Publicar aula agora' : 'Marcar como Em Breve'}
                                  >
                                    <Clock className="w-3.5 h-3.5 shrink-0" />
                                    <span>{isLessonComingSoon(les) ? 'Publicar' : 'Em Breve'}</span>
                                  </button>
                                  <button
                                    id={`btn-edit-lesson-${les.id}`}
                                    onClick={() => handleOpenEditLessonModal(m.id, les, sm.id)}
                                    className="min-h-[36px] px-2.5 py-1.5 bg-white hover:bg-sky-50 text-sky-900 font-bold rounded-lg transition-colors border border-sky-200 flex items-center gap-1.5 text-[11px] cursor-pointer whitespace-nowrap"
                                  >
                                    <Pencil className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                    <span>Editar</span>
                                  </button>
                                  <button
                                    id={`btn-delete-lesson-${les.id}`}
                                    onClick={() => handleDeleteLesson(m.id, les.id, les.title)}
                                    className="min-h-[36px] px-2 py-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg transition-colors border border-slate-200 flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Excluir</span>
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))
                  ) : null}

                  {/* Direct Lessons (not in submodule, if any) */}
                  {(m.lessons || []).length > 0 && (
                    <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3">
                      <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Aulas Diretas do Curso</h4>
                      <div className="divide-y divide-slate-200/50">
                        {(m.lessons || []).map((les, lesIdx) => (
                          <div key={les.id} className="py-3 flex flex-wrap items-start justify-between gap-3 text-xs">
                            <div className="flex items-start gap-3 max-w-xl">
                              <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shrink-0 mt-0.5">
                                <button
                                  id={`btn-move-lesson-up-${les.id}`}
                                  type="button"
                                  onClick={() => handleMoveLessonInline(m.id, lesIdx, 'up')}
                                  disabled={lesIdx === 0}
                                  title="Subir Ordem da Aula"
                                  className="p-1 text-slate-600 hover:text-sky-700 hover:bg-slate-50 disabled:opacity-25 rounded transition-colors cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <span className="text-[10px] font-black text-slate-700 px-0.5">
                                  {lesIdx + 1}
                                </span>
                                <button
                                  id={`btn-move-lesson-down-${les.id}`}
                                  type="button"
                                  onClick={() => handleMoveLessonInline(m.id, lesIdx, 'down')}
                                  disabled={lesIdx === (m.lessons || []).length - 1}
                                  title="Descer Ordem da Aula"
                                  className="p-1 text-slate-600 hover:text-sky-700 hover:bg-slate-50 disabled:opacity-25 rounded transition-colors cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </div>
                              <div className="p-2 bg-sky-50 text-sky-600 rounded-xl shrink-0 mt-0.5 border border-sky-100">
                                <Youtube className="w-4 h-4" />
                              </div>
                              <div className="space-y-1 min-w-0 flex-1">
                                <p className="font-bold text-slate-900 text-xs sm:text-sm break-words">{les.title}</p>
                                {les.subtitle && (
                                  <ExpandableText
                                    text={les.subtitle}
                                    collapsedLines={1}
                                    minCharsForToggle={85}
                                    className="text-slate-500 text-[11px] font-medium leading-snug"
                                  />
                                )}
                                {les.description && (
                                  <div className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-100 space-y-0.5">
                                    <span className="font-bold text-slate-700">Descrição:</span>
                                    <ExpandableText
                                      text={les.description}
                                      collapsedLines={2}
                                      className="text-[11px] text-slate-600 leading-relaxed"
                                    />
                                  </div>
                                )}
                                <p className="text-slate-500 text-[11px] flex flex-wrap items-center gap-2 pt-0.5 font-medium">
                                  <span>ID YouTube: <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-slate-800">{les.youtubeVideoId || 'Nenhum'}</code></span>
                                  <span>• {les.durationMinutes || 20} min</span>
                                  <span>
                                    • {(() => {
                                      const mode = getLessonCompletionMode(les);
                                      if (mode === 'free') return 'Acesso Livre (Sem Quiz)';
                                      if (mode === 'video_only') return 'Só Vídeo (Sem Quiz)';
                                      return `${les.quiz.length} Pergunta(s) de Quiz (Mín. ${les.passingScorePercentage ?? 70}%)`;
                                    })()}
                                  </span>
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-slate-500 text-[11px]">
                              {(les.customBadges || []).map((badge) => {
                                const bg = sanitizeBadgeHexColor(badge.color);
                                const fg = getReadableBadgeTextColor(bg);
                                return (
                                  <span
                                    key={badge.id}
                                    style={{ backgroundColor: bg, color: fg }}
                                    className="px-2.5 py-0.5 rounded-full font-extrabold text-[10px] tracking-wide whitespace-nowrap shrink-0 shadow-xs"
                                  >
                                    {badge.text}
                                  </span>
                                );
                              })}
                              {les.isCertificateMilestone && (
                                <span className="px-2.5 py-1 rounded-lg flex items-center gap-1 font-bold border bg-emerald-50 text-emerald-800 border-emerald-200 whitespace-nowrap shrink-0">
                                  <Award className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>Marco Certificado</span>
                                </span>
                              )}
                              {les.gameTask?.enabled && sanitizeSafeExternalUrl(les.gameTask.url) && (
                                <span className="px-2.5 py-1 rounded-lg flex items-center gap-1 font-bold border bg-sky-50 text-sky-800 border-sky-200 whitespace-nowrap shrink-0">
                                  <Gamepad2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                  <span>Joguinho</span>
                                </span>
                              )}
                              {isLessonComingSoon(les) && (
                                <span className="inline-flex items-center gap-1 font-bold text-sky-800 whitespace-nowrap">
                                  <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                  <span>
                                    Em Breve{formatComingSoonDate(les.comingSoonDate) ? ` · ${formatComingSoonDate(les.comingSoonDate)}` : ''}
                                  </span>
                                </span>
                              )}
                              {les.passwordLockEnabled && (
                                <span className="px-2.5 py-1 rounded-lg flex items-center gap-1 font-semibold border bg-sky-50 text-sky-900 border-sky-200 whitespace-nowrap">
                                  <Lock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                  <span>Bloqueada por Senha</span>
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleToggleLessonComingSoon(m.id, les)}
                                className={`min-h-[36px] px-2.5 py-1.5 font-bold rounded-lg transition-colors border flex items-center gap-1 text-[11px] cursor-pointer whitespace-nowrap ${
                                  isLessonComingSoon(les)
                                    ? 'bg-sky-600 text-white border-sky-600 hover:bg-sky-700'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50 hover:text-sky-800'
                                }`}
                                title={isLessonComingSoon(les) ? 'Publicar aula agora' : 'Marcar como Em Breve'}
                              >
                                <Clock className="w-3.5 h-3.5 shrink-0" />
                                <span>{isLessonComingSoon(les) ? 'Publicar' : 'Em Breve'}</span>
                              </button>
                              <button
                                id={`btn-edit-lesson-${les.id}`}
                                onClick={() => handleOpenEditLessonModal(m.id, les)}
                                className="min-h-[36px] px-2.5 py-1.5 bg-white hover:bg-sky-50 text-sky-900 font-bold rounded-lg transition-colors border border-sky-200 flex items-center gap-1.5 text-[11px] cursor-pointer whitespace-nowrap"
                              >
                                <Pencil className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                <span>Editar</span>
                              </button>
                              <button
                                id={`btn-delete-lesson-${les.id}`}
                                onClick={() => handleDeleteLesson(m.id, les.id, les.title)}
                                className="min-h-[36px] px-2 py-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg transition-colors border border-slate-200 flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Excluir</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty state when no submodules and no direct lessons */}
                  {(!m.subModules || m.subModules.length === 0) && (!m.lessons || m.lessons.length === 0) && (
                    <div className="p-6 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-center space-y-3">
                      <p className="text-xs text-slate-500">
                        Este curso ainda não possui módulos nem aulas. Crie os módulos para organizar o conteúdo!
                      </p>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          onClick={() => handleOpenAddSubModuleModal(m.id)}
                          className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <FolderPlus className="w-4 h-4" />
                          <span>+ Criar Primeiro Módulo de Estudo</span>
                        </button>
                        <button
                          onClick={() => handleOpenNewLessonModal(m.id)}
                          className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-xl border border-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>+ Adicionar Aula Direta</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: USER & ROLES MANAGER */}
      {activeTab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Gerenciamento de Usuários e Perfis</h3>
              <p className="text-xs text-slate-500">Altere papéis de acesso, aprove/revogue liberações ou exclua contas da plataforma</p>
            </div>
            <button
              id="btn-add-professor-admin"
              type="button"
              onClick={() => {
                setShowAddUserModal(true);
                setAddUserForm({
                  name: '',
                  email: '',
                  phone: '',
                  password: '',
                  role: 'professor',
                  congregation: '',
                  churchRole: ''
                });
              }}
              className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer shrink-0 self-start sm:self-center whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Professor / Admin</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {users.map((u) => {
              const isActive = Boolean(u.activeCodeUntil && new Date(u.activeCodeUntil) > new Date());

              return (
                <div key={u.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                      alt={u.name}
                      className="w-10 h-10 rounded-full object-cover border border-slate-200"
                    />
                    <div>
                      <p className="font-bold text-sm text-slate-900 flex items-center gap-2">
                        <span>{u.name}</span>
                        {isActive && (
                          <span
                            className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-200"
                            title={`Válido até: ${new Date(u.activeCodeUntil!).toLocaleString('pt-BR')}`}
                          >
                            Ativo até {new Date(u.activeCodeUntil!).toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">{u.email} • {u.congregation}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      id={`select-role-${u.id}`}
                      value={u.role}
                      onChange={(e) => onChangeUserRole(u.id, e.target.value as UserRole)}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none"
                    >
                      <option value="aluno">Função: Aluno</option>
                      <option value="pastor">Função: Pastor</option>
                      <option value="professor">Função: Professor</option>
                      <option value="admin">Função: Admin</option>
                    </select>

                    {u.role === 'aluno' && (
                      <>
                        {!isActive ? (
                          <button
                            id={`btn-admin-approve-${u.id}`}
                            onClick={() => setApprovingUserForAdmin(u)}
                            className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-colors"
                          >
                            Aprovar Acesso
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              id={`btn-admin-renew-${u.id}`}
                              onClick={() => setApprovingUserForAdmin(u)}
                              className="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-bold rounded-xl transition-colors border border-sky-200"
                              title="Alterar ou renovar tempo de acesso"
                            >
                              Renovar
                            </button>
                            <button
                              id={`btn-admin-revoke-${u.id}`}
                              onClick={() => onRevokeUserAccess && onRevokeUserAccess(u.id)}
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors border border-slate-300"
                            >
                              Revogar
                            </button>
                          </div>
                        )}
                      </>
                    )}

                    <button
                      id={`btn-admin-edit-user-${u.id}`}
                      onClick={() => {
                        setEditingUserForAdmin(u);
                        setAdminUserForm({
                          name: u.name || '',
                          email: u.email || '',
                          phone: u.phone || '',
                          password: u.password || '',
                          role: u.role || 'aluno',
                          congregation: u.congregation || '',
                          churchRole: u.churchRole || ''
                        });
                      }}
                      title="Editar Dados e Senha do Usuário"
                      className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold rounded-xl transition-colors flex items-center gap-1 text-xs border border-sky-200"
                    >
                      <Pencil className="w-3.5 h-3.5 text-sky-600" />
                      <span>Editar Dados & Senha</span>
                    </button>

                    <button
                      id={`btn-delete-user-${u.id}`}
                      onClick={() => setUserToDelete(u)}
                      title="Excluir Conta do Usuário"
                      className="px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 hover:border-rose-300 rounded-xl transition-colors border border-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Excluir</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal for adding/editing a Module */}
      {showAddModuleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-sky-200 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-100 text-sky-700 rounded-xl border border-sky-200">
                  {editingModule ? <Pencil className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg">
                    {editingModule ? 'Editar Detalhes do Curso' : 'Cadastrar Novo Curso na Plataforma'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingModule ? 'Atualize as informações e vitrine do curso.' : 'Preencha os dados do novo curso.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setShowAddModuleModal(false); setEditingModule(null); }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModuleForm} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Título do Curso *:</label>
                <input
                  id="input-new-module-title"
                  type="text"
                  required
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  placeholder="Ex: Curso de Teclado do Zero, Formação de Tecladistas para o Louvor"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição do Curso:</label>
                <textarea
                  id="textarea-new-module-desc"
                  rows={2}
                  value={newModuleDesc}
                  onChange={(e) => setNewModuleDesc(e.target.value)}
                  placeholder="Explique o objetivo deste curso para os alunos..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nível de Dificuldade:</label>
                <select
                  id="select-new-module-level"
                  value={newModuleLevel}
                  onChange={(e) => setNewModuleLevel(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900"
                >
                  <option value="Iniciante">Iniciante</option>
                  <option value="Intermediário">Intermediário</option>
                  <option value="Avançado">Avançado</option>
                </select>
              </div>

              {adminUser.role === 'admin' && (
                <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">Professor Responsável Principal:</label>
                    <select
                      id="select-new-module-professor"
                      value={newModuleProfessorId}
                      onChange={(e) => setNewModuleProfessorId(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900"
                    >
                      <option value="">Nenhum (Coordenação Geral)</option>
                      {users
                        .filter(u => u.role === 'professor' || u.role === 'admin')
                        .map(u => (
                          <option key={u.id} value={u.id}>{u.name} ({u.role === 'professor' ? 'Professor' : 'Admin'})</option>
                        ))
                      }
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-sky-600" />
                        Professores Auxiliares / Pastores Co-Instrutores:
                      </span>
                      <span className="text-[10px] text-sky-800 font-extrabold bg-sky-100 px-2 py-0.5 rounded-full">
                        {newModuleCoProfessorIds.length} Selecionado(s)
                      </span>
                    </label>
                    <p className="text-[11px] text-slate-500 mb-2">
                      Estes professores/pastores terão acesso completo para visualizar, criar aulas e gerenciar este curso.
                    </p>
                    <div className="max-h-36 overflow-y-auto space-y-1 bg-white p-2.5 rounded-xl border border-slate-200 text-xs">
                      {users
                        .filter(u => (u.role === 'professor' || u.role === 'pastor' || u.role === 'admin') && u.id !== newModuleProfessorId)
                        .map(u => {
                          const isChecked = newModuleCoProfessorIds.includes(u.id);
                          return (
                            <label
                              key={u.id}
                              className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                                isChecked ? 'bg-sky-50 border border-sky-200 text-sky-900 font-bold' : 'hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    setNewModuleCoProfessorIds(prev =>
                                      prev.includes(u.id) ? prev.filter(id => id !== u.id) : [...prev, u.id]
                                    );
                                  }}
                                  className="w-4 h-4 accent-sky-600 text-sky-600 border-slate-300 rounded focus:ring-sky-500"
                                />
                                <span className="text-xs">{u.name}</span>
                              </div>
                              <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                {u.role} • {u.congregation || 'Geral'}
                              </span>
                            </label>
                          );
                        })}
                      {users.filter(u => (u.role === 'professor' || u.role === 'pastor' || u.role === 'admin') && u.id !== newModuleProfessorId).length === 0 && (
                        <p className="text-slate-400 italic text-[11px] py-1 text-center">Nenhum outro professor ou pastor cadastrado.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preço do Curso (R$):</label>
                  <input
                    id="input-new-module-price"
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={newModuleIsFree}
                    value={newModuleIsFree ? 0 : newModulePrice}
                    onChange={(e) => setNewModulePrice(parseFloat(e.target.value) || 0)}
                    placeholder="Ex: 197.00"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-sky-600 disabled:opacity-50"
                  />
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <input
                    id="input-new-module-isfree"
                    type="checkbox"
                    checked={newModuleIsFree}
                    onChange={(e) => {
                      setNewModuleIsFree(e.target.checked);
                      if (e.target.checked) setNewModulePrice(0);
                    }}
                    className="w-4 h-4 accent-sky-600 text-sky-600 border-slate-300 rounded focus:ring-sky-500"
                  />
                  <label htmlFor="input-new-module-isfree" className="text-xs font-semibold text-slate-700 cursor-pointer">
                    Disponibilizar este curso de graça (Gratuito)
                  </label>
                </div>
              </div>

              {/* Course Catalog Presentation Settings */}
              <div className="border-t border-slate-100 pt-4 space-y-4">
                <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5 tracking-wide bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                  <span>Apresentação & Vitrine do Curso</span>
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Slogan / Chamada Principal (Tagline):</label>
                    <input
                      type="text"
                      value={newModuleTagline}
                      onChange={(e) => setNewModuleTagline(e.target.value)}
                      placeholder="Ex: Formação Completa • Turma 2026"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-sky-600"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Categoria na Vitrine:</label>
                    <select
                      value={newModuleCategory}
                      onChange={(e) => setNewModuleCategory(e.target.value as any)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white"
                    >
                      <option value="Louvor & Adoração">Louvor & Adoração</option>
                      <option value="Harmonia & Teoria">Harmonia & Teoria</option>
                      <option value="Hinos da Harpa">Hinos da Harpa</option>
                      <option value="Worship Contemporâneo">Worship Contemporâneo</option>
                      <option value="Ministério de Louvor">Ministério de Louvor</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                    <PhotoUploader
                      value={newModuleCoverImage}
                      onChange={(val) => setNewModuleCoverImage(val)}
                      onRemove={() => setNewModuleCoverImage('')}
                      label="Foto de Capa do Curso"
                      description="Envie a capa direto do celular ou computador."
                      aspectRatio="16:9"
                      maxSizeKb={75}
                    />
                  </div>

                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                    <PhotoUploader
                      value={newModuleBackdropImage}
                      onChange={(val) => setNewModuleBackdropImage(val)}
                      onRemove={() => setNewModuleBackdropImage('')}
                      label="Banner de Fundo do Curso"
                      description="Envie o banner widescreen direto do seu dispositivo."
                      aspectRatio="21:9"
                      maxSizeKb={95}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">ID do Vídeo de Trailer (YouTube ID):</label>
                    <input
                      type="text"
                      value={newModuleTrailerVideoId}
                      onChange={(e) => setNewModuleTrailerVideoId(e.target.value)}
                      placeholder="Ex: J---aiyznGQ"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-sky-600"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">Apenas o código final do vídeo do YouTube.</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Selo / Badge em Destaque (Texto):</label>
                    <input
                      type="text"
                      value={newModuleBadgeText}
                      onChange={(e) => setNewModuleBadgeText(e.target.value)}
                      placeholder="Ex: TOP 1 NO BRASIL, NOVO, RECOMENDADO"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-sky-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                  <div className="flex items-center gap-2">
                    <input
                      id="input-course-featured"
                      type="checkbox"
                      checked={newModuleIsOriginal}
                      onChange={(e) => setNewModuleIsOriginal(e.target.checked)}
                      className="w-4 h-4 accent-sky-600 text-sky-600 border-slate-300 rounded focus:ring-sky-500"
                    />
                    <label htmlFor="input-course-featured" className="text-xs font-semibold text-slate-700 cursor-pointer select-none">
                      Curso em Destaque (Selo na Vitrine)
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      id="input-course-comingsoon"
                      type="checkbox"
                      checked={newModuleIsComingSoon}
                      onChange={(e) => setNewModuleIsComingSoon(e.target.checked)}
                      className="w-4 h-4 accent-sky-600 text-sky-600 border-slate-300 rounded focus:ring-sky-500"
                    />
                    <label htmlFor="input-course-comingsoon" className="text-xs font-semibold text-slate-700 cursor-pointer select-none">
                      Marcar como "Em Breve" na Vitrine
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tags (Separadas por vírgula):</label>
                    <input
                      type="text"
                      value={newModuleTagsStr}
                      onChange={(e) => setNewModuleTagsStr(e.target.value)}
                      placeholder="Ex: #Teclado, #Harmonia, #Worship"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-sky-600"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">O que o aluno aprenderá (Recursos - 1 por linha):</label>
                    <textarea
                      rows={2}
                      value={newModuleFeaturesStr}
                      onChange={(e) => setNewModuleFeaturesStr(e.target.value)}
                      placeholder="Ex: Acesso completo a videoaulas&#10;Teclado interativo 3D&#10;Material PDF e Cifras"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-sky-600"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setShowAddModuleModal(false); setEditingModule(null); }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  id="btn-save-module-submit"
                  type="submit"
                  disabled={isSavingModules}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-75 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingModule ? 'Salvar Mudanças no Sistema' : 'Criar e Salvar no Sistema'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for Adding/Editing a SubModule (Módulo do Curso) */}
      {showAddSubModuleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-sky-200 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-sky-100 text-sky-700 rounded-xl border border-sky-200">
                  <FolderPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg">
                    {showAddSubModuleModal.subModule ? 'Editar Módulo de Estudo' : 'Adicionar Módulo de Estudo ao Curso'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Curso: {modules.find(m => m.id === showAddSubModuleModal.courseId)?.title || 'Curso Selecionado'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddSubModuleModal(null);
                  setSubModuleTitle('');
                  setSubModuleDesc('');
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubModuleForm} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome / Título do Módulo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Módulo 1 - Fundamentos & Harmonia Inicial, Módulo 2 - Campo Harmônico Maior"
                  value={subModuleTitle}
                  onChange={(e) => setSubModuleTitle(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Descrição do Módulo (Opcional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Descreva o conteúdo ou objetivos das aulas deste módulo..."
                  value={subModuleDesc}
                  onChange={(e) => setSubModuleDesc(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-sky-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddSubModuleModal(null);
                    setSubModuleTitle('');
                    setSubModuleDesc('');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingModules || !subModuleTitle.trim()}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{showAddSubModuleModal.subModule ? 'Salvar Módulo' : 'Adicionar Módulo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for adding/editing a Lesson (Video, PDF, Quiz & Threshold, Password Lock) */}
      {showAddLessonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-sky-200 max-h-[92vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-sky-100 bg-sky-50/70 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 bg-sky-100 text-sky-700 rounded-xl border border-sky-200 shrink-0">
                  {editingLessonData ? <Pencil className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg truncate">
                    {editingLessonData ? 'Editar Aula, Quiz & Segurança' : 'Adicionar Nova Aula Completa'}
                  </h3>
                  <p className="text-xs text-slate-600 truncate">
                    Configure vídeo, apostila PDF, questões do quiz, nota mínima e proteção por senha.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setShowAddLessonModal(null); setEditingLessonData(null); setLessonFormError(null); }}
                className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-sky-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Inline Validation Error Banner */}
            {lessonFormError && (
              <div className="px-6 py-3 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{lessonFormError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setLessonFormError(null)}
                  className="p-1 text-rose-600 hover:text-rose-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Tabs */}
            <HorizontalScrollContainer
              ariaLabel="Abas de edição da aula"
              className="border-b border-slate-200 bg-slate-50/70 px-4 sm:px-6 pb-1.5 shrink-0"
              scrollClassName="flex gap-2"
              variant="compact"
            >
              <button
                type="button"
                onClick={() => setLessonModalTab('video')}
                className={`py-3 px-4 font-bold text-xs border-b-2 flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  lessonModalTab === 'video'
                    ? 'border-sky-600 text-sky-700 bg-white rounded-t-xl'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Youtube className="w-4 h-4" />
                <span>1. Vídeo & Material PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setLessonModalTab('quiz')}
                className={`py-3 px-4 font-bold text-xs border-b-2 flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  lessonModalTab === 'quiz'
                    ? 'border-sky-600 text-sky-700 bg-white rounded-t-xl'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <HelpCircle className="w-4 h-4" />
                <span>
                  {lessonCompletionMode === 'video_and_quiz'
                    ? `2. Quiz & Nota Mínima (${lessonQuiz.length})`
                    : '2. Quiz (Oculto)'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setLessonModalTab('security')}
                className={`py-3 px-4 font-bold text-xs border-b-2 flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  lessonModalTab === 'security'
                    ? 'border-sky-600 text-sky-700 bg-white rounded-t-xl'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Lock className="w-4 h-4" />
                <span>3. Bloqueio por Senha {lessonPasswordLockEnabled ? '(Ativo)' : ''}</span>
              </button>
            </HorizontalScrollContainer>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
              {lessonModalTab === 'video' && (
                <div className="space-y-4">
                  {/* Título */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Título da Aula *</label>
                    <input
                      id="input-lesson-title"
                      type="text"
                      value={lessonTitle}
                      onChange={(e) => setLessonTitle(e.target.value)}
                      placeholder="Ex: Aula 04: Acordes Relativos e Passagens no Louvor"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 outline-none"
                    />
                  </div>

                  {/* Subtítulo & Duração */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Subtítulo / Objetivo Curto</label>
                      <input
                        id="input-lesson-sub"
                        type="text"
                        value={lessonSub}
                        onChange={(e) => setLessonSub(e.target.value)}
                        placeholder="Ex: Como transitar de C para Am com suavidade"
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Duração (Minutos)</label>
                      <input
                        id="input-lesson-duration"
                        type="number"
                        min={1}
                        max={180}
                        value={lessonDuration}
                        onChange={(e) => setLessonDuration(Number(e.target.value))}
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 outline-none"
                      />
                    </div>
                  </div>

                  {/* Descrição Detalhada da Videoaula */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Descrição Detalhada da Videoaula:</span>
                      <span className="text-[10px] text-slate-500 font-normal">Exibido na página do aluno</span>
                    </label>
                    <textarea
                      id="textarea-lesson-desc"
                      rows={3}
                      value={lessonDescription}
                      onChange={(e) => setLessonDescription(e.target.value)}
                      placeholder="Escreva uma orientação completa sobre os tópicos da aula, trechos de cifras, dicas harmônicas e orientações para o culto de louvor..."
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 outline-none resize-none"
                    />
                  </div>

                  {/* Disponibilidade: Em Breve */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 sm:p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Clock className={`w-4 h-4 shrink-0 ${lessonIsComingSoon ? 'text-sky-600' : 'text-slate-400'}`} />
                        <div className="min-w-0">
                          <h4 className="font-bold text-xs sm:text-sm text-slate-900">Marcar aula como &ldquo;Em Breve&rdquo;</h4>
                          <p className="text-[11px] text-slate-600 leading-snug">
                            Visível e bloqueada para alunos, sem contar no progresso nem travar próximas aulas.
                          </p>
                        </div>
                      </div>
                      <button
                        id="toggle-admin-lesson-coming-soon"
                        type="button"
                        role="switch"
                        aria-checked={lessonIsComingSoon}
                        onClick={() => setLessonIsComingSoon(prev => !prev)}
                        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                          lessonIsComingSoon ? 'bg-sky-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            lessonIsComingSoon ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                    {lessonIsComingSoon && (
                      <div className="pt-2 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-2">
                        <label htmlFor="input-admin-coming-soon-date" className="text-xs font-bold text-slate-700 whitespace-nowrap shrink-0">
                          Data prevista (opcional):
                        </label>
                        <input
                          id="input-admin-coming-soon-date"
                          type="date"
                          value={lessonComingSoonDate}
                          onChange={e => setLessonComingSoonDate(e.target.value)}
                          className="w-full sm:w-auto bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 min-h-[40px]"
                        />
                        {lessonComingSoonDate && (
                          <button
                            type="button"
                            onClick={() => setLessonComingSoonDate('')}
                            className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer self-start sm:self-center whitespace-nowrap"
                          >
                            Limpar data
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Selos Personalizados (Administrador e Professor) */}
                  {(adminUser.role === 'admin' || adminUser.role === 'professor') && (
                    <LessonBadgeEditor
                      badges={lessonCustomBadges}
                      onChange={setLessonCustomBadges}
                      idPrefix="input-admin-badge"
                    />
                  )}

                  {/* Marco de Certificado (apenas Administrador) */}
                  {adminUser.role === 'admin' && (
                    <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Award className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs sm:text-sm text-slate-900">Marco de certificado (fim da etapa certificável)</h4>
                            <p className="text-[11px] text-slate-700 mt-0.5 leading-relaxed">
                              Quando o aluno concluir as aulas publicadas até esta aula, o certificado será liberado — mesmo que você adicione aulas extras ou bônus depois dela.
                            </p>
                          </div>
                        </div>
                        <button
                          id="toggle-admin-lesson-cert-milestone"
                          type="button"
                          role="switch"
                          aria-checked={lessonIsCertificateMilestone}
                          onClick={() => setLessonIsCertificateMilestone(prev => !prev)}
                          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                            lessonIsCertificateMilestone ? 'bg-emerald-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                              lessonIsCertificateMilestone ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                      {lessonIsCertificateMilestone && (
                        <p className="text-[11px] font-semibold text-emerald-800 pt-1 border-t border-emerald-200/70">
                          Ao salvar, esta aula será o marco único do certificado neste curso (as aulas após ela continuarão disponíveis normalmente).
                          {lessonIsComingSoon ? ' Obs.: como está marcada como “Em Breve”, o marco entrará em vigor assim que ela for publicada.' : ''}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Regra de Conclusão e Liberação */}
                  <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 space-y-3">
                    <div>
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900">Regra de Conclusão e Liberação</h4>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Escolha como o aluno conclui esta aula para liberar a próxima. As perguntas do quiz permanecem salvas mesmo se ocultas.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        {
                          value: 'video_and_quiz' as LessonCompletionMode,
                          title: 'Vídeo + Quiz',
                          desc: 'Assiste ao vídeo e atinge a nota mínima no quiz.'
                        },
                        {
                          value: 'video_only' as LessonCompletionMode,
                          title: 'Só Vídeo',
                          desc: 'Oculta o quiz. Basta assistir ao vídeo para avançar.'
                        },
                        {
                          value: 'free' as LessonCompletionMode,
                          title: 'Livre',
                          desc: 'Oculta o quiz. Libera ao clicar em "Concluir Aula".'
                        }
                      ].map((option) => {
                        const isActive = lessonCompletionMode === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setLessonCompletionMode(option.value)}
                            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                              isActive
                                ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                                : 'bg-white text-slate-800 border-sky-200 hover:border-sky-400 hover:bg-sky-50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold text-xs whitespace-nowrap">{option.title}</span>
                              {isActive && <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />}
                            </div>
                            <p className={`text-[11px] mt-1 leading-snug ${isActive ? 'text-sky-100' : 'text-slate-600'}`}>
                              {option.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Link do Vídeo do YouTube */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700 flex items-center gap-1">
                        <Youtube className="w-3.5 h-3.5 text-sky-600" />
                        <span>Link do Vídeo do YouTube (Opcional)</span>
                      </label>
                      {lessonYtUrl && (
                        <button
                          type="button"
                          onClick={() => setLessonYtUrl('')}
                          className="text-[11px] text-sky-600 hover:text-sky-800 font-bold hover:underline cursor-pointer"
                        >
                          Limpar / Apagar Link
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="input-lesson-yt"
                        type="text"
                        value={lessonYtUrl}
                        onChange={(e) => setLessonYtUrl(e.target.value)}
                        placeholder="Ex: https://www.youtube.com/watch?v=J---aiyznGQ ou deixe em branco"
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 outline-none pr-10"
                      />
                      {lessonYtUrl && (
                        <button
                          type="button"
                          onClick={() => setLessonYtUrl('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md transition-colors cursor-pointer"
                          title="Apagar link do vídeo"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Status do Vídeo */}
                    <div className="mt-1.5 flex items-center justify-between text-[11px]">
                      {(() => {
                        const detectedId = extractYouTubeVideoId(lessonYtUrl);
                        if (detectedId) {
                          return (
                            <span className="text-emerald-700 font-medium flex items-center gap-1">
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Vídeo válido detectado (ID: <code className="font-mono bg-emerald-100/70 px-1 py-0.5 rounded text-emerald-900">{detectedId}</code>)</span>
                            </span>
                          );
                        }
                        if (lessonYtUrl.trim()) {
                          return (
                            <span className="text-sky-700 font-medium flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5 text-sky-600" />
                              <span>Link personalizado informado (será salvo normalmente)</span>
                            </span>
                          );
                        }
                        return (
                          <span className="text-slate-500 font-medium italic">
                            Nenhum vídeo configurado (a aula será salva sem vídeo)
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  {/* SEÇÃO PDF: UPLOAD DE ARQUIVO PDF E TÍTULO */}
                  <div className="bg-sky-50/50 border border-sky-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-sky-200/70">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={lessonPdfEnabled}
                          onChange={(e) => setLessonPdfEnabled(e.target.checked)}
                          className="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500"
                        />
                        <span className="text-xs font-bold text-slate-800">Exibir material de apoio PDF nesta aula</span>
                      </label>
                      <span className="text-[10px] text-slate-600 font-semibold">
                        {lessonPdfEnabled ? 'Visível' : 'Oculto'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-sky-600" />
                        <span>Material de Apoio e Cifra em PDF</span>
                      </span>
                      {lessonPdfUrl && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-md font-bold">
                          PDF Configurado
                        </span>
                      )}
                    </div>

                    {/* Upload box */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Anexar / Fazer Upload de Arquivo PDF:
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          id="input-pdf-upload"
                          accept="application/pdf"
                          onChange={handlePdfFileUpload}
                          className="hidden"
                        />
                        <label
                          htmlFor="input-pdf-upload"
                          className="flex-1 cursor-pointer bg-white hover:bg-sky-50 border-2 border-dashed border-sky-300 hover:border-sky-500 p-3 rounded-xl flex items-center justify-center gap-2 text-xs font-bold text-slate-700 transition-all shadow-xs"
                        >
                          <Upload className="w-4 h-4 text-sky-600 shrink-0" />
                          <span>{pdfFileName ? `Substituir PDF (${pdfFileName})` : 'Clique para Escolher e Carregar PDF (máx. 15MB)'}</span>
                        </label>
                      </div>
                      {pdfFileName && (
                        <div className="mt-1.5 flex items-center justify-between bg-emerald-50 border border-emerald-200 text-emerald-900 px-3 py-1.5 rounded-lg text-[11px]">
                          <span className="font-semibold truncate flex items-center gap-1.5">
                            <FileCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>PDF carregado: <strong>{pdfFileName}</strong></span>
                          </span>
                          <button
                            type="button"
                            onClick={() => { setLessonPdfUrl(''); setPdfFileName(''); }}
                            className="text-sky-700 hover:text-sky-900 font-bold ml-2 text-[10px] cursor-pointer"
                          >
                            Remover PDF
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Ou URL Externa do PDF */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nome de Exibição do PDF:</label>
                        <input
                          id="input-lesson-pdf-title"
                          type="text"
                          value={lessonPdfTitle}
                          onChange={(e) => setLessonPdfTitle(e.target.value)}
                          placeholder="Ex: Cifra de Louvor - Dó Maior.pdf"
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Link Alternativo / URL do PDF:</label>
                        <input
                          id="input-lesson-pdf-url"
                          type="text"
                          value={lessonPdfUrl.startsWith('data:') ? '(Arquivo PDF Carregado do Computador)' : lessonPdfUrl}
                          onChange={(e) => {
                            if (!lessonPdfUrl.startsWith('data:')) {
                              setLessonPdfUrl(e.target.value);
                            }
                          }}
                          disabled={lessonPdfUrl.startsWith('data:')}
                          placeholder="Ex: https://meusite.com/apostila.pdf"
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 disabled:opacity-60"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Resumo / Conteúdo do PDF:</label>
                      <input
                        id="input-lesson-pdf-summary"
                        type="text"
                        value={lessonPdfSummary}
                        onChange={(e) => setLessonPdfSummary(e.target.value)}
                        placeholder="Ex: Tabela de posições de mãos, inversões e trechos cifrados do louvor."
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
                      />
                    </div>
                  </div>

                  {/* Tarefa de Joguinho (Link Externo) */}
                  <LessonGameTaskEditor
                    gameTask={lessonGameTask}
                    onChange={setLessonGameTask}
                    idPrefix="input-admin-game-task"
                  />
                </div>
              )}

              {lessonModalTab === 'quiz' && (
                <div className="space-y-5">
                  {lessonCompletionMode !== 'video_and_quiz' && (
                    <div className="p-4 bg-sky-50 border border-sky-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <EyeOff className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-sky-950">
                            Quiz oculto para os alunos no modo &ldquo;{lessonCompletionMode === 'video_only' ? 'Só Vídeo' : 'Livre'}&rdquo;
                          </p>
                          <p className="text-[11px] text-sky-800 mt-0.5">
                            A aba de quiz não será exibida ao aluno nesta aula. As perguntas permanecem salvas como rascunho.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLessonCompletionMode('video_and_quiz')}
                        className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Reativar Quiz (Vídeo + Quiz)
                      </button>
                    </div>
                  )}

                  {/* Passing Score Threshold Card */}
                  <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                          <Award className="w-4 h-4 text-sky-600" />
                          <span>Porcentagem Mínima para Passar para a Próxima Aula</span>
                        </h4>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Defina individualmente a nota mínima necessária nesta aula para liberar a próxima aula ao aluno.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          id="input-lesson-passing-score"
                          type="number"
                          min={0}
                          max={100}
                          value={lessonPassingScore}
                          onChange={(e) => setLessonPassingScore(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                          className="w-20 p-2 bg-white border border-sky-300 rounded-xl text-sm font-black text-sky-900 text-center tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                        <span className="text-sm font-extrabold text-sky-900">%</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {[50, 60, 70, 80, 100].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setLessonPassingScore(preset)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                            lessonPassingScore === preset
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-sky-100'
                          }`}
                        >
                          {preset}%
                        </button>
                      ))}
                      <span className="text-[11px] font-semibold text-sky-900 ml-auto">
                        Com {lessonQuiz.length} pergunta(s) e {lessonPassingScore}%, o aluno precisa acertar pelo menos{' '}
                        <strong className="tabular-nums">
                          {Math.ceil((lessonPassingScore / 100) * lessonQuiz.length)} de {lessonQuiz.length}
                        </strong>.
                      </span>
                    </div>
                  </div>

                  {/* Local AI Smart Separator */}
                  <LocalQuizSmartImporter
                    onImportQuestions={handleImportAdminQuizQuestions}
                    existingCount={lessonQuiz.length}
                  />

                  {/* Quiz Questions Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-sky-600" />
                        <span>Questões do Quiz da Aula ({lessonQuiz.length})</span>
                      </h4>
                      <p className="text-xs text-slate-600">Adicione, edite ou remova perguntas e escolha a alternativa correta.</p>
                    </div>
                    <button
                      id="btn-admin-add-quiz-question"
                      type="button"
                      onClick={handleAddLessonQuizQuestion}
                      className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Adicionar Pergunta</span>
                    </button>
                  </div>

                  {/* Questions List */}
                  <div className="space-y-4">
                    {lessonQuiz.map((q, qIdx) => {
                      const canAutoSplit = looksLikeUnseparatedQuestionBlob(q.question);
                      return (
                      <div key={q.id || qIdx} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                          <span className="text-xs font-extrabold text-sky-900 uppercase tracking-wider">
                            Questão #{qIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteLessonQuizQuestion(qIdx)}
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Remover Pergunta"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-700">Enunciado da Pergunta *</label>
                          <textarea
                            rows={2}
                            value={q.question}
                            onChange={(e) => handleUpdateLessonQuizQuestion(qIdx, { question: e.target.value })}
                            placeholder="Digite a pergunta ou cole questão completa com alternativas e gabarito para separar automaticamente..."
                            className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 outline-none resize-y"
                          />
                          {canAutoSplit && (
                            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-sky-50 border border-sky-200 rounded-xl">
                              <span className="text-[11px] font-semibold text-sky-900">
                                A IA local detectou alternativas ou gabarito colados neste campo.
                              </span>
                              <button
                                type="button"
                                onClick={() => handleSplitSingleAdminQuizQuestion(qIdx)}
                                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-extrabold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Separar Alternativas e Gabarito Agora
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-700">
                            Alternativas (marque a resposta correta):
                          </label>
                          {q.options.map((opt, optIdx) => {
                            const isCorrect = q.correctOptionIndex === optIdx;
                            return (
                              <div key={optIdx} className="flex items-center gap-2.5">
                                <input
                                  type="radio"
                                  name={`admin_quiz_correct_${q.id || qIdx}`}
                                  checked={isCorrect}
                                  onChange={() => handleUpdateLessonQuizQuestion(qIdx, { correctOptionIndex: optIdx })}
                                  className="w-4 h-4 text-sky-600 focus:ring-sky-500 cursor-pointer shrink-0"
                                />
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => handleUpdateLessonQuizOption(qIdx, optIdx, e.target.value)}
                                  placeholder={`Alternativa ${optIdx + 1}`}
                                  className={`flex-1 p-2 rounded-xl border text-xs text-slate-900 outline-none transition-colors ${
                                    isCorrect
                                      ? 'bg-emerald-50 border-emerald-400 font-semibold'
                                      : 'bg-white border-slate-300 focus:border-sky-500'
                                  }`}
                                />
                                {isCorrect && (
                                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-1 rounded-md whitespace-nowrap shrink-0">
                                    Correta
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Explicação da Resposta Correta</label>
                          <input
                            type="text"
                            value={q.explanation}
                            onChange={(e) => handleUpdateLessonQuizQuestion(qIdx, { explanation: e.target.value })}
                            placeholder="Explique por que esta alternativa é a correta..."
                            className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 outline-none"
                          />
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {lessonModalTab === 'security' && (
                <div className="space-y-4">
                  <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 bg-sky-100 text-sky-700 rounded-xl border border-sky-200 shrink-0">
                          <KeyRound className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-slate-900">Bloqueio Seletivo por Senha</h4>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            Ative esta opção somente nas aulas que exigem a senha obtida pelo aluno ao concluir a atividade em seu outro aplicativo externo.
                          </p>
                        </div>
                      </div>

                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          id="toggle-lesson-password-lock"
                          type="checkbox"
                          checked={lessonPasswordLockEnabled}
                          onChange={(e) => setLessonPasswordLockEnabled(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                      </label>
                    </div>

                    {lessonPasswordLockEnabled && (
                      <div className="pt-3 border-t border-sky-200 space-y-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            Senha para Desbloquear Esta Aula *
                          </label>
                          <div className="relative">
                            <input
                              id="input-lesson-unlock-password"
                              type={showLessonUnlockPassword ? 'text' : 'password'}
                              value={lessonUnlockPassword}
                              onChange={(e) => setLessonUnlockPassword(e.target.value)}
                              placeholder="Digite a senha secreta que o aluno precisará informar"
                              className="w-full p-2.5 pr-10 bg-white border border-sky-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowLessonUnlockPassword(prev => !prev)}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                              title={showLessonUnlockPassword ? 'Ocultar senha' : 'Visualizar senha'}
                            >
                              {showLessonUnlockPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <div className="p-3 bg-white border border-sky-200 rounded-xl text-xs text-slate-700 leading-relaxed">
                          Esta plataforma <strong>nunca exibe nem dá dicas da senha aos alunos</strong>. O conteúdo da aula ficará bloqueado até o aluno digitar exatamente a senha definida acima.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => { setShowAddLessonModal(null); setEditingLessonData(null); setLessonFormError(null); }}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancelar
              </button>
              <button
                id="btn-save-lesson-submit"
                type="button"
                disabled={isSavingModules}
                onClick={() => handleSaveLesson()}
                className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-75 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Save className="w-4 h-4" />
                <span>{editingLessonData ? 'Salvar Mudanças da Aula no Sistema' : 'Criar e Salvar Aula no Sistema'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Detailed Report Modal */}
      <StudentReportModal
        isOpen={Boolean(selectedStudentForReport)}
        onClose={() => setSelectedStudentForReport(null)}
        student={selectedStudentForReport}
        modules={modules}
      />

      {/* Admin User Edit Modal */}
      {editingUserForAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-sky-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 bg-sky-50 border-b border-sky-100 text-slate-900 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white text-sky-600 rounded-xl border border-sky-200 shadow-2xs">
                  <Pencil className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-slate-900">Editar Usuário (Painel Admin)</h3>
                  <p className="text-xs text-slate-600">Modifique dados cadastrais, cargo e defina nova senha</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingUserForAdmin(null)}
                className="p-2 text-slate-500 hover:text-slate-800 hover:bg-white rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (onUpdateUserByAdmin && editingUserForAdmin) {
                  onUpdateUserByAdmin(editingUserForAdmin.id, {
                    name: adminUserForm.name,
                    email: adminUserForm.email,
                    phone: adminUserForm.phone,
                    role: adminUserForm.role,
                    congregation: adminUserForm.congregation,
                    churchRole: adminUserForm.churchRole,
                    ...(adminUserForm.password ? { password: adminUserForm.password } : {})
                  });
                }
                setEditingUserForAdmin(null);
              }}
              className="p-5 overflow-y-auto space-y-4 flex-1 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nome Completo</label>
                <input
                  type="text"
                  required
                  value={adminUserForm.name}
                  onChange={(e) => setAdminUserForm({ ...adminUserForm, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={adminUserForm.email}
                    onChange={(e) => setAdminUserForm({ ...adminUserForm, email: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-sky-600" /> Telefone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="(11) 99999-9999"
                    value={adminUserForm.phone}
                    onChange={(e) => setAdminUserForm({ ...adminUserForm, phone: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium"
                  />
                </div>
              </div>

              <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-2xl space-y-2">
                <label className="block font-bold text-sky-950 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-sky-600" /> Redefinir Senha do Usuário
                </label>
                <input
                  type="text"
                  placeholder="Digite uma nova senha para o usuário"
                  value={adminUserForm.password}
                  onChange={(e) => setAdminUserForm({ ...adminUserForm, password: e.target.value })}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 font-bold"
                />
                <p className="text-[10px] text-sky-800">
                  Como admin, você pode alterar diretamente a senha deste usuário.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Função no Sistema (Role)</label>
                  <select
                    value={adminUserForm.role}
                    onChange={(e) => {
                      const newRole = e.target.value as UserRole;
                      const roleLabels: Record<UserRole, string> = {
                        aluno: 'Aluno de Música',
                        pastor: 'Pastor / Líder Local',
                        professor: 'Professor de Música',
                        admin: 'Administrador do Sistema'
                      };
                      setAdminUserForm({
                        ...adminUserForm,
                        role: newRole,
                        churchRole: adminUserForm.churchRole ? adminUserForm.churchRole : (roleLabels[newRole] || newRole)
                      });
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-bold"
                  >
                    <option value="aluno">Aluno</option>
                    <option value="pastor">Pastor</option>
                    <option value="professor">Professor</option>
                    <option value="admin">Admin (Administrador)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Congregação / Igreja</label>
                  <input
                    type="text"
                    required
                    value={adminUserForm.congregation}
                    onChange={(e) => setAdminUserForm({ ...adminUserForm, congregation: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cargo / Função na Igreja</label>
                <input
                  type="text"
                  placeholder="Ex: Aluno de Teclado, Músico, Levita"
                  value={adminUserForm.churchRole}
                  onChange={(e) => setAdminUserForm({ ...adminUserForm, churchRole: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUserForAdmin(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Salvar Dados do Usuário</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Deletion Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl w-fit border border-rose-200">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Excluir Conta Permanentemente</h3>
              <p className="text-xs text-slate-500 mt-1">
                Tem certeza que deseja excluir o usuário <strong className="text-slate-800">{userToDelete.name}</strong> ({userToDelete.email})? Esta ação não pode ser desfeita.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteUser) onDeleteUser(userToDelete.id);
                  setUserToDelete(null);
                }}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Sim, Excluir Usuário</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Module Deletion Confirmation Modal */}
      {moduleToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl w-fit border border-rose-200">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Excluir Módulo Completo</h3>
              <p className="text-xs text-slate-500 mt-1">
                Tem certeza que deseja excluir o módulo <strong className="text-slate-800">"{moduleToDelete.title}"</strong> e todas as suas aulas? As mudanças serão salvas no sistema.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModuleToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
              >
                Cancelar
              </button>
              <button
                id="btn-confirm-delete-module"
                type="button"
                disabled={isSavingModules}
                onClick={handleConfirmDeleteModule}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-75 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Excluir e Salvar Mudanças no Sistema</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SubModule Deletion Confirmation Modal */}
      {subModuleToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl w-fit border border-rose-200">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Excluir Submódulo</h3>
              <p className="text-xs text-slate-500 mt-1">
                Tem certeza que deseja excluir o módulo <strong className="text-slate-800">"{subModuleToDelete.title}"</strong> e todas as suas aulas? As mudanças serão salvas no sistema.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubModuleToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSavingModules}
                onClick={handleConfirmDeleteSubModule}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-75 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>Excluir Módulo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lesson Deletion Confirmation Modal */}
      {lessonToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl w-fit border border-rose-200">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Excluir Aula</h3>
              <p className="text-xs text-slate-500 mt-1">
                Tem certeza que deseja excluir a aula <strong className="text-slate-800">"{lessonToDelete.title}"</strong>? As mudanças serão salvas no sistema.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLessonToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
              >
                Cancelar
              </button>
              <button
                id="btn-confirm-delete-lesson"
                type="button"
                disabled={isSavingModules}
                onClick={handleConfirmDeleteLesson}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-75 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Excluir e Salvar Mudanças no Sistema</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB: VINCULAR, VENDER & ACESSOS */}
      {activeTab === 'vendas' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-500/10 text-sky-900 rounded-full text-xs font-bold mb-1">
                  <TrendingUp className="w-3.5 h-3.5 text-sky-600" />
                  <span>Controle de Acessos & Vendas por Curso</span>
                </div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">Configuração de Cobrança e Liberações Diretas</h2>
                <p className="text-xs text-slate-500">Defina se seus cursos são pagos ou gratuitos e conceda acessos diretos para pastores venderem ou alunos estudarem.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 mt-6">
              {visibleModules.map((m) => {
                // Find currently authorized pastors
                const authorizedPastors = users.filter(u => u.role === 'pastor' && m.pastorApprovals?.includes(u.id));
                // Find currently authorized students
                const authorizedStudents = users.filter(u => u.role === 'aluno' && m.studentApprovals?.includes(u.id));

                // Pastors not yet authorized
                const availablePastors = users.filter(u => u.role === 'pastor' && !m.pastorApprovals?.includes(u.id));
                // Students not yet authorized
                const availableStudents = users.filter(u => u.role === 'aluno' && !m.studentApprovals?.includes(u.id));

                return (
                  <div key={m.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                      <div>
                        <h3 className="font-extrabold text-slate-900 text-sm">{m.title}</h3>
                        <p className="text-[11px] text-slate-500">Professor: {m.professorName || 'Coordenação Geral'} • Nível: {m.level}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {m.isFree ? (
                          <span className="px-3 py-1 bg-emerald-100 text-emerald-900 rounded-xl text-xs font-black border border-emerald-300">
                            Curso Gratuito
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-sky-100 text-sky-950 rounded-xl text-xs font-black border border-sky-300">
                            Curso Pago: R$ {Number(m.price || 0).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Pastors Access Section */}
                      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <Church className="w-3.5 h-3.5 text-sky-600" />
                            <span>Pastores Autorizados a dar este curso</span>
                          </h4>
                          <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-full">
                            {authorizedPastors.length}
                          </span>
                        </div>

                        {/* List pastors */}
                        <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                          {authorizedPastors.map(p => (
                            <div key={p.id} className="flex items-center justify-between bg-slate-50 p-2 rounded-lg text-[11px]">
                              <span className="font-bold text-slate-800">{p.name} ({p.congregation || 'Igreja'})</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = modules.map(x => x.id === m.id ? {
                                    ...x,
                                    pastorApprovals: (x.pastorApprovals || []).filter(id => id !== p.id)
                                  } : x);
                                  handleTriggerSaveSystem(updated, `Acesso do pastor "${p.name}" revogado para este curso.`);
                                }}
                                className="text-red-600 hover:text-red-800 font-semibold cursor-pointer"
                              >
                                Revogar
                              </button>
                            </div>
                          ))}
                          {authorizedPastors.length === 0 && (
                            <p className="text-[11px] text-slate-400 italic">Nenhum pastor autorizado. Somente administradores têm acesso geral.</p>
                          )}
                        </div>

                        {/* Add Pastor Form */}
                        {availablePastors.length > 0 && (
                          <div className="flex gap-1.5 pt-2 border-t border-slate-100">
                            <select
                              id={`add-pastor-select-${m.id}`}
                              className="flex-1 p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] font-semibold"
                              defaultValue=""
                              onChange={(e) => {
                                const pastorId = e.target.value;
                                if (!pastorId) return;
                                const pastor = users.find(u => u.id === pastorId);
                                if (!pastor) return;
                                const updated = modules.map(x => x.id === m.id ? {
                                  ...x,
                                  pastorApprovals: [...(x.pastorApprovals || []), pastorId]
                                } : x);
                                handleTriggerSaveSystem(updated, `Pastor "${pastor.name}" agora pode liberar este curso.`);
                                e.target.value = "";
                              }}
                            >
                              <option value="" disabled>Selecione um Pastor para autorizar...</option>
                              {availablePastors.map(p => (
                                <option key={p.id} value={p.id}>{p.name} ({p.congregation || 'Sede'})</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      {/* Students Access Section */}
                      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Alunos com Acesso Direto</span>
                          </h4>
                          <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-full">
                            {authorizedStudents.length}
                          </span>
                        </div>

                        {/* List students */}
                        <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                          {authorizedStudents.map(st => (
                            <div key={st.id} className="flex items-center justify-between bg-slate-50 p-2 rounded-lg text-[11px]">
                              <span className="font-bold text-slate-800">{st.name} ({st.congregation || 'Congregação'})</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = modules.map(x => x.id === m.id ? {
                                    ...x,
                                    studentApprovals: (x.studentApprovals || []).filter(id => id !== st.id)
                                  } : x);
                                  handleTriggerSaveSystem(updated, `Acesso direto do aluno "${st.name}" revogado para este curso.`);
                                }}
                                className="text-red-600 hover:text-red-800 font-semibold cursor-pointer"
                              >
                                Revogar
                              </button>
                            </div>
                          ))}
                          {authorizedStudents.length === 0 && (
                            <p className="text-[11px] text-slate-400 italic">Nenhum aluno possui acesso direto a este curso ainda.</p>
                          )}
                        </div>

                        {/* Add Student Form */}
                        {availableStudents.length > 0 && (
                          <div className="flex gap-1.5 pt-2 border-t border-slate-100">
                            <select
                              id={`add-student-select-${m.id}`}
                              className="flex-1 p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] font-semibold"
                              defaultValue=""
                              onChange={(e) => {
                                const studentId = e.target.value;
                                if (!studentId) return;
                                const student = users.find(u => u.id === studentId);
                                if (!student) return;
                                const updated = modules.map(x => x.id === m.id ? {
                                  ...x,
                                  studentApprovals: [...(x.studentApprovals || []), studentId]
                                } : x);
                                handleTriggerSaveSystem(updated, `Aluno "${student.name}" recebeu acesso direto a este curso.`);
                                e.target.value = "";
                              }}
                            >
                              <option value="" disabled>Selecione um Aluno para dar acesso direto...</option>
                              {availableStudents.map(st => (
                                <option key={st.id} value={st.id}>{st.name} ({st.congregation || 'Local'})</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB: HISTÓRICO DE LOGINS */}
      {activeTab === 'logins' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs animate-in fade-in duration-200 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-100 text-sky-900 rounded-full text-xs font-bold mb-1 border border-sky-200">
                <Clock className="w-3.5 h-3.5 text-sky-700" />
                <span>Auditoria Geral & Acessos</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">Histórico de Login de Todos os Alunos</h2>
              <p className="text-xs text-slate-500">Monitore os acessos recentes, horários de login e sessões de todos os alunos cadastrados na plataforma.</p>
            </div>
            
            <div className="text-xs font-bold px-3.5 py-2 bg-slate-100 text-slate-700 rounded-xl border border-slate-200">
              Total de Alunos: {students.length}
            </div>
          </div>

          <HorizontalScrollContainer ariaLabel="Tabela de histórico de logins dos alunos">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-extrabold text-[11px] uppercase tracking-wider">
                  <th className="pb-3 px-3">Aluno</th>
                  <th className="pb-3 px-3">Congregação</th>
                  <th className="pb-3 px-3">Último Acesso</th>
                  <th className="pb-3 px-3">Status Atual</th>
                  <th className="pb-3 px-3">Histórico Recente de Sessões</th>
                  <th className="pb-3 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {students.map((student) => {
                  const isOnlineRecently = student.lastLoginAt && (new Date().getTime() - new Date(student.lastLoginAt).getTime() < 24 * 60 * 60 * 1000);
                  const history = student.accessHistory || [];
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/85 transition-colors">
                      <td className="py-4 px-3 font-bold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={student.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.email}`}
                            alt={student.name}
                            className="w-9 h-9 rounded-full border border-slate-200 object-cover shrink-0"
                          />
                          <div>
                            <p className="font-extrabold text-slate-900">{student.name}</p>
                            <p className="text-[11px] text-slate-400 font-normal">{student.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-3 font-semibold text-slate-600">
                        <span className="px-2.5 py-1 bg-slate-100 rounded-lg text-slate-700 border border-slate-200">
                          {student.congregation || 'Igreja Local'}
                        </span>
                      </td>
                      <td className="py-4 px-3">
                        {student.lastLoginAt ? (
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${isOnlineRecently ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                              {new Date(student.lastLoginAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })} às {new Date(student.lastLoginAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {isOnlineRecently && (
                              <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 inline-block">
                                🔥 Acesso Recente
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Nunca acessou</span>
                        )}
                      </td>
                      <td className="py-4 px-3">
                        {student.activeCodeUntil && new Date(student.activeCodeUntil) > new Date() ? (
                          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 rounded-lg text-[11px] font-extrabold border border-emerald-300 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Liberado</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-slate-100 text-slate-500 rounded-lg text-[11px] font-bold border border-slate-200 inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>Pendente</span>
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-3">
                        {history.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {history.slice(0, 3).map((sess, i) => (
                              <span
                                key={sess.id || i}
                                className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                                  i === 0
                                    ? 'bg-sky-100 text-sky-950 font-bold border border-sky-300 shadow-2xs'
                                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                                }`}
                                title={`Login em ${new Date(sess.loginAt).toLocaleString('pt-BR')}`}
                              >
                                {new Date(sess.loginAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ({new Date(sess.loginAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}) {i === 0 && '⭐'}
                              </span>
                            ))}
                            {history.length > 3 && (
                              <span className="text-[10px] text-slate-400 font-bold self-center">
                                +{history.length - 3} sessões
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px] italic">Sem registro de sessão</span>
                        )}
                      </td>
                      <td className="py-4 px-3 text-right">
                        <button
                          onClick={() => setSelectedStudentForReport(student)}
                          className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-950 rounded-xl text-xs font-bold transition-colors border border-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Ver Relatório</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </HorizontalScrollContainer>
        </div>
      )}

      {/* Student Printable Report Modal */}
      <StudentReportModal
        isOpen={Boolean(selectedStudentForReport)}
        onClose={() => setSelectedStudentForReport(null)}
        student={selectedStudentForReport}
        modules={modules}
      />

      {/* Class Printable PDF Report Modal */}
      <ClassReportPrintModal
        isOpen={isClassReportOpen}
        onClose={() => setIsClassReportOpen(false)}
        students={users.filter(u => u.role === 'aluno')}
        modules={modules}
        pastorName={adminUser.name}
        congregation={adminUser.congregation || 'Geral'}
      />

      {/* Mandatory Duration Approval Modal for Admin */}
      <ApprovalDurationModal
        isOpen={Boolean(approvingUserForAdmin)}
        onClose={() => setApprovingUserForAdmin(null)}
        onConfirm={(durationHours) => {
          if (approvingUserForAdmin) {
            onApproveStudentDirectly(approvingUserForAdmin.id, durationHours);
          }
          setApprovingUserForAdmin(null);
        }}
        student={approvingUserForAdmin}
      />

      {/* Global Course Structure & Lesson Reorder Modal */}
      <CourseStructureReorderModal
        isOpen={isReorderModalOpen}
        onClose={() => setIsReorderModalOpen(false)}
        modules={modules}
        onSaveReorderedModules={async (reordered) => {
          await handleTriggerSaveSystem(reordered, 'Nova organização de módulos e aulas salva com sucesso no sistema!');
        }}
      />

      {/* Modal for adding a new user (Professor/Admin/Pastor) */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-sky-200 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-100 text-sky-700 rounded-xl border border-sky-200">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg">Cadastrar Novo Professor ou Admin</h3>
                  <p className="text-xs text-slate-500">Adicione uma nova conta administrativa ou perfil docente.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddUserModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!addUserForm.name || !addUserForm.email || !addUserForm.password) return;
                const newUser: User = {
                  id: `usr_${Date.now()}`,
                  name: addUserForm.name,
                  email: addUserForm.email,
                  phone: addUserForm.phone,
                  password: addUserForm.password,
                  role: addUserForm.role,
                  congregation: addUserForm.congregation || 'Coordenação Geral',
                  churchRole: addUserForm.churchRole || 'Membro',
                  avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${addUserForm.email}`,
                  joinedAt: new Date().toISOString().split('T')[0]
                };
                await saveUserToFirestore(newUser);
                setShowAddUserModal(false);
                setAddUserForm({
                  name: '',
                  email: '',
                  phone: '',
                  password: '',
                  role: 'professor',
                  congregation: '',
                  churchRole: ''
                });
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Completo *:</label>
                <input
                  type="text"
                  required
                  value={addUserForm.name}
                  onChange={(e) => setAddUserForm({ ...addUserForm, name: e.target.value })}
                  placeholder="Ex: Pr. Cláudio Duarte"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-950 focus:bg-white focus:outline-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail de Acesso *:</label>
                <input
                  type="email"
                  required
                  value={addUserForm.email}
                  onChange={(e) => setAddUserForm({ ...addUserForm, email: e.target.value })}
                  placeholder="professor@email.com"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-950 focus:bg-white focus:outline-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone / WhatsApp:</label>
                <input
                  type="tel"
                  value={addUserForm.phone}
                  onChange={(e) => setAddUserForm({ ...addUserForm, phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-950 focus:bg-white focus:outline-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Senha Inicial *:</label>
                <input
                  type="password"
                  required
                  value={addUserForm.password}
                  onChange={(e) => setAddUserForm({ ...addUserForm, password: e.target.value })}
                  placeholder="Senha forte"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-950 focus:bg-white focus:outline-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Acesso (Perfil) *:</label>
                <select
                  value={addUserForm.role}
                  onChange={(e) => {
                    const newRole = e.target.value as UserRole;
                    const roleLabels: Record<UserRole, string> = {
                      aluno: 'Aluno de Música',
                      pastor: 'Pastor / Líder Local',
                      professor: 'Professor de Música',
                      admin: 'Administrador do Sistema'
                    };
                    setAddUserForm({
                      ...addUserForm,
                      role: newRole,
                      churchRole: addUserForm.churchRole ? addUserForm.churchRole : roleLabels[newRole]
                    });
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-950 focus:bg-white focus:outline-sky-600"
                >
                  <option value="aluno">Aluno (Acesso aos cursos e materiais)</option>
                  <option value="pastor">Pastor (Aprova acessos para alunos locais)</option>
                  <option value="professor">Professor (Gere seus próprios cursos & acessos)</option>
                  <option value="admin">Administrador Geral (Acesso total ao sistema)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Congregação / Igreja:</label>
                <input
                  type="text"
                  value={addUserForm.congregation}
                  onChange={(e) => setAddUserForm({ ...addUserForm, congregation: e.target.value })}
                  placeholder="Ex: Assembleia de Deus Sede"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-950 focus:bg-white focus:outline-sky-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Cadastrar Conta</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal to Assign Co-Professors and Pastors to a Specific Course */}
      {courseToAssignProfessors && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-sky-200 max-h-[90vh] flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-sky-100 text-sky-900 rounded-2xl border border-sky-200">
                  <Users className="w-5 h-5 text-sky-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg">
                    Relacionar Professores ao Curso
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1">
                    {courseToAssignProfessors.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCourseToAssignProfessors(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Primary Professor Info */}
            <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-2xl flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] font-extrabold uppercase text-sky-800 tracking-wider">Professor Principal (Criador)</span>
                <p className="font-bold text-slate-900">{courseToAssignProfessors.professorName || 'Coordenação Geral'}</p>
              </div>
              <span className="px-2.5 py-1 bg-sky-100 text-sky-900 font-bold rounded-lg text-[10px] border border-sky-200">
                Gestor Principal
              </span>
            </div>

            {/* Search Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Selecione os Professores Auxiliares / Pastores Co-Instrutores:
              </label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={coProfSearchTerm}
                  onChange={(e) => setCoProfSearchTerm(e.target.value)}
                  placeholder="Buscar por nome, e-mail ou congregação..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-sky-600"
                />
              </div>
            </div>

            {/* List of candidate professors and pastors */}
            <div className="flex-1 overflow-y-auto max-h-60 border border-slate-200 rounded-2xl p-2 space-y-1">
              {users
                .filter(u => 
                  (u.role === 'professor' || u.role === 'pastor' || u.role === 'admin') &&
                  (u.name.toLowerCase().includes(coProfSearchTerm.toLowerCase()) ||
                   u.email.toLowerCase().includes(coProfSearchTerm.toLowerCase()) ||
                   u.congregation.toLowerCase().includes(coProfSearchTerm.toLowerCase()))
                )
                .map(u => {
                  const isChecked = selectedCoProfIds.includes(u.id);
                  const isPrimary = u.id === courseToAssignProfessors.professorId;

                  return (
                    <label
                      key={u.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl transition-all ${
                        isPrimary
                          ? 'bg-slate-100 opacity-60 cursor-not-allowed'
                          : isChecked
                            ? 'bg-sky-50 border border-sky-200 text-sky-950 font-bold'
                            : 'hover:bg-slate-50 text-slate-700 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          disabled={isPrimary}
                          checked={isPrimary || isChecked}
                          onChange={() => handleToggleCoProfInModal(u.id)}
                          className="w-4 h-4 text-sky-600 border-slate-300 rounded focus:ring-sky-500 cursor-pointer"
                        />
                        <img
                          src={u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                          alt={u.name}
                          className="w-8 h-8 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <p className="text-xs font-bold text-slate-900 flex items-center gap-1">
                            <span>{u.name}</span>
                            {isPrimary && <span className="text-[9px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded">(Principal)</span>}
                          </p>
                          <p className="text-[10px] text-slate-500">{u.email} • {u.congregation}</p>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {u.role}
                      </span>
                    </label>
                  );
                })}

              {users.filter(u => u.role === 'professor' || u.role === 'pastor' || u.role === 'admin').length === 0 && (
                <p className="text-center py-6 text-xs text-slate-400 italic">
                  Nenhum professor ou pastor cadastrado no sistema.
                </p>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <span className="text-xs font-bold text-sky-900 bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
                {selectedCoProfIds.length} professor(es)/pastor(es) selecionado(s)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCourseToAssignProfessors(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveCoProfessors}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Save className="w-4 h-4" />
                  <span>Salvar Relação</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
