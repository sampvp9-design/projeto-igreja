export type UserRole = 'aluno' | 'pastor' | 'professor' | 'admin';

export type LessonCompletionMode = 'video_and_quiz' | 'video_only' | 'free';

export interface StudentLessonProgress {
  watchedVideo: boolean;
  quizPassed: boolean;
  quizScore: number; // 0 to 100
  attempts: number;
  interactiveActivityPassed?: boolean;
  gameCompleted?: boolean;
  passwordUnlocked?: boolean;
  manualCompleted?: boolean;
  completedAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  password?: string;
  role: UserRole;
  congregation: string;
  activeCodeUntil?: string; // ISO String
  avatar?: string;
  joinedAt?: string;
  churchRole?: string;
  progress?: Record<string, StudentLessonProgress>; // key: lessonId
  isApproved?: boolean;
  unlockedCourseIds?: string[]; // IDs of courses unlocked for this student via pastor code or approval
  assignedCourseIds?: string[]; // IDs of courses assigned specifically to this student
  affiliatedPastorId?: string;
  pastorMessage?: string;
  lastLoginAt?: string;
  totalStudyMinutes?: number;
  adFreeUntil?: string; // ISO String - user is ad-free until this date
  totalOfferedReais?: number; // Total amount in BRL offered
  notifications?: AppNotification[];
  accessHistory?: Array<{
    id: string;
    loginAt: string;
    durationMinutes?: number;
  }>;
}

export type InteractiveActivityType = 'single_note' | 'chord' | 'scale' | 'harmonic_field';

export interface InteractiveActivityStep {
  degreeLabel: string; // e.g. "I Grau", "II Grau (Dm)"
  chordName: string; // e.g. "C", "Dm"
  targetNotes: string[]; // e.g. ['C4', 'E4', 'G4']
}

export interface InteractiveActivityQuestion {
  id: string;
  type: InteractiveActivityType;
  prompt: string; // Enunciado da pergunta
  instructions?: string;
  targetNotes: string[]; // Para single_note, chord, scale
  harmonicFieldSteps?: InteractiveActivityStep[]; // Para harmonic_field grau por grau
  octaveMode?: 'exact' | 'any_octave'; // Oitava exata ou qualquer oitava
  hideKeyLabels?: boolean; // Ocultar nomes das notas nas teclas
  explanation?: string;
}

export interface InteractiveActivity {
  enabled: boolean;
  requiredToPass?: boolean; // Se a aprovação na atividade prática é obrigatória para concluir a aula
  title?: string;
  instructions?: string;
  // Campos legados para compatibilidade com aulas anteriores
  type?: InteractiveActivityType;
  targetNotes?: string[];
  explanation?: string;
  // Novo suporte a múltiplas perguntas
  questions?: InteractiveActivityQuestion[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface LessonBadge {
  id: string;
  text: string;
  color: string; // Hex color string e.g. '#0284c7'
}

export interface LessonGameTask {
  enabled: boolean;
  url: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  youtubeUrl: string;
  youtubeVideoId: string;
  thumbnailUrl?: string; // Capa ou thumbnail personalizada da aula
  pdfTitle: string;
  pdfUrl: string;
  pdfSummary: string;
  pdfEnabled?: boolean; // Option to show or hide PDF material in the lesson
  description?: string; // Video lesson detailed description
  chordsHighlight?: string[]; // e.g., ['C', 'G', 'Am', 'F']
  quiz: QuizQuestion[];
  completionMode?: LessonCompletionMode; // 'video_and_quiz' (default) | 'video_only' | 'free'
  isComingSoon?: boolean; // When true, visible as locked 'Em Breve' for students and excluded from progress/certificate
  comingSoonDate?: string; // Optional YYYY-MM-DD expected release date
  customBadges?: LessonBadge[]; // Custom badges (phrase + color) configured by admin or professor
  isCertificateMilestone?: boolean; // When true, completing published lessons up to this lesson unlocks the certificate while allowing extra lessons after it
  gameTask?: LessonGameTask; // External mini-game link rendered as a cute clickable game logo for students
  passingScorePercentage?: number; // 0 to 100, default 70
  passwordLockEnabled?: boolean;
  unlockPassword?: string;
  interactiveActivity?: InteractiveActivity;
  order: number;
}

export type CourseThemeId = 
  | 'netflix_dark'
  | 'midnight_blue'
  | 'emerald_sanctuary'
  | 'royal_amethyst'
  | 'warm_sepia'
  | 'nordic_slate'
  | 'pure_alabaster';

export interface AppThemeConfig {
  studentThemeId: CourseThemeId;
  pastorThemeId: CourseThemeId;
  adminThemeId: CourseThemeId;
}

export interface CourseSubModule {
  id: string;
  title: string;
  description?: string;
  order: number;
  lessons: Lesson[];
}

export interface CourseModule {
  id: string;
  title: string;
  description: string;
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
  order: number;
  colorPaletteId?: CourseThemeId;
  lessons: Lesson[]; // backward compatibility/fallback flat lessons list
  subModules?: CourseSubModule[]; // 3-level hierarchy: Course -> Modules -> Lessons
  professorId?: string; // ID of the professor who owns/is linked to this course
  professorName?: string; // Name of the linked professor
  coProfessorIds?: string[]; // IDs of auxiliary professors/pastors linked to this course
  coProfessorNames?: string[]; // Names of auxiliary professors/pastors linked to this course
  price?: number; // Price of the course, 0 if free
  isFree?: boolean; // Whether the course is free
  pastorApprovals?: string[]; // List of pastor user IDs who are authorized to distribute codes for this course
  authorizedPastorIds?: string[]; // Pastors explicitly authorized by this professor to generate codes for this course
  studentApprovals?: string[]; // List of student user IDs who have direct access to this course
  
  // Landing Page (Netflix style) visual properties
  tagline?: string;
  category?: 'Louvor & Adoração' | 'Harmonia & Teoria' | 'Hinos da Harpa' | 'Worship Contemporâneo' | 'Ministério de Louvor';
  coverImage?: string;
  backdropImage?: string;
  trailerVideoId?: string;
  badgeText?: string;
  isOriginal?: boolean;
  isComingSoon?: boolean;
  tags?: string[];
  features?: string[];
}

export interface PastorCode {
  id: string;
  code: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  expiresAt: string;
  durationHours: number;
  durationLabel: string;
  status: 'active' | 'expired' | 'revoked';
  usagesCount: number;
  maxUses?: number; // 0 or undefined = unlimited
  note: string;
  targetCourseIds?: string[]; // ['all'] or specific course IDs unlocked by this code
  targetCourseNames?: string[]; // Course names unlocked by this code
  professorId?: string; // ID of the professor whose course is being unlocked
  professorName?: string; // Name of the professor
}

export interface ActivityReport {
  studentId: string;
  studentName: string;
  congregation: string;
  lessonsCompleted: number;
  totalLessons: number;
  averageQuizScore: number;
  lastActive: string;
  pastorCodeActive: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'access_expiration' | 'new_module' | 'announcement' | 'system';
  createdAt: string;
  read: boolean;
  actionUrl?: string;
  actionLabel?: string;
  actionType?: 'open_code_modal' | 'view_module' | 'contact_pastor';
  targetModuleId?: string;
}

export interface AdVideoItem {
  id: string;
  title: string;
  description?: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  durationSeconds: number;
  skipAfterSeconds: number;
  allowedTriggers?: ('lessonCount' | 'timeBased' | 'afterLogin' | 'afterCourseCompletion' | 'afterQuiz' | 'afterLesson')[];
}

export interface AdConfig {
  enabled: boolean;
  frequencyLessons: number; // Exibe anúncios a cada N aulas de cursos gratuitos
  centsPerAdFreeDay: number; // ex: 10 = R$ 0,10 por cada 1 dia sem anúncios
  pixKey?: string;
  pixQrCodeUrl?: string;
  videos: AdVideoItem[];
  adOrderMode?: 'sequential' | 'random'; // Ordem de exibição dos anúncios
  disableContributionMessages?: boolean; // Desativa todas as mensagens de contribuição e ofertas para os alunos
  // Advanced trigger configurations
  triggerModes?: {
    lessonCountEnabled?: boolean;
    timeBasedEnabled?: boolean;
    afterLoginEnabled?: boolean;
    afterCourseCompletionEnabled?: boolean;
    afterQuizEnabled?: boolean;
    afterLessonEnabled?: boolean;
  };
  timeBasedIntervalValue?: number; // e.g. 3, 1, 30, etc.
  timeBasedIntervalUnit?: 'seconds' | 'minutes' | 'hours'; // Unit of the time-based trigger
}

export interface OfferingRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  congregation?: string;
  amountReais: number;
  adFreeDaysGranted: number;
  offeredAt: string;
  approvedAt?: string;
  status: 'approved' | 'pending' | 'rejected';
  receiptUrl?: string;
  note?: string;
}

export interface AdAnalyticsStats {
  totalImpressions: number;
  totalClicks: number;
  triggersTriggered: {
    lessonCount: number;
    timeBased: number;
    afterLogin: number;
    afterCourseCompletion: number;
    afterQuiz: number;
    afterLesson: number;
  };
  userClicks: {
    [userId: string]: {
      userName: string;
      userEmail: string;
      clicksCount: number;
      impressionsCount: number;
    };
  };
}

export type BackupRestoreMode = 'replace' | 'merge';

export type BackupProgressStage =
  | 'idle'
  | 'reading'
  | 'safety_backup'
  | 'clearing'
  | 'writing_modules'
  | 'writing_users'
  | 'writing_codes'
  | 'writing_offerings'
  | 'writing_config'
  | 'syncing'
  | 'done'
  | 'error';

export interface BackupProgressInfo {
  stage: BackupProgressStage;
  message: string;
  progressPercent: number;
}

export interface SystemBackupPayload {
  schemaVersion: number;
  appName: string;
  databaseId: string;
  exportedAt: string;
  exportedBy: {
    id: string;
    name: string;
    email: string;
  };
  summary: {
    modulesCount: number;
    subModulesCount: number;
    lessonsCount: number;
    usersCount: number;
    pastorCodesCount: number;
    offeringsCount: number;
    adVideosCount: number;
  };
  data: {
    modules: CourseModule[];
    users: User[];
    pastorCodes: PastorCode[];
    offerings: OfferingRecord[];
    config: {
      settings: {
        pastorMessage: string;
        studentThemeId: CourseThemeId;
        pastorThemeId: CourseThemeId;
        adminThemeId: CourseThemeId;
      };
      adSettings: AdConfig;
      adStats: AdAnalyticsStats;
    };
    localPreferences?: {
      readNotifIds?: string[];
    };
  };
}






