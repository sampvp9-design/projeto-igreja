import { StudentLessonProgress } from '../types';

export type LessonProgressStatus = 'LOCKED' | 'PASSWORD_LOCKED' | 'NOT_STARTED' | 'VIDEO_WATCHED' | 'QUIZ_FAILED' | 'APPROVED';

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

export function getLessonStatusInfo(
  isUnlocked: boolean,
  prog?: StudentLessonProgress,
  passingScorePercentage = 70,
  isPasswordLockedPending = false
): StatusInfo {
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

  // If passed
  if (prog?.quizPassed) {
    const score = prog.quizScore ?? 100;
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
      label: `Reprovado no Quiz (${score}%)`,
      shortLabel: `Reprovado (${score}%)`,
      badgeBg: 'bg-slate-100',
      badgeText: 'text-slate-900 font-bold',
      badgeBorder: 'border-slate-300',
      dotColor: 'bg-slate-700',
      iconType: 'x',
      description: `Atenção: Sua nota no Quiz foi ${score}%. É necessário no mínimo ${passingScorePercentage}% para ser aprovado. Revise o vídeo e refaça o Quiz!`,
      quizStatusLabel: `Reprovado (${score}%) - Refazer`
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
