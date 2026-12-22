import React, { useState, useRef } from 'react';
import { InteractiveActivity, InteractiveActivityQuestion } from '../types';
import { Sparkles, CheckCircle2, RotateCcw, Volume2, Music, HelpCircle, Award, AlertCircle, ArrowRight, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';
import { ExpandableText } from './ExpandableText';

interface InteractiveActivityViewProps {
  activity: InteractiveActivity;
  lessonTitle: string;
  isCompleted?: boolean;
  onActivityCompleted: () => void;
}

interface NoteKey {
  note: string; // e.g. "C4"
  label: string; // "C"
  namePt: string; // "Dó"
  freq: number;
  isBlack: boolean;
}

const PIANO_NOTES: NoteKey[] = [
  { note: 'C3', label: 'C', namePt: 'Dó', freq: 130.81, isBlack: false },
  { note: 'C#3', label: 'C#', namePt: 'Dó#', freq: 138.59, isBlack: true },
  { note: 'D3', label: 'D', namePt: 'Ré', freq: 146.83, isBlack: false },
  { note: 'D#3', label: 'D#', namePt: 'Ré#', freq: 155.56, isBlack: true },
  { note: 'E3', label: 'E', namePt: 'Mi', freq: 164.81, isBlack: false },
  { note: 'F3', label: 'F', namePt: 'Fá', freq: 174.61, isBlack: false },
  { note: 'F#3', label: 'F#', namePt: 'Fá#', freq: 185.00, isBlack: true },
  { note: 'G3', label: 'G', namePt: 'Sol', freq: 196.00, isBlack: false },
  { note: 'G#3', label: 'G#', namePt: 'Sol#', freq: 207.65, isBlack: true },
  { note: 'A3', label: 'A', namePt: 'Lá', freq: 220.00, isBlack: false },
  { note: 'A#3', label: 'A#', namePt: 'Lá#', freq: 233.08, isBlack: true },
  { note: 'B3', label: 'B', namePt: 'Si', freq: 246.94, isBlack: false },
  { note: 'C4', label: 'C', namePt: 'Dó', freq: 261.63, isBlack: false },
  { note: 'C#4', label: 'C#', namePt: 'Dó#', freq: 277.18, isBlack: true },
  { note: 'D4', label: 'D', namePt: 'Ré', freq: 293.66, isBlack: false },
  { note: 'D#4', label: 'D#', namePt: 'Ré#', freq: 311.13, isBlack: true },
  { note: 'E4', label: 'E', namePt: 'Mi', freq: 329.63, isBlack: false },
  { note: 'F4', label: 'F', namePt: 'Fá', freq: 349.23, isBlack: false },
  { note: 'F#4', label: 'F#', namePt: 'Fá#', freq: 369.99, isBlack: true },
  { note: 'G4', label: 'G', namePt: 'Sol', freq: 392.00, isBlack: false },
  { note: 'G#4', label: 'G#', namePt: 'Sol#', freq: 415.30, isBlack: true },
  { note: 'A4', label: 'A', namePt: 'Lá', freq: 440.00, isBlack: false },
  { note: 'A#4', label: 'A#', namePt: 'Lá#', freq: 466.16, isBlack: true },
  { note: 'B4', label: 'B', namePt: 'Si', freq: 493.88, isBlack: false },
  { note: 'C5', label: 'C', namePt: 'Dó', freq: 523.25, isBlack: false },
  { note: 'C#5', label: 'C#', namePt: 'Dó#', freq: 554.37, isBlack: true },
  { note: 'D5', label: 'D', namePt: 'Ré', freq: 587.33, isBlack: false },
  { note: 'D#5', label: 'D#', namePt: 'Ré#', freq: 622.25, isBlack: true },
  { note: 'E5', label: 'E', namePt: 'Mi', freq: 659.25, isBlack: false },
  { note: 'F5', label: 'F', namePt: 'Fá', freq: 698.46, isBlack: false },
  { note: 'F#5', label: 'F#', namePt: 'Fá#', freq: 739.99, isBlack: true },
  { note: 'G5', label: 'G', namePt: 'Sol', freq: 783.99, isBlack: false },
];

export const InteractiveActivityView: React.FC<InteractiveActivityViewProps> = ({
  activity,
  lessonTitle,
  isCompleted = false,
  onActivityCompleted
}) => {
  // Normalize questions from multi-question array or legacy single activity fields
  const questions: InteractiveActivityQuestion[] = activity.questions && activity.questions.length > 0
    ? activity.questions
    : [{
        id: 'legacy_q_1',
        type: activity.type || 'chord',
        prompt: activity.title || 'Atividade Prática no Teclado',
        instructions: activity.instructions || 'Execute as notas indicadas no teclado virtual.',
        targetNotes: activity.targetNotes || ['C4', 'E4', 'G4'],
        octaveMode: 'any_octave',
        hideKeyLabels: false,
        explanation: activity.explanation
      }];

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const currentQ = questions[currentQuestionIndex] || questions[0];

  const [selectedNotes, setSelectedNotes] = useState<string[]>([]);
  const [scaleStepIndex, setScaleStepIndex] = useState<number>(0);
  const [harmonicStepIndex, setHarmonicStepIndex] = useState<number>(0);
  
  const [passedQuestions, setPassedQuestions] = useState<string[]>(isCompleted ? questions.map(q => q.id) : []);
  const [status, setStatus] = useState<'pending' | 'success' | 'error'>(isCompleted ? 'success' : 'pending');
  const [feedbackMessage, setFeedbackMessage] = useState<string>('');
  const [freePlayMode, setFreePlayMode] = useState<boolean>(false);

  const [audioCtx, setAudioCtx] = useState<AudioContext | null>(null);

  const getAudioContext = () => {
    if (!audioCtx) {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      setAudioCtx(ctx);
      return ctx;
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  };

  const playNoteTone = (freq: number) => {
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch (err) {
      console.warn("Audio playback error:", err);
    }
  };

  const playSuccessArpeggio = (notes: string[]) => {
    notes.forEach((nStr, i) => {
      const matchKey = PIANO_NOTES.find(pn => pn.note.toLowerCase() === nStr.toLowerCase() || pn.label.toLowerCase() === nStr.toLowerCase());
      if (matchKey) {
        setTimeout(() => {
          playNoteTone(matchKey.freq);
        }, i * 140);
      }
    });
  };

  // Helper to extract pitch class (e.g. "C4" -> "C", "F#3" -> "F#")
  const getPitchClass = (noteStr: string): string => {
    return noteStr.replace(/[0-9]/g, '').toUpperCase();
  };

  // Check if student selection matches target notes based on octaveMode
  const validateNotesMatch = (studentNotes: string[], targetList: string[], mode: 'exact' | 'any_octave' = 'any_octave'): boolean => {
    if (mode === 'exact') {
      const normStudent = studentNotes.map(n => n.toUpperCase()).sort();
      const normTarget = targetList.map(n => n.toUpperCase()).sort();
      if (normStudent.length !== normTarget.length) return false;
      return normStudent.every((val, idx) => val === normTarget[idx]);
    } else {
      // Any octave: compare pitch classes
      const studentClasses = studentNotes.map(n => getPitchClass(n)).sort();
      const targetClasses = targetList.map(n => getPitchClass(n)).sort();
      if (studentClasses.length !== targetClasses.length) return false;
      return studentClasses.every((val, idx) => val === targetClasses[idx]);
    }
  };

  const handleKeyClick = (key: NoteKey) => {
    playNoteTone(key.freq);

    if (freePlayMode) {
      setFeedbackMessage(`Você tocou a nota ${key.namePt} (${key.label})`);
      return;
    }

    const mode = currentQ.octaveMode || 'any_octave';

    if (currentQ.type === 'single_note') {
      const target = currentQ.targetNotes[0] || 'C4';
      const isMatch = mode === 'exact'
        ? key.note.toUpperCase() === target.toUpperCase()
        : getPitchClass(key.note) === getPitchClass(target);

      if (isMatch) {
        setStatus('success');
        setFeedbackMessage(`🎉 Excelente! Você encontrou a nota ${key.namePt} (${key.label}) corretamente!`);
        handleQuestionPassed(currentQ.id);
      } else {
        setStatus('error');
        setFeedbackMessage(`Ops! Você tocou ${key.namePt} (${key.label}). A nota pedida é diferente, tente novamente!`);
      }
    } else if (currentQ.type === 'chord') {
      // Toggle note selection for chord
      let newSelected: string[];
      if (selectedNotes.includes(key.note)) {
        newSelected = selectedNotes.filter(n => n !== key.note);
      } else {
        newSelected = [...selectedNotes, key.note];
      }
      setSelectedNotes(newSelected);
    } else if (currentQ.type === 'scale') {
      const targets = currentQ.targetNotes;
      const currentTarget = targets[scaleStepIndex];
      const isStepMatch = mode === 'exact'
        ? key.note.toUpperCase() === currentTarget?.toUpperCase()
        : getPitchClass(key.note) === getPitchClass(currentTarget || '');

      if (isStepMatch) {
        const nextIndex = scaleStepIndex + 1;
        if (nextIndex >= targets.length) {
          setScaleStepIndex(nextIndex);
          setStatus('success');
          setFeedbackMessage(`🎼 Perfeito! Você executou toda a escala com precisão!`);
          playSuccessArpeggio(targets);
          handleQuestionPassed(currentQ.id);
        } else {
          setScaleStepIndex(nextIndex);
          setStatus('pending');
          const nextTargetKey = PIANO_NOTES.find(pn => getPitchClass(pn.note) === getPitchClass(targets[nextIndex]));
          setFeedbackMessage(`✓ Nota ${key.namePt} correta! Próximo passo: toque ${nextTargetKey ? nextTargetKey.namePt : targets[nextIndex]}`);
        }
      } else {
        setStatus('error');
        const expectedKey = PIANO_NOTES.find(pn => getPitchClass(pn.note) === getPitchClass(currentTarget || ''));
        setFeedbackMessage(`A nota ${key.namePt} não é o próximo passo da escala. O correto agora é tocar: ${expectedKey ? expectedKey.namePt : currentTarget}.`);
      }
    } else if (currentQ.type === 'harmonic_field') {
      // Harmonic field: select notes for current degree
      let newSelected: string[];
      if (selectedNotes.includes(key.note)) {
        newSelected = selectedNotes.filter(n => n !== key.note);
      } else {
        newSelected = [...selectedNotes, key.note];
      }
      setSelectedNotes(newSelected);
    }
  };

  const handleConfirmAnswer = () => {
    const mode = currentQ.octaveMode || 'any_octave';

    if (currentQ.type === 'chord') {
      const targets = currentQ.targetNotes;
      const isMatch = validateNotesMatch(selectedNotes, targets, mode);

      if (isMatch) {
        setStatus('success');
        setFeedbackMessage(`🎹 Incrível! Você montou o acorde perfeito corretamente!`);
        playSuccessArpeggio(targets);
        handleQuestionPassed(currentQ.id);
      } else {
        setStatus('error');
        setFeedbackMessage(`As notas selecionadas não correspondem ao acorde pedido. Verifique as notas e tente novamente.`);
      }
    } else if (currentQ.type === 'harmonic_field') {
      const steps = currentQ.harmonicFieldSteps || [];
      const currentStep = steps[harmonicStepIndex];
      if (!currentStep) return;

      const isMatch = validateNotesMatch(selectedNotes, currentStep.targetNotes, mode);

      if (isMatch) {
        playSuccessArpeggio(currentStep.targetNotes);
        const nextStepIndex = harmonicStepIndex + 1;
        if (nextStepIndex >= steps.length) {
          setStatus('success');
          setFeedbackMessage(`🌟 Parabéns! Você completou todos os graus do campo harmônico com perfeição!`);
          handleQuestionPassed(currentQ.id);
        } else {
          setHarmonicStepIndex(nextStepIndex);
          setSelectedNotes([]);
          setStatus('pending');
          setFeedbackMessage(`✓ Acorde ${currentStep.chordName} (${currentStep.degreeLabel}) correto! Próximo grau: ${steps[nextStepIndex].degreeLabel} (${steps[nextStepIndex].chordName})`);
        }
      } else {
        setStatus('error');
        setFeedbackMessage(`O acorde para o grau ${currentStep.degreeLabel} (${currentStep.chordName}) está incorreto. Ajuste as notas e confirme.`);
      }
    }
  };

  const handleQuestionPassed = (qId: string) => {
    const nextPassed = passedQuestions.includes(qId) ? passedQuestions : [...passedQuestions, qId];
    setPassedQuestions(nextPassed);

    if (nextPassed.length >= questions.length) {
      confetti({ particleCount: 180, spread: 90, origin: { y: 0.6 } });
      onActivityCompleted();
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedNotes([]);
      setScaleStepIndex(0);
      setHarmonicStepIndex(0);
      setStatus(passedQuestions.includes(questions[currentQuestionIndex + 1]?.id) ? 'success' : 'pending');
      setFeedbackMessage('');
    }
  };

  const handleResetQuestion = () => {
    setSelectedNotes([]);
    setScaleStepIndex(0);
    setHarmonicStepIndex(0);
    setStatus('pending');
    setFeedbackMessage('');
  };

  const isCurrentPassed = passedQuestions.includes(currentQ.id) || status === 'success';
  const allCompleted = passedQuestions.length >= questions.length || isCompleted;

  return (
    <div className="bg-white border border-sky-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 text-slate-900 shadow-xs space-y-4 sm:space-y-5 animate-in fade-in">
      {/* Activity Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-sky-100 pb-3.5 sm:pb-4">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="p-2.5 bg-sky-50 text-sky-600 rounded-xl border border-sky-200 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap text-[11px] sm:text-xs text-slate-500 font-medium">
              <span className="text-sky-700 font-bold uppercase tracking-wider">
                {currentQ.type === 'single_note' ? 'Nota Única' : currentQ.type === 'chord' ? 'Acorde' : currentQ.type === 'scale' ? 'Escala' : 'Campo Harmônico'}
              </span>
              <span>·</span>
              <span className="tabular-nums">{currentQuestionIndex + 1}/{questions.length}</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline truncate">{lessonTitle}</span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5 truncate">
              {activity.title || 'Desafio Prático no Teclado'}
            </h3>
          </div>
        </div>

        {/* Completion Badge or Mode Toggle */}
        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
          {allCompleted ? (
            <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Concluído</span>
            </div>
          ) : (
            <button
              onClick={() => setFreePlayMode(!freePlayMode)}
              className={`min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                freePlayMode
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200'
              }`}
            >
              <Music className="w-3.5 h-3.5 shrink-0" />
              <span>{freePlayMode ? 'Avaliação' : 'Treino Livre'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Question Prompt & Orientations Box */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 sm:p-5 space-y-2 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-start gap-2.5 sm:gap-3">
          <div className="self-start px-2.5 py-1.5 bg-sky-600 text-white rounded-xl font-extrabold shrink-0 text-xs whitespace-nowrap tabular-nums">
            Exercício {currentQuestionIndex + 1}
          </div>
          <div className="space-y-1 min-w-0 flex-1">
            <h4 className="font-extrabold text-sky-900 text-sm sm:text-base leading-snug break-words">
              {currentQ.prompt}
            </h4>
            <ExpandableText
              text={currentQ.instructions || 'Toque as notas correspondentes no teclado virtual abaixo.'}
              collapsedLines={2}
              className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium"
            />
          </div>
        </div>

        {currentQ.explanation && isCurrentPassed && (
          <div className="pt-3 border-t border-sky-200 mt-3 text-xs text-sky-900 flex items-start gap-2 min-w-0">
            <HelpCircle className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="font-bold text-sky-950">Explicação Teórica:</p>
              <ExpandableText
                text={currentQ.explanation}
                collapsedLines={2}
                className="text-xs text-sky-900 leading-relaxed"
              />
            </div>
          </div>
        )}
      </div>

      {/* Goal Tracker / Step Progress */}
      {!freePlayMode && (
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
            <span>Progresso da Questão:</span>
            {currentQ.type === 'scale' && (
              <span>Passo {Math.min(scaleStepIndex + 1, currentQ.targetNotes.length)} de {currentQ.targetNotes.length}</span>
            )}
            {currentQ.type === 'harmonic_field' && currentQ.harmonicFieldSteps && (
              <span>Grau {Math.min(harmonicStepIndex + 1, currentQ.harmonicFieldSteps.length)} de {currentQ.harmonicFieldSteps.length}</span>
            )}
          </div>

          {/* Scale Step Progress Bar */}
          {currentQ.type === 'scale' && (
            <HorizontalScrollContainer
              ariaLabel="Passos da escala musical"
              scrollClassName="flex items-center gap-1.5 pb-1"
              variant="compact"
            >
              {currentQ.targetNotes.map((nNote, idx) => {
                const matchNoteKey = PIANO_NOTES.find(pn => pn.note.toUpperCase() === nNote.toUpperCase() || pn.label.toUpperCase() === nNote.toUpperCase());
                const isPassedStep = idx < scaleStepIndex;
                const isCurrentStep = idx === scaleStepIndex;

                return (
                  <div
                    key={idx}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 shrink-0 transition-all ${
                      isPassedStep
                        ? 'bg-emerald-500 text-white shadow-xs'
                        : isCurrentStep
                        ? 'bg-sky-600 text-white ring-2 ring-sky-300 animate-pulse'
                        : 'bg-white text-slate-500 border border-slate-200'
                    }`}
                  >
                    <span>{idx + 1}.</span>
                    <span>{matchNoteKey ? `${matchNoteKey.namePt} (${matchNoteKey.label})` : nNote}</span>
                    {isPassedStep && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                  </div>
                );
              })}
            </HorizontalScrollContainer>
          )}

          {/* Harmonic Field Steps Tracker */}
          {currentQ.type === 'harmonic_field' && currentQ.harmonicFieldSteps && (
            <HorizontalScrollContainer
              ariaLabel="Graus do campo harmônico"
              scrollClassName="flex items-center gap-2 pb-1"
              variant="compact"
            >
              {currentQ.harmonicFieldSteps.map((step, idx) => {
                const isPassedStep = idx < harmonicStepIndex;
                const isCurrentStep = idx === harmonicStepIndex;

                return (
                  <div
                    key={idx}
                    className={`px-3 py-2 rounded-xl text-xs font-extrabold flex flex-col items-center gap-0.5 shrink-0 transition-all border ${
                      isPassedStep
                        ? 'bg-emerald-500 text-white border-emerald-500'
                        : isCurrentStep
                        ? 'bg-sky-600 text-white border-sky-600 ring-2 ring-sky-300 animate-pulse'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    <span className="text-[10px] uppercase">{step.degreeLabel}</span>
                    <span className="text-sm font-black">{step.chordName}</span>
                    {isPassedStep && <CheckCircle2 className="w-3.5 h-3.5 text-white mt-0.5" />}
                  </div>
                );
              })}
            </HorizontalScrollContainer>
          )}

          {/* Chord Targets List */}
          {currentQ.type === 'chord' && (
            <div className="flex items-center gap-2 flex-wrap pt-1">
              <span className="text-xs text-slate-700 font-bold">Notas Requeridas no Acorde:</span>
              {currentQ.targetNotes.map((tn, idx) => {
                const matchKey = PIANO_NOTES.find(pn => pn.note.toUpperCase() === tn.toUpperCase() || pn.label.toUpperCase() === tn.toUpperCase());
                const isSelected = selectedNotes.some(sn => sn.toUpperCase() === tn.toUpperCase() || getPitchClass(sn) === getPitchClass(tn));

                return (
                  <span
                    key={idx}
                    className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                      isSelected
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <span>{matchKey ? `${matchKey.namePt} (${matchKey.label})` : tn}</span>
                    {isSelected ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <span className="text-slate-400">◯</span>}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Interactive Piano Keyboard */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-600 font-semibold">
          <span className="flex items-center gap-1.5 min-w-0">
            <Volume2 className="w-4 h-4 text-sky-600 shrink-0" />
            <span className="truncate">
              <span className="sm:hidden">Toque nas teclas</span>
              <span className="hidden sm:inline">Teclado Interativo (toque para ouvir e responder)</span>
            </span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {currentQ.hideKeyLabels && (
              <span className="hidden sm:inline text-[10px] bg-sky-50 text-sky-800 px-2 py-0.5 rounded border border-sky-200 font-bold whitespace-nowrap">
                Nomes ocultos
              </span>
            )}
            <button
              onClick={handleResetQuestion}
              className="min-h-[36px] text-sky-600 hover:text-sky-700 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Limpar</span>
            </button>
          </div>
        </div>

        {/* Scrollable Drag Keyboard */}
        <HorizontalScrollContainer
          ariaLabel="Teclado da atividade prática"
          scrollClassName="relative pb-2 select-none"
        >
          <div className="flex min-w-[720px] h-36 bg-slate-100 p-2 rounded-2xl border border-slate-200 relative justify-center shadow-inner">
            {PIANO_NOTES.filter(n => !n.isBlack).map((whiteKey) => {
              const isSelectedChordNote = selectedNotes.includes(whiteKey.note);
              const isTargetForScale = currentQ.type === 'scale' && getPitchClass(currentQ.targetNotes[scaleStepIndex] || '') === getPitchClass(whiteKey.note);

              return (
                <div key={whiteKey.note} className="relative flex-1 max-w-[46px] mx-[1px]">
                  {/* White Key */}
                  <button
                    onClick={() => handleKeyClick(whiteKey)}
                    className={`w-full h-full rounded-b-xl transition-all duration-100 flex flex-col justify-end pb-2.5 items-center shadow-sm active:translate-y-1 cursor-pointer ${
                      isSelectedChordNote
                        ? 'bg-sky-600 text-white font-black ring-2 ring-sky-300'
                        : isTargetForScale
                        ? 'bg-sky-100 text-sky-950 border-2 border-sky-500 animate-pulse'
                        : 'bg-white hover:bg-sky-50 text-slate-900 border border-slate-300'
                    }`}
                  >
                    {!currentQ.hideKeyLabels && (
                      <>
                        <span className="text-[10px] font-extrabold">{whiteKey.namePt}</span>
                        <span className={`text-[9px] font-black leading-none ${isSelectedChordNote ? 'text-sky-100' : 'text-slate-500'}`}>{whiteKey.label}</span>
                      </>
                    )}
                  </button>

                  {/* Adjacent Black Key if present */}
                  {(() => {
                    const blackNote = PIANO_NOTES.find(
                      bn => bn.isBlack && bn.note.startsWith(whiteKey.note.slice(0, 1)) && !bn.note.includes('E') && !bn.note.includes('B')
                    );

                    if (!blackNote) return null;

                    const isSelectedBlack = selectedNotes.includes(blackNote.note);

                    return (
                      <button
                        key={blackNote.note}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleKeyClick(blackNote);
                        }}
                        style={{ left: '62%', width: '72%', height: '60%' }}
                        className={`absolute top-0 z-20 rounded-b-lg transition-all duration-100 flex flex-col justify-end pb-2 items-center shadow-lg active:translate-y-0.5 cursor-pointer ${
                          isSelectedBlack
                            ? 'bg-sky-600 text-white font-bold ring-2 ring-sky-300 border border-sky-500'
                            : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                        }`}
                      >
                        {!currentQ.hideKeyLabels && (
                          <span className="text-[8px] font-bold text-sky-200 leading-none mb-0.5">{blackNote.namePt}</span>
                        )}
                      </button>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        </HorizontalScrollContainer>
      </div>

      {/* Confirmation Action Button for Chord & Harmonic Field */}
      {(currentQ.type === 'chord' || currentQ.type === 'harmonic_field') && !isCurrentPassed && !freePlayMode && (
        <div className="flex justify-end pt-1">
          <button
            onClick={handleConfirmAnswer}
            className="w-full sm:w-auto min-h-[44px] px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>
              {currentQ.type === 'harmonic_field' ? 'Confirmar Grau' : 'Confirmar Acorde'}
            </span>
          </button>
        </div>
      )}

      {/* Feedback & Result Card / Next Question */}
      {feedbackMessage && (
        <div className={`p-3.5 sm:p-4 rounded-2xl text-xs sm:text-sm font-bold flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in zoom-in-95 duration-200 ${
          isCurrentPassed
            ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
            : status === 'error'
            ? 'bg-rose-50 text-rose-900 border border-rose-200'
            : 'bg-sky-50 text-sky-900 border border-sky-200'
        }`}>
          <div className="flex items-center gap-2.5 min-w-0">
            {isCurrentPassed ? (
              <Award className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : status === 'error' ? (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            ) : (
              <Volume2 className="w-5 h-5 text-sky-600 shrink-0" />
            )}
            <span className="break-words">{feedbackMessage}</span>
          </div>

          {/* Next Question or Complete Activity Button */}
          {isCurrentPassed && (
            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
              {currentQuestionIndex < questions.length - 1 ? (
                <button
                  onClick={handleNextQuestion}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition-transform active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Próxima</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              ) : (
                <button
                  onClick={onActivityCompleted}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-transform active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Concluir Atividade</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
