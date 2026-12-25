import { Lesson, LessonCompletionMode, StudentLessonProgress } from '../types';

export type LessonProgressStatus = 'COMING_SOON' | 'LOCKED' | 'PASSWORD_LOCKED' | 'NOT_STARTED' | 'VIDEO_WATCHED' | 'QUIZ_FAILED' | 'APPROVED';

export interface StatusInfo {
  status: LessonProgressStatus;
  label: string;
  shortLabel: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  dotColor: string;
  iconType: 'lock' | 'play' | 'clock' | 'x' | 'check';
  description: string;
  quizStatusLabel: string;
}

export function isLessonComingSoon(lesson?: Pick<Lesson, 'isComingSoon'> | null): boolean {
  return Boolean(lesson?.isComingSoon);
}

export function formatComingSoonDate(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('pt-BR');
}

export function getPublishedLessons(lessons: Lesson[] = []): Lesson[] {
  return lessons.filter((l) => l && !isLessonComingSoon(l));
}

export function getLessonCompletionMode(lesson?: Pick<Lesson, 'completionMode'> | null): LessonCompletionMode {
  return lesson?.completionMode || 'video_and_quiz';
}

export function lessonRequiresQuiz(lesson?: Pick<Lesson, 'completionMode' | 'isComingSoon'> | null): boolean {
  if (isLessonComingSoon(lesson)) return false;
  return getLessonCompletionMode(lesson) === 'video_and_quiz';
}

export function lessonHasGameTask(lesson?: Pick<Lesson, 'gameTask' | 'isComingSoon'> | null): boolean {
  if (!lesson || isLessonComingSoon(lesson)) return false;
  return Boolean(lesson.gameTask?.enabled && sanitizeSafeExternalUrl(lesson.gameTask?.url));
}

export function isLessonCompleted(
  lesson?: Lesson | null,
  prog?: StudentLessonProgress
): boolean {
  if (!lesson || isLessonComingSoon(lesson)) return false;
  const mode = getLessonCompletionMode(lesson);
  const activityRequired = Boolean(lesson.interactiveActivity?.enabled && lesson.interactiveActivity?.requiredToPass);
  const activityOk = activityRequired ? Boolean(prog?.interactiveActivityPassed) : true;
  const gameRequired = lessonHasGameTask(lesson);
  const gameOk = gameRequired ? Boolean(prog?.gameCompleted) : true;

  if (mode === 'free') {
    return Boolean(prog?.manualCompleted && activityOk && gameOk);
  }
  if (mode === 'video_only') {
    return Boolean(prog?.watchedVideo && activityOk && gameOk);
  }
  return Boolean(prog?.watchedVideo && prog?.quizPassed && activityOk && gameOk);
}

export function getLessonStatusInfo(
  isUnlocked: boolean,
  prog?: StudentLessonProgress,
  passingScorePercentage = 70,
  isPasswordLockedPending = false,
  completionMode: LessonCompletionMode = 'video_and_quiz',
  lesson?: Pick<Lesson, 'interactiveActivity' | 'isComingSoon' | 'comingSoonDate' | 'gameTask'>
): StatusInfo {
  if (isLessonComingSoon(lesson)) {
    const formattedDate = formatComingSoonDate(lesson?.comingSoonDate);
    return {
      status: 'COMING_SOON',
      label: formattedDate ? `Em Breve · ${formattedDate}` : 'Em Breve',
      shortLabel: 'Em Breve',
      badgeBg: 'bg-sky-50/70',
      badgeText: 'text-sky-800 font-bold',
      badgeBorder: 'border-sky-200',
      dotColor: 'bg-sky-400',
      iconType: 'clock',
      description: formattedDate
        ? `Aula em preparação com previsão de liberação para ${formattedDate}. Não bloqueia seu avanço.`
        : 'Aula em preparação. Ela não conta no progresso nem bloqueia as próximas aulas.',
      quizStatusLabel: 'Em Breve'
    };
  }

  if (!isUnlocked) {
    return {
      status: 'LOCKED',
      label: 'Bloqueado',
      shortLabel: 'Bloqueado',
      badgeBg: 'bg-slate-100',
      badgeText: 'text-slate-700 font-bold',
      badgeBorder: 'border-slate-300',
      dotColor: 'bg-slate-500',
      iconType: 'lock',
      description: 'Conclua as aulas anteriores para desbloquear esta aula.',
      quizStatusLabel: 'Bloqueado'
    };
  }

  if (isPasswordLockedPending) {
    return {
      status: 'PASSWORD_LOCKED',
      label: 'Aguardando Senha',
      shortLabel: 'Senha',
      badgeBg: 'bg-sky-50',
      badgeText: 'text-sky-900 font-bold',
      badgeBorder: 'border-sky-300',
      dotColor: 'bg-sky-600',
      iconType: 'lock',
      description: 'Esta aula é protegida. Insira a senha de liberação obtida após concluir a atividade correspondente.',
      quizStatusLabel: 'Aguardando Senha'
    };
  }

  const activityRequired = Boolean(lesson?.interactiveActivity?.enabled && lesson?.interactiveActivity?.requiredToPass);
  const activityPending = activityRequired && !prog?.interactiveActivityPassed;
  const gameRequired = lessonHasGameTask(lesson);
  const gamePending = gameRequired && !prog?.gameCompleted;

  if (completionMode === 'free') {
    if (prog?.manualCompleted && !activityPending && !gamePending) {
      return {
        status: 'APPROVED',
        label: 'Concluída',
        shortLabel: 'Concluída',
        badgeBg: 'bg-emerald-50',
        badgeText: 'text-emerald-900 font-bold',
        badgeBorder: 'border-emerald-300',
        dotColor: 'bg-emerald-600',
        iconType: 'check',
        description: 'Aula concluída com sucesso! A próxima aula já está liberada.',
        quizStatusLabel: 'Concluída'
      };
    }

    if (prog?.manualCompleted && (activityPending || gamePending)) {
      return {
        status: 'VIDEO_WATCHED',
        label: gamePending && !activityPending ? 'Joguinho Pendente' : 'Atividade Prática Pendente',
        shortLabel: gamePending && !activityPending ? 'Joguinho Pendente' : 'Prática Pendente',
        badgeBg: 'bg-sky-50',
        badgeText: 'text-sky-950 font-bold',
        badgeBorder: 'border-sky-300',
        dotColor: 'bg-sky-600',
        iconType: 'clock',
        description: gamePending && !activityPending
          ? 'Abra a aba Joguinho e marque como jogado para liberar a próxima aula.'
          : 'Conclua a atividade prática no teclado para liberar a próxima aula.',
        quizStatusLabel: gamePending && !activityPending ? 'Joguinho Pendente' : 'Prática Pendente'
      };
    }

    return {
      status: 'NOT_STARTED',
      label: '',
      shortLabel: '',
      badgeBg: 'bg-transparent',
      badgeText: 'text-slate-600',
      badgeBorder: 'border-transparent',
      dotColor: 'bg-sky-500',
      iconType: 'play',
      description: '',
      quizStatusLabel: ''
    };
  }

  if (completionMode === 'video_only') {
    if (prog?.watchedVideo && !activityPending && !gamePending) {
      return {
        status: 'APPROVED',
        label: 'Concluída (Vídeo Assistido)',
        shortLabel: 'Assistida',
        badgeBg: 'bg-emerald-50',
        badgeText: 'text-emerald-900 font-bold',
        badgeBorder: 'border-emerald-300',
        dotColor: 'bg-emerald-600',
        iconType: 'check',
        description: 'Aula concluída com sucesso! A próxima aula já está liberada.',
        quizStatusLabel: 'Sem Quiz (Só Vídeo)'
      };
    }

    if (prog?.watchedVideo && (activityPending || gamePending)) {
      return {
        status: 'VIDEO_WATCHED',
        label: gamePending && !activityPending ? 'Joguinho Pendente' : 'Atividade Prática Pendente',
        shortLabel: gamePending && !activityPending ? 'Joguinho Pendente' : 'Prática Pendente',
        badgeBg: 'bg-sky-50',
        badgeText: 'text-sky-950 font-bold',
        badgeBorder: 'border-sky-300',
        dotColor: 'bg-sky-600',
        iconType: 'clock',
        description: gamePending && !activityPending
          ? 'Vídeo assistido! Abra a aba Joguinho e marque como jogado para liberar a próxima aula.'
          : 'Vídeo assistido! Conclua a atividade prática obrigatória no teclado para liberar a próxima aula.',
        quizStatusLabel: 'Sem Quiz (Só Vídeo)'
      };
    }

    return {
      status: 'NOT_STARTED',
      label: 'Não Iniciada',
      shortLabel: 'Não Iniciada',
      badgeBg: 'bg-slate-100',
      badgeText: 'text-slate-800 font-bold',
      badgeBorder: 'border-slate-300',
      dotColor: 'bg-slate-500',
      iconType: 'play',
      description: gameRequired
        ? 'Assista ao vídeo e marque o joguinho como jogado para avançar.'
        : activityRequired
        ? 'Assista ao vídeo explicativo, marque como assistido e conclua a atividade prática obrigatória para avançar.'
        : 'Aula disponível. Assista ao vídeo explicativo e clique em "Marcar Aula como Assistida" para liberar a próxima aula.',
      quizStatusLabel: 'Sem Quiz (Só Vídeo)'
    };
  }

  // Default: video_and_quiz
  // If passed
  if (prog?.quizPassed) {
    const score = prog.quizScore ?? 100;
    if (activityPending || gamePending) {
      return {
        status: 'VIDEO_WATCHED',
        label: gamePending && !activityPending ? `Quiz Aprovado (${score}%) - Joguinho Pendente` : `Quiz Aprovado (${score}%) - Prática Pendente`,
        shortLabel: gamePending && !activityPending ? 'Joguinho Pendente' : 'Prática Pendente',
        badgeBg: 'bg-sky-50',
        badgeText: 'text-sky-950 font-bold',
        badgeBorder: 'border-sky-300',
        dotColor: 'bg-sky-600',
        iconType: 'clock',
        description: gamePending && !activityPending
          ? `Quiz aprovado com ${score}%! Abra a aba Joguinho e marque como jogado para liberar a próxima aula.`
          : `Quiz aprovado com ${score}%! Conclua também a atividade prática obrigatória no teclado para liberar a próxima aula.`,
        quizStatusLabel: `Aprovado com ${score}%`
      };
    }
    return {
      status: 'APPROVED',
      label: `Concluído & Aprovado (${score}%)`,
      shortLabel: `Aprovado (${score}%)`,
      badgeBg: 'bg-emerald-50',
      badgeText: 'text-emerald-900 font-bold',
      badgeBorder: 'border-emerald-300',
      dotColor: 'bg-emerald-600',
      iconType: 'check',
      description: `Parabéns! Aula concluída e aprovada no Quiz com nota ${score}%. Material em PDF liberado.`,
      quizStatusLabel: `Aprovado com ${score}%`
    };
  }

  // If attempted quiz but failed (score < passingScorePercentage or quizPassed is false despite attempts > 0 or score existing)
  const hasQuizAttempt = (prog?.attempts && prog.attempts > 0) || (prog?.quizScore !== undefined && prog?.quizScore !== null && prog.quizScore > 0);
  
  if (hasQuizAttempt && !prog?.quizPassed) {
    const score = prog?.quizScore ?? 0;
    return {
      status: 'QUIZ_FAILED',
      label: `Nota: ${score}% · Refazer Quiz`,
      shortLabel: `Nota ${score}%`,
      badgeBg: 'bg-sky-50',
      badgeText: 'text-sky-900 font-bold',
      badgeBorder: 'border-sky-300',
      dotColor: 'bg-sky-600',
      iconType: 'clock',
      description: `Sua nota no Quiz foi ${score}% (meta: ${passingScorePercentage}%). Você é capaz e consegue — revise as questões e tente mais uma vez!`,
      quizStatusLabel: `Nota ${score}% - Refazer`
    };
  }

  // If watched video, but quiz not done yet
  if (prog?.watchedVideo) {
    return {
      status: 'VIDEO_WATCHED',
      label: 'Em Andamento (Quiz Pendente)',
      shortLabel: 'Quiz Pendente',
      badgeBg: 'bg-sky-50',
      badgeText: 'text-sky-950 font-bold',
      badgeBorder: 'border-sky-300',
      dotColor: 'bg-sky-600',
      iconType: 'clock',
      description: `Vídeo assistido com sucesso! Para concluir a aula, responda o Quiz de Fixação (mínimo ${passingScorePercentage}%).`,
      quizStatusLabel: 'Não Iniciado (Pendente)'
    };
  }

  // Unlocked, but video not watched yet
  return {
    status: 'NOT_STARTED',
    label: 'Não Iniciada',
    shortLabel: 'Não Iniciada',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-800 font-bold',
    badgeBorder: 'border-slate-300',
    dotColor: 'bg-slate-500',
    iconType: 'play',
    description: `Aula disponível. Assista ao vídeo explicativo e realize o Quiz ao final (mínimo ${passingScorePercentage}%).`,
    quizStatusLabel: 'Não Iniciado'
  };
}

export function sanitizeBadgeHexColor(hexColor?: string): string {
  if (!hexColor) return '#0284c7';
  const trimmed = hexColor.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`.toLowerCase();
  }
  return '#0284c7';
}

export function getReadableBadgeTextColor(hexColor?: string): '#FFFFFF' | '#0F172A' {
  const safeHex = sanitizeBadgeHexColor(hexColor);
  const r = parseInt(safeHex.slice(1, 3), 16) / 255;
  const g = parseInt(safeHex.slice(3, 5), 16) / 255;
  const b = parseInt(safeHex.slice(5, 7), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.45 ? '#0F172A' : '#FFFFFF';
}

export interface CertificateMilestoneState {
  hasCertificateMilestone: boolean;
  milestoneLesson: Lesson | null;
  requiredLessons: Lesson[];
  completedRequiredCount: number;
  isCertificateUnlocked: boolean;
  lessonsAfterMilestoneCount: number;
}

export function getCertificateMilestoneState(
  publishedLessons: Lesson[] = [],
  userProgress: Record<string, StudentLessonProgress> = {}
): CertificateMilestoneState {
  const milestoneIndex = publishedLessons.findIndex((l) => Boolean(l?.isCertificateMilestone));
  const hasCertificateMilestone = milestoneIndex >= 0;
  const milestoneLesson = hasCertificateMilestone ? publishedLessons[milestoneIndex] : null;
  const requiredLessons = hasCertificateMilestone
    ? publishedLessons.slice(0, milestoneIndex + 1)
    : publishedLessons;
  const completedRequiredCount = requiredLessons.filter(
    (l) => l?.id && isLessonCompleted(l, userProgress[l.id])
  ).length;
  const isCertificateUnlocked =
    requiredLessons.length > 0 && completedRequiredCount === requiredLessons.length;
  const lessonsAfterMilestoneCount = hasCertificateMilestone
    ? Math.max(0, publishedLessons.length - (milestoneIndex + 1))
    : 0;

  return {
    hasCertificateMilestone,
    milestoneLesson,
    requiredLessons,
    completedRequiredCount,
    isCertificateUnlocked,
    lessonsAfterMilestoneCount
  };
}

export function sanitizeSafeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Reject unsafe explicit schemes (e.g. javascript:, data:, vbscript:)
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      return null;
    }
  }

  const candidate = schemeMatch ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}


