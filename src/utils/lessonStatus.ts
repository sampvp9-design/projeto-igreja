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

export function isLessonCompleted(
  lesson?: Lesson | null,
  prog?: StudentLessonProgress
): boolean {
  if (!lesson || isLessonComingSoon(lesson)) return false;
  const mode = getLessonCompletionMode(lesson);
  const activityRequired = Boolean(lesson.interactiveActivity?.enabled && lesson.interactiveActivity?.requiredToPass);
  const activityOk = activityRequired ? Boolean(prog?.interactiveActivityPassed) : true;

  if (mode === 'free') {
    return Boolean(prog?.manualCompleted && activityOk);
  }
  if (mode === 'video_only') {
    return Boolean(prog?.watchedVideo && activityOk);
  }
  return Boolean(prog?.watchedVideo && prog?.quizPassed && activityOk);
}

export function getLessonStatusInfo(
  isUnlocked: boolean,
  prog?: StudentLessonProgress,
  passingScorePercentage = 70,
  isPasswordLockedPending = false,
  completionMode: LessonCompletionMode = 'video_and_quiz',
  lesson?: Pick<Lesson, 'interactiveActivity' | 'isComingSoon' | 'comingSoonDate'>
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

  if (completionMode === 'free') {
    if (prog?.manualCompleted && !activityPending) {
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

    if (prog?.manualCompleted && activityPending) {
      return {
        status: 'VIDEO_WATCHED',
        label: 'Atividade Prática Pendente',
        shortLabel: 'Prática Pendente',
        badgeBg: 'bg-sky-50',
        badgeText: 'text-sky-950 font-bold',
        badgeBorder: 'border-sky-300',
        dotColor: 'bg-sky-600',
        iconType: 'clock',
        description: 'Conclua a atividade prática no teclado para liberar a próxima aula.',
        quizStatusLabel: 'Prática Pendente'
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
    if (prog?.watchedVideo && !activityPending) {
      return {
        status: 'APPROVED',
        label: 'Concluída (Vídeo Assistido)',
        shortLabel: 'Assistida',
        badgeBg: 'bg-emerald-50',
        badgeText: 'text-emerald-900 font-bold',
        badgeBorder: 'border-emerald-300',
        dotColor: 'bg-emerald-600',
        iconType: 'check',
        description: 'Vídeo assistido com sucesso! Esta aula não exige quiz e a próxima aula já está liberada.',
        quizStatusLabel: 'Sem Quiz (Só Vídeo)'
      };
    }

    if (prog?.watchedVideo && activityPending) {
      return {
        status: 'VIDEO_WATCHED',
        label: 'Atividade Prática Pendente',
        shortLabel: 'Prática Pendente',
        badgeBg: 'bg-sky-50',
        badgeText: 'text-sky-950 font-bold',
        badgeBorder: 'border-sky-300',
        dotColor: 'bg-sky-600',
        iconType: 'clock',
        description: 'Vídeo assistido! Conclua a atividade prática obrigatória no teclado para liberar a próxima aula.',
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
      description: activityRequired
        ? 'Assista ao vídeo explicativo, marque como assistido e conclua a atividade prática obrigatória para avançar.'
        : 'Aula disponível. Assista ao vídeo explicativo e clique em "Marcar Aula como Assistida" para liberar a próxima aula.',
      quizStatusLabel: 'Sem Quiz (Só Vídeo)'
    };
  }

  // Default: video_and_quiz
  // If passed
  if (prog?.quizPassed) {
    const score = prog.quizScore ?? 100;
    if (activityPending) {
      return {
        status: 'VIDEO_WATCHED',
        label: `Quiz Aprovado (${score}%) - Prática Pendente`,
        shortLabel: 'Prática Pendente',
        badgeBg: 'bg-sky-50',
        badgeText: 'text-sky-950 font-bold',
        badgeBorder: 'border-sky-300',
        dotColor: 'bg-sky-600',
        iconType: 'clock',
        description: `Quiz aprovado com ${score}%! Conclua também a atividade prática obrigatória no teclado para liberar a próxima aula.`,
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
