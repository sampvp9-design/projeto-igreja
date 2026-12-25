import React, { useState, useEffect } from 'react';
import { Lesson, LessonBadge, LessonGameTask, LessonCompletionMode, QuizQuestion, InteractiveActivity, InteractiveActivityType, InteractiveActivityQuestion } from '../types';
import { 
  X, Save, Video, Youtube, FileText, Upload, Paperclip, Music, 
  HelpCircle, Plus, Trash2, CheckCircle2, Sparkles, AlertCircle, Eye, EyeOff, Image as ImageIcon, Lock, KeyRound, Award, Clock
} from 'lucide-react';
import { extractYouTubeVideoId, formatYouTubeWatchUrl, getYouTubeEmbedUrl } from '../utils/youtube';
import { sanitizeBadgeHexColor, sanitizeSafeExternalUrl } from '../utils/lessonStatus';
import { PhotoUploader } from './PhotoUploader';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';
import { LocalQuizSmartImporter } from './LocalQuizSmartImporter';
import { LessonBadgeEditor } from './LessonBadgeEditor';
import { LessonGameTaskEditor } from './LessonGameTaskEditor';
import { looksLikeUnseparatedQuestionBlob, parseQuizWithLocalAI } from '../utils/localQuizParser';

interface TeacherLessonModalProps {
  isOpen: boolean;
  moduleId: string;
  subModuleId?: string;
  editingLesson?: Lesson | null;
  onClose: () => void;
  onSave: (lesson: Lesson, moduleId: string, subModuleId?: string) => void;
}

const COMMON_CHORDS = [
  'C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim',
  'C7M', 'Dm7', 'Em7', 'F7M', 'G7', 'Am7', 'G/B', 'F/A', 'C/E',
  'D', 'E', 'A', 'B', 'F#m', 'C#m', 'G#m'
];

const PIANO_NOTES = [
  'C3', 'C#3', 'D3', 'D#3', 'E3', 'F3', 'F#3', 'G3', 'G#3', 'A3', 'A#3', 'B3',
  'C4', 'C#4', 'D4', 'D#4', 'E4', 'F4', 'F#4', 'G4', 'G#4', 'A4', 'A#4', 'B4',
  'C5', 'C#5', 'D5', 'D#5', 'E5', 'F5', 'F#5', 'G5', 'G#5', 'A5', 'A#5', 'B5'
];

const PRESET_ACTIVITIES = [
  {
    label: 'Acorde C Maior (Dó - Mi - Sol)',
    type: 'chord' as InteractiveActivityType,
    title: 'Toque o Acorde de Dó Maior (C)',
    instructions: 'Pressione as teclas C4 (Dó), E4 (Mi) e G4 (Sol) juntas no teclado virtual.',
    notes: ['C4', 'E4', 'G4'],
    explanation: 'Excelente! O acorde de C Maior é a tríade fundamental formada por Tônica (C), Terça Maior (E) e Quinta Justa (G).'
  },
  {
    label: 'Acorde G Maior (Sol - Si - Ré)',
    type: 'chord' as InteractiveActivityType,
    title: 'Toque o Acorde de Sol Maior (G)',
    instructions: 'Pressione as teclas G4 (Sol), B4 (Si) e D5 (Ré) no teclado virtual.',
    notes: ['G4', 'B4', 'D5'],
    explanation: 'Muito bem! O acorde de Sol Maior (G) é o 5º grau da escala de Dó, trazendo brilho e resolução harmônica.'
  },
  {
    label: 'Acorde Am (Lá Menor)',
    type: 'chord' as InteractiveActivityType,
    title: 'Toque o Acorde de Lá Menor (Am)',
    instructions: 'Pressione as notas A4 (Lá), C5 (Dó) e E5 (Mi) para formar o acorde menor.',
    notes: ['A4', 'C5', 'E5'],
    explanation: 'Perfeito! O acorde de Lá menor (Am) é o relativo menor da tonalidade de C, muito usado em louvores emotivos.'
  },
  {
    label: 'Acorde F Maior (Fá - Lá - Dó)',
    type: 'chord' as InteractiveActivityType,
    title: 'Toque o Acorde de Fá Maior (F)',
    instructions: 'Pressione as notas F4 (Fá), A4 (Lá) e C5 (Dó) no teclado.',
    notes: ['F4', 'A4', 'C5'],
    explanation: 'Ótimo! O acorde de Fá Maior (F) é o 4º grau da escala de Dó Maior.'
  },
  {
    label: 'Escala de Dó Maior (C)',
    type: 'scale' as InteractiveActivityType,
    title: 'Execute a Escala de Dó Maior',
    instructions: 'Toque todas as notas naturais em sequência: C4, D4, E4, F4, G4, A4, B4, C5.',
    notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
    explanation: 'Magnífico! A escala diatônica maior segue o padrão: Tom, Tom, Semitom, Tom, Tom, Tom, Semitom.'
  },
  {
    label: 'Nota Central (Dó 4 / C4)',
    type: 'single_note' as InteractiveActivityType,
    title: 'Identifique a Nota Dó Central (C4)',
    instructions: 'Encontre e pressione a tecla C4 (Dó Central) no teclado virtual.',
    notes: ['C4'],
    explanation: 'Correto! A nota C4 é a referência central para pianistas e tecladistas no louvor.'
  }
];

export const TeacherLessonModal: React.FC<TeacherLessonModalProps> = ({
  isOpen,
  moduleId,
  subModuleId,
  editingLesson,
  onClose,
  onSave
}) => {
  const [activeTab, setActiveTab] = useState<'video' | 'pdf' | 'chords' | 'activity' | 'quiz'>('video');

  // General & Video Info
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [order, setOrder] = useState(1);

  // PDF Info
  const [pdfEnabled, setPdfEnabled] = useState(true);
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfSummary, setPdfSummary] = useState('');
  const [pdfFileName, setPdfFileName] = useState('');

  // Chords
  const [chords, setChords] = useState<string[]>(['C', 'G', 'Am', 'F']);
  const [newChordInput, setNewChordInput] = useState('');

  // Interactive Activity (Multi-question support)
  const [activityEnabled, setActivityEnabled] = useState(false);
  const [activityRequiredToPass, setActivityRequiredToPass] = useState(false);
  const [activityTitle, setActivityTitle] = useState('');
  const [activityQuestions, setActivityQuestions] = useState<InteractiveActivityQuestion[]>([]);

  // Quiz & Completion Mode
  const [completionMode, setCompletionMode] = useState<LessonCompletionMode>('video_and_quiz');
  const [isComingSoon, setIsComingSoon] = useState<boolean>(false);
  const [comingSoonDate, setComingSoonDate] = useState<string>('');
  const [customBadges, setCustomBadges] = useState<LessonBadge[]>([]);
  const [gameTask, setGameTask] = useState<LessonGameTask>({ enabled: false, url: '' });
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [passingScorePercentage, setPassingScorePercentage] = useState<number>(70);

  // Selective Password Lock
  const [passwordLockEnabled, setPasswordLockEnabled] = useState<boolean>(false);
  const [unlockPassword, setUnlockPassword] = useState<string>('');
  const [showUnlockPassword, setShowUnlockPassword] = useState<boolean>(false);

  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setValidationError(null);
    if (editingLesson) {
      setTitle(editingLesson.title || '');
      setSubtitle(editingLesson.subtitle || '');
      setDescription(editingLesson.description || '');
      setDurationMinutes(editingLesson.durationMinutes || 20);
      setYoutubeUrl(editingLesson.youtubeUrl || '');
      setThumbnailUrl(editingLesson.thumbnailUrl || '');
      setOrder(editingLesson.order || 1);

      setPdfEnabled(editingLesson.pdfEnabled !== false);
      setPdfTitle(editingLesson.pdfTitle || '');
      setPdfUrl(editingLesson.pdfUrl || '');
      setPdfSummary(editingLesson.pdfSummary || '');
      setPdfFileName(editingLesson.pdfUrl && editingLesson.pdfUrl.startsWith('data:') ? (editingLesson.pdfTitle || 'apostila.pdf') : '');

      setChords(editingLesson.chordsHighlight && editingLesson.chordsHighlight.length > 0 ? editingLesson.chordsHighlight : ['C', 'G', 'Am', 'F']);

      if (editingLesson.interactiveActivity) {
        setActivityEnabled(editingLesson.interactiveActivity.enabled !== false);
        setActivityRequiredToPass(Boolean(editingLesson.interactiveActivity.requiredToPass));
        setActivityTitle(editingLesson.interactiveActivity.title || 'Desafio Prático');
        if (editingLesson.interactiveActivity.questions && editingLesson.interactiveActivity.questions.length > 0) {
          setActivityQuestions(editingLesson.interactiveActivity.questions);
        } else {
          setActivityQuestions([{
            id: `q_legacy_${Date.now()}`,
            type: editingLesson.interactiveActivity.type || 'chord',
            prompt: editingLesson.interactiveActivity.title || 'Atividade Prática',
            instructions: editingLesson.interactiveActivity.instructions || '',
            targetNotes: editingLesson.interactiveActivity.targetNotes || ['C4', 'E4', 'G4'],
            octaveMode: 'any_octave',
            hideKeyLabels: false,
            explanation: editingLesson.interactiveActivity.explanation || ''
          }]);
        }
      } else {
        setActivityEnabled(false);
        setActivityRequiredToPass(false);
        setActivityTitle('Desafio Prático de Teclado');
        setActivityQuestions([{
          id: `q_${Date.now()}`,
          type: 'chord',
          prompt: 'Toque o Acorde de C Maior (Dó - Mi - Sol)',
          instructions: 'Pressione as notas C4, E4 e G4 juntas no teclado.',
          targetNotes: ['C4', 'E4', 'G4'],
          octaveMode: 'any_octave',
          hideKeyLabels: false,
          explanation: 'Muito bem! O acorde de C Maior é a tríade fundamental.'
        }]);
      }

      setQuizQuestions(editingLesson.quiz && editingLesson.quiz.length > 0 ? editingLesson.quiz : [
        {
          id: `q_${Date.now()}_1`,
          question: `Qual o objetivo principal ensinado na aula "${editingLesson.title}"?`,
          options: [
            'Compreender a aplicação prática das notas e acordes no louvor',
            'Tocar o mais rápido possível sem prestar atenção no ritmo',
            'Ignorar as notas de passagem na harmonia',
            'Nenhuma das alternativas'
          ],
          correctOptionIndex: 0,
          explanation: 'A compreensão prática e a aplicação congregacional são fundamentais para o ministério de louvor.'
        }
      ]);
      setPassingScorePercentage(
        typeof editingLesson.passingScorePercentage === 'number'
          ? Math.min(100, Math.max(0, editingLesson.passingScorePercentage))
          : 70
      );
      setCompletionMode(editingLesson.completionMode || 'video_and_quiz');
      setIsComingSoon(Boolean(editingLesson.isComingSoon));
      setComingSoonDate(editingLesson.comingSoonDate || '');
      setCustomBadges(
        Array.isArray(editingLesson.customBadges)
          ? editingLesson.customBadges.map((b) => ({
              id: b.id || `badge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              text: b.text || '',
              color: sanitizeBadgeHexColor(b.color)
            }))
          : []
      );
      setPasswordLockEnabled(Boolean(editingLesson.passwordLockEnabled));
      setGameTask({
        enabled: Boolean(editingLesson.gameTask?.enabled),
        url: editingLesson.gameTask?.url || ''
      });
      setUnlockPassword(editingLesson.unlockPassword || '');
      setShowUnlockPassword(false);
    } else {
      // Default new lesson
      setTitle('');
      setSubtitle('');
      setDescription('');
      setDurationMinutes(20);
      setYoutubeUrl('');
      setThumbnailUrl('');
      setOrder(1);

      setPdfEnabled(true);
      setPdfTitle('Apostila de Apoio da Aula.pdf');
      setPdfUrl('');
      setPdfSummary('');
      setPdfFileName('');

      setChords(['C', 'G', 'Am', 'F']);

      setActivityEnabled(true);
      setActivityRequiredToPass(false);
      setActivityTitle('Desafio Prático de Teclado');
      setActivityQuestions([{
        id: `q_${Date.now()}`,
        type: 'chord',
        prompt: 'Toque o Acorde de C Maior (Dó - Mi - Sol)',
        instructions: 'Pressione as notas C4, E4 e G4 juntas no teclado virtual.',
        targetNotes: ['C4', 'E4', 'G4'],
        octaveMode: 'any_octave',
        hideKeyLabels: false,
        explanation: 'Parabéns! Você tocou o acorde de C Maior com precisão.'
      }]);

      setQuizQuestions([
        {
          id: `q_${Date.now()}_1`,
          question: 'Qual o conceito principal apresentado nesta aula?',
          options: [
            'Aplicação harmônica correta e postura no teclado',
            'Tocar sem respeitar a dinâmica do culto',
            'Substituir todos os acordes sem critério',
            'Nenhuma das anteriores'
          ],
          correctOptionIndex: 0,
          explanation: 'O estudo de postura, harmonia e dinâmica garante uma execução perfeita no ministério de louvor.'
        }
      ]);
      setCompletionMode('video_and_quiz');
      setIsComingSoon(false);
      setComingSoonDate('');
      setCustomBadges([]);
      setGameTask({ enabled: false, url: '' });
      setPassingScorePercentage(70);
      setPasswordLockEnabled(false);
      setUnlockPassword('');
      setShowUnlockPassword(false);
    }
  }, [editingLesson, isOpen]);

  if (!isOpen) return null;

  const currentYtId = extractYouTubeVideoId(youtubeUrl);

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setValidationError('Por favor, selecione um arquivo no formato PDF.');
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        setValidationError('O arquivo PDF não pode ultrapassar 15MB.');
        return;
      }
      setValidationError(null);
      const reader = new FileReader();
      reader.onload = (event) => {
        const res = event.target?.result as string;
        setPdfUrl(res);
        setPdfFileName(file.name);
        if (!pdfTitle || pdfTitle === 'Apostila de Apoio da Aula.pdf') {
          setPdfTitle(file.name);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddChord = () => {
    const c = newChordInput.trim();
    if (c && !chords.includes(c)) {
      setChords([...chords, c]);
      setNewChordInput('');
    }
  };

  const handleRemoveChord = (chordToRemove: string) => {
    setChords(chords.filter(c => c !== chordToRemove));
  };

  const handleApplyActivityPreset = (preset: typeof PRESET_ACTIVITIES[0]) => {
    const newQ: InteractiveActivityQuestion = {
      id: `q_${Date.now()}`,
      type: preset.type,
      prompt: preset.title,
      instructions: preset.instructions,
      targetNotes: preset.notes,
      octaveMode: 'any_octave',
      hideKeyLabels: false,
      explanation: preset.explanation
    };
    setActivityQuestions([...activityQuestions, newQ]);
    setActivityEnabled(true);
  };

  const handleAddQuizQuestion = () => {
    const newQ: QuizQuestion = {
      id: `q_${Date.now()}_${quizQuestions.length + 1}`,
      question: 'Nova pergunta de fixação?',
      options: ['Opção 1 (Correta)', 'Opção 2', 'Opção 3', 'Opção 4'],
      correctOptionIndex: 0,
      explanation: 'Explicação detalhada da resposta correta.'
    };
    setQuizQuestions([...quizQuestions, newQ]);
  };

  const handleUpdateQuizQuestion = (index: number, updated: Partial<QuizQuestion>) => {
    const next = [...quizQuestions];
    next[index] = { ...next[index], ...updated };
    setQuizQuestions(next);
  };

  const handleUpdateQuizOption = (qIndex: number, optIndex: number, text: string) => {
    const next = [...quizQuestions];
    const newOpts = [...next[qIndex].options];
    newOpts[optIndex] = text;
    next[qIndex] = { ...next[qIndex], options: newOpts };
    setQuizQuestions(next);
  };

  const handleDeleteQuizQuestion = (index: number) => {
    if (quizQuestions.length <= 1) {
      setValidationError('A aula deve conter pelo menos 1 pergunta no quiz.');
      return;
    }
    setValidationError(null);
    setQuizQuestions(quizQuestions.filter((_, i) => i !== index));
  };

  const handleImportQuizQuestions = (imported: QuizQuestion[], mode: 'append' | 'replace') => {
    setValidationError(null);
    if (mode === 'replace') {
      setQuizQuestions(imported);
      return;
    }
    setQuizQuestions(prev => {
      const onlyBlankPlaceholder =
        prev.length === 1 &&
        prev[0].question.trim() === 'Nova pergunta de fixação?';
      return onlyBlankPlaceholder ? imported : [...prev, ...imported];
    });
  };

  const handleSplitSingleQuizQuestion = (qIndex: number) => {
    const target = quizQuestions[qIndex];
    if (!target) return;
    const parsed = parseQuizWithLocalAI(target.question);
    if (parsed.questions.length === 0) return;

    const [first, ...rest] = parsed.questions;
    const next = [...quizQuestions];
    next[qIndex] = {
      ...next[qIndex],
      question: first.question,
      options: first.options,
      correctOptionIndex: first.correctOptionIndex,
      explanation: first.explanation || next[qIndex].explanation
    };

    if (rest.length > 0) {
      const extraQuestions: QuizQuestion[] = rest.map((pq, i) => ({
        id: `q_split_${Date.now()}_${i}`,
        question: pq.question,
        options: pq.options,
        correctOptionIndex: pq.correctOptionIndex,
        explanation: pq.explanation || ''
      }));
      next.splice(qIndex + 1, 0, ...extraQuestions);
    }

    setQuizQuestions(next);
    setValidationError(null);
  };

  const handleAddActivityQuestion = () => {
    const newQ: InteractiveActivityQuestion = {
      id: `q_${Date.now()}_${activityQuestions.length + 1}`,
      type: 'chord',
      prompt: 'Novo Desafio Prático',
      instructions: 'Pressione as notas corretas no teclado virtual.',
      targetNotes: ['C4', 'E4', 'G4'],
      octaveMode: 'any_octave',
      hideKeyLabels: false,
      explanation: 'Excelente! Você concluiu este passo com sucesso.'
    };
    setActivityQuestions([...activityQuestions, newQ]);
  };

  const handleUpdateActivityQuestion = (index: number, updated: Partial<InteractiveActivityQuestion>) => {
    const next = [...activityQuestions];
    next[index] = { ...next[index], ...updated };
    setActivityQuestions(next);
  };

  const handleDeleteActivityQuestion = (index: number) => {
    if (activityQuestions.length <= 1) {
      setValidationError('O desafio deve conter pelo menos 1 pergunta prática.');
      return;
    }
    setValidationError(null);
    setActivityQuestions(activityQuestions.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setValidationError('Por favor, informe o título da aula na aba 1. Vídeo Aula & Geral.');
      setActiveTab('video');
      return;
    }
    if (passwordLockEnabled && !unlockPassword.trim()) {
      setValidationError('Informe a senha de desbloqueio ou desative o bloqueio por senha na aba 1.');
      setActiveTab('video');
      return;
    }
    const safeGameUrl = sanitizeSafeExternalUrl(gameTask.url);
    if (gameTask.enabled && !safeGameUrl) {
      setValidationError('Informe um link válido (começando com http:// ou https://) para o joguinho ou desative a opção.');
      setActiveTab('video');
      return;
    }
    setValidationError(null);

    const trimmedYt = youtubeUrl.trim();
    const finalExtractedId = extractYouTubeVideoId(trimmedYt);
    const finalYtWatchUrl = finalExtractedId
      ? (trimmedYt.startsWith('http') ? trimmedYt : formatYouTubeWatchUrl(finalExtractedId))
      : (trimmedYt || '');

    const clampedPassingScore = Math.min(100, Math.max(0, Math.round(Number(passingScorePercentage) || 0)));

    const finalLesson: Lesson = {
      id: editingLesson?.id || `les_${Date.now()}`,
      moduleId,
      title: title.trim(),
      subtitle: subtitle.trim() || 'Subtítulo da aula',
      description: description.trim(),
      durationMinutes: Number(durationMinutes) || 20,
      youtubeUrl: finalYtWatchUrl,
      youtubeVideoId: finalExtractedId || undefined,
      thumbnailUrl: thumbnailUrl.trim() || undefined,
      pdfTitle: pdfTitle.trim() || (pdfUrl ? 'Apostila de Apoio da Aula.pdf' : ''),
      pdfUrl: pdfUrl.trim(),
      pdfSummary: pdfSummary.trim(),
      pdfEnabled: pdfEnabled,
      chordsHighlight: chords,
      order: Number(order) || 1,
      completionMode,
      isComingSoon,
      comingSoonDate: isComingSoon && comingSoonDate.trim() ? comingSoonDate.trim() : undefined,
      customBadges: customBadges
        .map((b) => ({
          id: b.id || `badge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          text: b.text.trim(),
          color: sanitizeBadgeHexColor(b.color)
        }))
        .filter((b) => b.text.length > 0).length > 0
        ? customBadges
            .map((b) => ({
              id: b.id || `badge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              text: b.text.trim(),
              color: sanitizeBadgeHexColor(b.color)
            }))
            .filter((b) => b.text.length > 0)
        : undefined,
      isCertificateMilestone: editingLesson?.isCertificateMilestone,
      gameTask: gameTask.enabled && safeGameUrl ? { enabled: true, url: safeGameUrl } : undefined,
      passingScorePercentage: clampedPassingScore,
      passwordLockEnabled,
      unlockPassword: passwordLockEnabled ? unlockPassword.trim() : undefined,
      interactiveActivity: activityEnabled ? {
        enabled: true,
        requiredToPass: activityRequiredToPass,
        title: activityTitle.trim() || 'Desafio Prático de Teclado',
        questions: activityQuestions.length > 0 ? activityQuestions : [{
          id: `q_${Date.now()}`,
          type: 'chord',
          prompt: 'Toque o Acorde de C Maior',
          targetNotes: ['C4', 'E4', 'G4'],
          octaveMode: 'any_octave',
          hideKeyLabels: false
        }]
      } : undefined,
      quiz: completionMode === 'video_and_quiz'
        ? (quizQuestions.length > 0 ? quizQuestions : [
            {
              id: `q_${Date.now()}_1`,
              question: `Qual o objetivo principal ensinado na aula "${title.trim()}"?`,
              options: ['Opção Correta 1', 'Opção 2', 'Opção 3', 'Opção 4'],
              correctOptionIndex: 0,
              explanation: 'Esta é a resposta correta de acordo com a aula ensinada.'
            }
          ])
        : quizQuestions
    };

    onSave(finalLesson, moduleId, subModuleId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white border border-sky-200 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-900 animate-in fade-in zoom-in-95">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-sky-100 flex items-center justify-between bg-sky-50/70 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                {editingLesson ? 'Estúdio da Aula: Editar Conteúdo' : 'Estúdio da Aula: Nova Aula Completa'}
              </h2>
              <p className="text-xs text-slate-600">
                Personalize vídeo, PDF, cifras, senha de desbloqueio, atividade prática e quiz de avaliação.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-sky-100 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Validation Error Banner */}
        {validationError && (
          <div className="p-3.5 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between gap-2 px-6">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationError(null)}
              className="text-rose-600 hover:text-rose-900 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <HorizontalScrollContainer
          ariaLabel="Abas de edição da aula"
          className="border-b border-slate-200 bg-slate-50/70 px-4 sm:px-6 pb-1.5 shrink-0"
          scrollClassName="flex gap-2"
          variant="compact"
        >
          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'video'
                ? 'border-sky-600 text-sky-700 bg-white rounded-t-xl'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Video className="w-4 h-4" />
            <span>1. Vídeo Aula & Senha</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pdf')}
            className={`py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'pdf'
                ? 'border-sky-600 text-sky-700 bg-white rounded-t-xl'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>2. Material PDF</span>
            {pdfUrl && <span className="w-2 h-2 rounded-full bg-emerald-500"></span>}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('chords')}
            className={`py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'chords'
                ? 'border-sky-600 text-sky-700 bg-white rounded-t-xl'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Music className="w-4 h-4" />
            <span>3. Acordes & Cifras ({chords.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'activity'
                ? 'border-sky-600 text-sky-700 bg-white rounded-t-xl'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4 text-sky-600" />
            <span>4. Teclado Interativo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('quiz')}
            className={`py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'quiz'
                ? 'border-sky-600 text-sky-700 bg-white rounded-t-xl'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="w-4 h-4 text-sky-600" />
            <span>
              {completionMode === 'video_and_quiz'
                ? `5. Quiz (${quizQuestions.length})`
                : '5. Quiz (Oculto)'}
            </span>
          </button>
        </HorizontalScrollContainer>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          
          {/* TAB 1: VIDEO & GERAL & PASSWORD LOCK */}
          {activeTab === 'video' && (
            <div className="space-y-5 animate-in fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Título da Aula *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Aula 01 - Postura das Mãos e Acordes Maiores"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Duração Estimada (Minutos)</label>
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={durationMinutes}
                    onChange={e => setDurationMinutes(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Subtítulo / Resumo Rápido</label>
                <input
                  type="text"
                  placeholder="Ex: Fundamentos essenciais para tocar teclado no louvor com segurança"
                  value={subtitle}
                  onChange={e => setSubtitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Descrição Detalhada da Aula & Conteúdo</label>
                <textarea
                  rows={4}
                  placeholder="Explique detalhadamente o que o aluno aprenderá neste vídeo, técnicas explicadas, passagens bíblicas sobre louvor, etc."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                />
              </div>

              {/* Disponibilidade: Em Breve */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Clock className={`w-4 h-4 shrink-0 ${isComingSoon ? 'text-sky-600' : 'text-slate-400'}`} />
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900">Marcar aula como &ldquo;Em Breve&rdquo;</h4>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        Visível e bloqueada para alunos, sem contar no progresso nem travar as próximas aulas.
                      </p>
                    </div>
                  </div>
                  <button
                    id="toggle-teacher-lesson-coming-soon"
                    type="button"
                    role="switch"
                    aria-checked={isComingSoon}
                    onClick={() => setIsComingSoon(prev => !prev)}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                      isComingSoon ? 'bg-sky-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        isComingSoon ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {isComingSoon && (
                  <div className="pt-2 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-2">
                    <label htmlFor="input-teacher-coming-soon-date" className="text-xs font-bold text-slate-700 whitespace-nowrap shrink-0">
                      Data prevista (opcional):
                    </label>
                    <input
                      id="input-teacher-coming-soon-date"
                      type="date"
                      value={comingSoonDate}
                      onChange={e => setComingSoonDate(e.target.value)}
                      className="w-full sm:w-auto bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 min-h-[40px]"
                    />
                    {comingSoonDate && (
                      <button
                        type="button"
                        onClick={() => setComingSoonDate('')}
                        className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer self-start sm:self-center whitespace-nowrap"
                      >
                        Limpar data
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Regra de Conclusão da Aula */}
              <div className="bg-sky-50/70 border border-sky-200 p-4 sm:p-5 rounded-2xl space-y-3">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">Regra de Conclusão e Liberação</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Escolha o que o aluno precisa fazer nesta aula para liberar a próxima. As perguntas do quiz ficam salvas mesmo se o quiz estiver oculto.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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
                    const isActive = completionMode === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setCompletionMode(option.value)}
                        className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          isActive
                            ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                            : 'bg-white text-slate-800 border-sky-200 hover:border-sky-400 hover:bg-sky-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-xs sm:text-sm whitespace-nowrap">{option.title}</span>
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

              {/* Bloqueio Seletivo por Senha */}
              <div className="bg-sky-50 border border-sky-200 p-4 sm:p-5 rounded-2xl space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-sky-100 text-sky-700 border border-sky-200 shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">Bloqueio Seletivo por Senha</h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Exija uma senha para desbloquear esta aula (fornecida pelo seu app externo após concluir a atividade). A plataforma nunca revela a senha ao aluno.
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={passwordLockEnabled}
                      onChange={e => setPasswordLockEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                  </label>
                </div>

                {passwordLockEnabled && (
                  <div className="pt-2 border-t border-sky-200 space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                      <span>Senha de Desbloqueio desta Aula *</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showUnlockPassword ? 'text' : 'password'}
                        value={unlockPassword}
                        onChange={e => setUnlockPassword(e.target.value)}
                        placeholder="Digite a senha secreta que desbloqueará esta aula"
                        className="w-full bg-white border border-sky-300 rounded-xl px-4 py-2.5 pr-10 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowUnlockPassword(prev => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {showUnlockPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Badges Editor (available to professors & admins) */}
              <LessonBadgeEditor
                badges={customBadges}
                onChange={setCustomBadges}
                idPrefix="input-teacher-badge"
              />

              {/* External Mini-Game Task Editor */}
              <LessonGameTaskEditor
                gameTask={gameTask}
                onChange={setGameTask}
                idPrefix="input-teacher-game-task"
              />

              {/* Lesson Custom Photo Cover / Thumbnail Uploader */}
              <div className="bg-slate-50 border border-slate-200 p-4 sm:p-5 rounded-2xl space-y-3">
                <PhotoUploader
                  value={thumbnailUrl}
                  onChange={(newThumb) => setThumbnailUrl(newThumb)}
                  onRemove={() => setThumbnailUrl('')}
                  label="Foto de Capa / Thumbnail Personalizada da Aula"
                  description="Envie uma foto do seu celular/câmera para personalizar a capa da aula na visão dos alunos."
                  aspectRatio="16:9"
                  maxSizeKb={55}
                  helperBadge="celular/câmera"
                />

                {currentYtId && !thumbnailUrl && (
                  <button
                    type="button"
                    onClick={() => setThumbnailUrl(`https://img.youtube.com/vi/${currentYtId}/hqdefault.jpg`)}
                    className="mt-2 px-3 py-1.5 bg-white hover:bg-sky-50 text-sky-700 text-xs font-bold rounded-xl border border-sky-200 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
                    <span>Usar Thumbnail Padrão do YouTube</span>
                  </button>
                )}
              </div>

              {/* YouTube Video Link & Preview */}
              <div className="bg-slate-50 border border-slate-200 p-4 sm:p-5 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sky-700 font-bold text-sm">
                    <Youtube className="w-5 h-5" />
                    <span>Vídeo Aula no YouTube</span>
                  </div>
                  {currentYtId && (
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> ID: {currentYtId}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">
                    URL do Vídeo no YouTube ou Código ID do Vídeo
                  </label>
                  <input
                    type="text"
                    placeholder="https://www.youtube.com/watch?v=J---aiyznGQ ou apenas o ID"
                    value={youtubeUrl}
                    onChange={e => setYoutubeUrl(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                {currentYtId ? (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                      <Eye className="w-4 h-4 text-sky-600" />
                      <span>Pré-visualização do Player do Aluno:</span>
                    </div>
                    <div className="aspect-video w-full max-w-lg mx-auto rounded-xl overflow-hidden border border-slate-300 shadow-md bg-black">
                      <iframe
                        src={getYouTubeEmbedUrl(currentYtId)}
                        title="Pré-visualização do Vídeo"
                        className="w-full h-full"
                        allowFullScreen
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-white rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                    Insira o link de um vídeo do YouTube acima para ver a prévia em tempo real.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: PDF MATERIAL */}
          {activeTab === 'pdf' && (
            <div className="space-y-5 animate-in fade-in">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-sky-100 text-sky-600 border border-sky-200">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">Disponibilizar Material em PDF nesta Aula</h4>
                    <p className="text-xs text-slate-500">Se desativado, a aba de material PDF não aparecerá para os alunos.</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pdfEnabled}
                    onChange={e => setPdfEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                </label>
              </div>

              {pdfEnabled && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Título / Nome do Material PDF</label>
                    <input
                      type="text"
                      placeholder="Ex: Apostila Oficial - Módulo 01 (Partituras e Acordes).pdf"
                      value={pdfTitle}
                      onChange={e => setPdfTitle(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  {/* Upload File or Custom URL */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3">
                      <h5 className="font-bold text-xs text-sky-700 flex items-center gap-1.5">
                        <Upload className="w-4 h-4" /> Enviar Arquivo PDF (Upload)
                      </h5>
                      <p className="text-xs text-slate-500">
                        Carregue o arquivo PDF diretamente do seu computador (máx 15MB).
                      </p>
                      <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 hover:border-sky-500 rounded-xl cursor-pointer bg-white hover:bg-sky-50/40 transition-all">
                        <Paperclip className="w-6 h-6 text-sky-500 mb-1" />
                        <span className="text-xs font-bold text-slate-700">
                          {pdfFileName ? `PDF: ${pdfFileName}` : 'Clique para selecionar PDF'}
                        </span>
                        <span className="text-[10px] text-slate-500 mt-0.5">Formato PDF até 15MB</span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={handlePdfUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3">
                      <h5 className="font-bold text-xs text-sky-700 flex items-center gap-1.5">
                        <FileText className="w-4 h-4" /> Ou Link Externo para PDF / Drive
                      </h5>
                      <p className="text-xs text-slate-500">
                        Insira um link direto de PDF hospedado na nuvem (Google Drive, Dropbox, etc.).
                      </p>
                      <input
                        type="url"
                        placeholder="https://exemplo.com/apostila.pdf"
                        value={pdfUrl.startsWith('data:') ? '' : pdfUrl}
                        onChange={e => {
                          setPdfUrl(e.target.value);
                          setPdfFileName('');
                        }}
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      {pdfUrl && (
                        <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs font-semibold flex items-center justify-between">
                          <span>PDF Vinculado com sucesso</span>
                          <button
                            type="button"
                            onClick={() => {
                              setPdfUrl('');
                              setPdfFileName('');
                            }}
                            className="text-rose-600 hover:underline text-[11px] font-bold"
                          >
                            Remover
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Resumo dos Tópicos Abordados no PDF</label>
                    <textarea
                      rows={3}
                      placeholder="• Diagramas de Acordes Maiores&#10;• Exercícios de Independência dos Dedos&#10;• Partituras dos Hinos Tradicionais"
                      value={pdfSummary}
                      onChange={e => setPdfSummary(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CHORDS & CIFRAS */}
          {activeTab === 'chords' && (
            <div className="space-y-5 animate-in fade-in">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Music className="w-4 h-4 text-sky-600" />
                  <span>Acordes em Destaque nesta Aula</span>
                </h4>
                <p className="text-xs text-slate-500">
                  Os acordes cadastrados serão exibidos em destaque no painel do aluno para consulta rápida durante a aula.
                </p>

                {/* Current Chords Chips */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {chords.length > 0 ? (
                    chords.map(chord => (
                      <span
                        key={chord}
                        className="inline-flex items-center gap-1.5 bg-sky-50 border border-sky-200 text-sky-800 font-extrabold text-sm px-3.5 py-1.5 rounded-xl shadow-2xs"
                      >
                        {chord}
                        <button
                          type="button"
                          onClick={() => handleRemoveChord(chord)}
                          className="text-sky-600 hover:text-rose-600 transition-colors p-0.5"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">Nenhum acorde adicionado ainda.</span>
                  )}
                </div>

                {/* Add Custom Chord */}
                <div className="flex items-center gap-2 pt-3">
                  <input
                    type="text"
                    placeholder="Adicionar acorde (Ex: Dm7, G/B, C9...)"
                    value={newChordInput}
                    onChange={e => setNewChordInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddChord();
                      }
                    }}
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddChord}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm active:scale-95 whitespace-nowrap shrink-0"
                  >
                    Adicionar
                  </button>
                </div>
              </div>

              {/* Quick Chords Bank */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700">Banco de Acordes Rápidos (Clique para incluir):</label>
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_CHORDS.map(c => {
                    const isSelected = chords.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          if (isSelected) handleRemoveChord(c);
                          else setChords([...chords, c]);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all border ${
                          isSelected
                            ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                            : 'bg-white hover:bg-sky-50 text-slate-700 border-slate-200 hover:border-sky-300'
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: INTERACTIVE PIANO ACTIVITY */}
          {activeTab === 'activity' && (
            <div className="space-y-5 animate-in fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-sky-100 text-sky-600 border border-sky-200">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">Desafio Prático no Teclado Virtual (Múltiplas Perguntas)</h4>
                    <p className="text-xs text-slate-500">Configure o desafio prático que o aluno resolverá no teclado interativo.</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-sky-800">
                    <input
                      type="checkbox"
                      checked={activityRequiredToPass}
                      onChange={e => setActivityRequiredToPass(e.target.checked)}
                      className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                    />
                    <span>Obrigatório para concluir aula</span>
                  </label>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activityEnabled}
                      onChange={e => setActivityEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                  </label>
                </div>
              </div>

              {activityEnabled && (
                <div className="space-y-6">
                  {/* General Activity Title */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Título Geral do Desafio Prático</label>
                    <input
                      type="text"
                      placeholder="Ex: Desafio de Acordes e Campo Harmônico"
                      value={activityTitle}
                      onChange={e => setActivityTitle(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  {/* Questions List Header */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <h5 className="font-bold text-xs text-sky-700 uppercase tracking-wider flex items-center gap-2">
                      <Music className="w-4 h-4" />
                      <span>Perguntas da Atividade Prática ({activityQuestions.length})</span>
                    </h5>
                    <button
                      type="button"
                      onClick={handleAddActivityQuestion}
                      className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Adicionar Pergunta Prática</span>
                    </button>
                  </div>

                  {/* Render Questions */}
                  <div className="space-y-6">
                    {activityQuestions.map((q, qIndex) => (
                      <div key={q.id || qIndex} className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-4 relative">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                          <span className="text-xs font-black text-sky-700 uppercase tracking-wider">
                            Pergunta Prática #{qIndex + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteActivityQuestion(qIndex)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Remover pergunta"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-600">Tipo de Pergunta</label>
                            <select
                              value={q.type}
                              onChange={e => handleUpdateActivityQuestion(qIndex, { type: e.target.value as InteractiveActivityType })}
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                            >
                              <option value="chord">Acorde (Tocar notas juntas)</option>
                              <option value="single_note">Nota Única (Identificar nota)</option>
                              <option value="scale">Escala (Tocar notas em sequência)</option>
                              <option value="harmonic_field">Campo Harmônico (Grau por grau)</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-600">Validação de Oitava</label>
                            <select
                              value={q.octaveMode || 'any_octave'}
                              onChange={e => handleUpdateActivityQuestion(qIndex, { octaveMode: e.target.value as 'exact' | 'any_octave' })}
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                            >
                              <option value="any_octave">Qualquer Oitava (Recomendado)</option>
                              <option value="exact">Oitava Exata (Exigir C4/E4 exatos)</option>
                            </select>
                          </div>

                          <div className="flex items-center pt-5">
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                              <input
                                type="checkbox"
                                checked={Boolean(q.hideKeyLabels)}
                                onChange={e => handleUpdateActivityQuestion(qIndex, { hideKeyLabels: e.target.checked })}
                                className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                              />
                              <span>Ocultar nomes nas teclas</span>
                            </label>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-600">Enunciado / Pergunta</label>
                          <input
                            type="text"
                            placeholder="Ex: Toque a Tríade de Dó Maior (C)"
                            value={q.prompt}
                            onChange={e => handleUpdateActivityQuestion(qIndex, { prompt: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-600">Instruções para o Aluno</label>
                          <input
                            type="text"
                            placeholder="Ex: Pressione C, E e G juntas no teclado."
                            value={q.instructions || ''}
                            onChange={e => handleUpdateActivityQuestion(qIndex, { instructions: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                          />
                        </div>

                        {/* If Harmonic Field */}
                        {q.type === 'harmonic_field' ? (
                          <div className="space-y-3 bg-white p-4 rounded-xl border border-slate-200">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-sky-700">Graus do Campo Harmônico:</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const currentSteps = q.harmonicFieldSteps || [];
                                  const nextDegree = `Grau ${currentSteps.length + 1}`;
                                  const newStep = { degreeLabel: nextDegree, chordName: 'C', targetNotes: ['C4', 'E4', 'G4'] };
                                  handleUpdateActivityQuestion(qIndex, { harmonicFieldSteps: [...currentSteps, newStep] });
                                }}
                                className="px-3 py-1 bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 rounded-lg text-xs font-bold"
                              >
                                + Adicionar Grau
                              </button>
                            </div>

                            <div className="space-y-2">
                              {(q.harmonicFieldSteps || []).map((step, sIndex) => (
                                <div key={sIndex} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                  <input
                                    type="text"
                                    value={step.degreeLabel}
                                    onChange={e => {
                                      const steps = [...(q.harmonicFieldSteps || [])];
                                      steps[sIndex].degreeLabel = e.target.value;
                                      handleUpdateActivityQuestion(qIndex, { harmonicFieldSteps: steps });
                                    }}
                                    placeholder="Ex: I Grau"
                                    className="w-24 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-900"
                                  />
                                  <input
                                    type="text"
                                    value={step.chordName}
                                    onChange={e => {
                                      const steps = [...(q.harmonicFieldSteps || [])];
                                      steps[sIndex].chordName = e.target.value;
                                      handleUpdateActivityQuestion(qIndex, { harmonicFieldSteps: steps });
                                    }}
                                    placeholder="Ex: C"
                                    className="w-20 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-900 font-bold"
                                  />
                                  <input
                                    type="text"
                                    value={step.targetNotes.join(', ')}
                                    onChange={e => {
                                      const notes = e.target.value.split(',').map(n => n.trim()).filter(Boolean);
                                      const steps = [...(q.harmonicFieldSteps || [])];
                                      steps[sIndex].targetNotes = notes;
                                      handleUpdateActivityQuestion(qIndex, { harmonicFieldSteps: steps });
                                    }}
                                    placeholder="C4, E4, G4"
                                    className="flex-1 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-mono text-sky-700"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const steps = (q.harmonicFieldSteps || []).filter((_, i) => i !== sIndex);
                                      handleUpdateActivityQuestion(qIndex, { harmonicFieldSteps: steps });
                                    }}
                                    className="p-1 text-slate-400 hover:text-rose-600"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          /* Standard Target Notes Selector */
                          <div className="bg-white border border-slate-200 p-4 rounded-xl space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-slate-700">Notas Alvo Corretas:</span>
                              <span className="font-mono font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                                {(q.targetNotes || []).join(' - ') || 'Nenhuma nota selecionada'}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1 pt-1">
                              {PIANO_NOTES.map(note => {
                                const isSelected = (q.targetNotes || []).includes(note);
                                const isSharp = note.includes('#');
                                return (
                                  <button
                                    key={note}
                                    type="button"
                                    onClick={() => {
                                      const current = q.targetNotes || [];
                                      const nextNotes = isSelected
                                        ? current.filter(n => n !== note)
                                        : [...current, note];
                                      handleUpdateActivityQuestion(qIndex, { targetNotes: nextNotes });
                                    }}
                                    className={`px-2 py-1 rounded text-xs font-extrabold transition-all cursor-pointer border ${
                                      isSelected
                                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs scale-105'
                                        : isSharp
                                        ? 'bg-slate-800 text-white hover:bg-slate-700 border-slate-800'
                                        : 'bg-slate-50 text-slate-800 hover:bg-sky-50 border-slate-200'
                                    }`}
                                  >
                                    {note}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-600">Explicação Teórica / Feedback</label>
                          <textarea
                            rows={2}
                            placeholder="Ex: Excelente! A tríade maior é formada por fundamental, terça maior e quinta justa."
                            value={q.explanation || ''}
                            onChange={e => handleUpdateActivityQuestion(qIndex, { explanation: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: QUIZ ASSESSMENT */}
          {activeTab === 'quiz' && (
            <div className="space-y-5 animate-in fade-in">
              {completionMode !== 'video_and_quiz' && (
                <div className="p-4 bg-sky-50 border border-sky-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <EyeOff className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-sky-950">
                        Quiz oculto para os alunos no modo &ldquo;{completionMode === 'video_only' ? 'Só Vídeo' : 'Livre'}&rdquo;
                      </p>
                      <p className="text-[11px] text-sky-800 mt-0.5">
                        A aba de quiz não será exibida ao aluno nesta aula. Suas perguntas continuam salvas como rascunho.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCompletionMode('video_and_quiz')}
                    className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Reativar Quiz (Vídeo + Quiz)
                  </button>
                </div>
              )}

              {/* Individual Passing Percentage Config */}
              <div className="p-4 bg-sky-50 border border-sky-200 rounded-2xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">Porcentagem Mínima para Aprovação nesta Aula</h4>
                    <p className="text-xs text-slate-600">
                      Define quanto o aluno precisa acertar neste quiz para liberar a próxima aula.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={passingScorePercentage}
                      onChange={e => {
                        const raw = Number(e.target.value);
                        if (Number.isNaN(raw)) {
                          setPassingScorePercentage(0);
                        } else {
                          setPassingScorePercentage(Math.max(0, Math.min(100, Math.round(raw))));
                        }
                      }}
                      className="w-20 bg-white border border-sky-300 rounded-xl px-3 py-2 text-sm font-black text-sky-800 text-center focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <span className="text-sm font-extrabold text-sky-800">%</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sky-200/70">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[50, 60, 70, 80, 100].map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setPassingScorePercentage(preset)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border transition-all cursor-pointer ${
                          passingScorePercentage === preset
                            ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                            : 'bg-white text-sky-700 border-sky-200 hover:bg-sky-100'
                        }`}
                      >
                        {preset}%
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] font-bold text-sky-800">
                    {quizQuestions.length > 0
                      ? `Com ${quizQuestions.length} ${quizQuestions.length === 1 ? 'questão' : 'questões'}, exige no mínimo ${Math.ceil((quizQuestions.length * passingScorePercentage) / 100)} acerto(s).`
                      : 'Adicione questões abaixo para calcular os acertos mínimos.'}
                  </span>
                </div>
              </div>

              {/* Local AI Smart Separator */}
              <LocalQuizSmartImporter
                onImportQuestions={handleImportQuizQuestions}
                existingCount={quizQuestions.length}
              />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-sky-600" />
                    <span>Perguntas de Fixação do Quiz ({quizQuestions.length})</span>
                  </h4>
                  <p className="text-xs text-slate-500">O aluno responderá a estas questões após assistir a aula.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddQuizQuestion}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Pergunta</span>
                </button>
              </div>

              <div className="space-y-4">
                {quizQuestions.map((q, qIndex) => {
                  const canAutoSplit = looksLikeUnseparatedQuestionBlob(q.question);
                  return (
                  <div key={q.id || qIndex} className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-4 relative">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <span className="text-xs font-black text-sky-700 uppercase tracking-wider">
                        Questão {qIndex + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuizQuestion(qIndex)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors"
                        title="Excluir Pergunta"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Enunciado da Pergunta *</label>
                      <textarea
                        rows={2}
                        required
                        value={q.question}
                        onChange={e => handleUpdateQuizQuestion(qIndex, { question: e.target.value })}
                        placeholder="Digite a pergunta ou cole questão completa com alternativas e gabarito para separar automaticamente..."
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
                      />
                      {canAutoSplit && (
                        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-sky-50 border border-sky-200 rounded-xl">
                          <span className="text-[11px] font-semibold text-sky-900">
                            A IA local detectou alternativas ou gabarito colados neste campo.
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSplitSingleQuizQuestion(qIndex)}
                            className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-extrabold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Separar Alternativas e Gabarito Agora
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Options */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600">
                        Alternativas (Selecione a correta):
                      </label>
                      <div className="space-y-2">
                        {q.options.map((opt, optIndex) => {
                          const isCorrect = q.correctOptionIndex === optIndex;
                          return (
                            <div key={optIndex} className="flex items-center gap-2.5">
                              <input
                                type="radio"
                                name={`correct_${q.id || qIndex}`}
                                checked={isCorrect}
                                onChange={() => handleUpdateQuizQuestion(qIndex, { correctOptionIndex: optIndex })}
                                className="w-4 h-4 text-sky-600 accent-sky-600 focus:ring-sky-500 cursor-pointer"
                              />
                              <input
                                type="text"
                                required
                                value={opt}
                                onChange={e => handleUpdateQuizOption(qIndex, optIndex, e.target.value)}
                                className={`flex-1 bg-white border rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none transition-colors ${
                                  isCorrect
                                    ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500'
                                    : 'border-slate-200 focus:border-sky-500'
                                }`}
                                placeholder={`Alternativa ${optIndex + 1}`}
                              />
                              {isCorrect && (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 whitespace-nowrap">
                                  Correta
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-2">
                      <label className="text-xs font-bold text-slate-600">Explicação da Resposta Correta</label>
                      <input
                        type="text"
                        value={q.explanation}
                        onChange={e => handleUpdateQuizQuestion(qIndex, { explanation: e.target.value })}
                        placeholder="Explique por que esta é a alternativa correta para o aprendizado do aluno."
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 font-bold text-xs transition-colors whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>{editingLesson ? 'Salvar Alterações na Aula' : 'Criar e Salvar Aula'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
