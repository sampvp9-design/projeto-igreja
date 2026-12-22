import React, { useState, useEffect, useRef, useMemo } from 'react';
import { QuizQuestion } from '../types';
import { HelpCircle, CheckCircle2, XCircle, Award, RotateCcw, Sparkles, AlertCircle, Clock, Trophy, Star, Shuffle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { ExpandableText } from './ExpandableText';

interface QuizViewProps {
  lessonTitle: string;
  questions: QuizQuestion[];
  passingScorePercentage?: number; // default 70
  onQuizCompleted: (scorePercentage: number) => void;
  previousScore?: number;
  isAlreadyPassed?: boolean;
  attemptsCount?: number;
}

interface ShuffledOption {
  text: string;
  originalIndex: number;
  isCorrect: boolean;
}

interface ShuffledQuestion {
  key: string;
  question: string;
  explanation: string;
  options: ShuffledOption[];
}

function arraysHaveSameOrder<T>(a: T[], b: T[], getKey: (item: T) => string | number): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (getKey(a[i]) !== getKey(b[i])) return false;
  }
  return true;
}

function fisherYatesShuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleAvoidingPrevious<T>(
  items: T[],
  previousOrder: T[] | undefined,
  getKey: (item: T) => string | number
): T[] {
  if (items.length <= 1) return [...items];

  let candidate = fisherYatesShuffle(items);
  if (!previousOrder || previousOrder.length !== items.length) {
    return candidate;
  }

  let attempts = 0;
  while (arraysHaveSameOrder(candidate, previousOrder, getKey) && attempts < 10) {
    candidate = fisherYatesShuffle(items);
    attempts++;
  }

  // Guaranteed change for length >= 2 if random attempts matched previous order
  if (arraysHaveSameOrder(candidate, previousOrder, getKey)) {
    [candidate[0], candidate[1]] = [candidate[1], candidate[0]];
  }

  return candidate;
}

function buildShuffledQuiz(
  questions: QuizQuestion[],
  previousQuiz?: ShuffledQuestion[]
): ShuffledQuestion[] {
  const prevMap = new Map<string, ShuffledQuestion>();
  (previousQuiz || []).forEach(pq => prevMap.set(pq.key, pq));

  const baseQuestions: ShuffledQuestion[] = questions
    .filter((q): q is QuizQuestion => Boolean(q))
    .map((q, origIdx) => {
      const qKey = q.id || `q_${origIdx}`;
      const rawOptions: ShuffledOption[] = (q.options || []).map((optText, optIdx) => ({
        text: optText,
        originalIndex: optIdx,
        isCorrect: optIdx === q.correctOptionIndex
      }));
      const prevQ = prevMap.get(qKey);
      const shuffledOptions = shuffleAvoidingPrevious(
        rawOptions,
        prevQ?.options,
        (opt) => opt.originalIndex
      );

      return {
        key: qKey,
        question: q.question,
        explanation: q.explanation || '',
        options: shuffledOptions
      };
    });

  return shuffleAvoidingPrevious(baseQuestions, previousQuiz, (item) => item.key);
}

export const QuizView: React.FC<QuizViewProps> = ({
  questions = [],
  passingScorePercentage = 70,
  onQuizCompleted,
  previousScore,
  isAlreadyPassed
}) => {
  const safeQuestions = useMemo(() => (questions || []).filter(Boolean), [questions]);
  const questionsSignature = useMemo(
    () =>
      safeQuestions
        .map((q, i) => `${q.id || i}:${q.question}:${(q.options || []).join('|')}:${q.correctOptionIndex}`)
        .join('||'),
    [safeQuestions]
  );

  const [shuffledQuestions, setShuffledQuestions] = useState<ShuffledQuestion[]>(() =>
    buildShuffledQuiz(safeQuestions)
  );
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [calculatedScore, setCalculatedScore] = useState<number | null>(previousScore ?? null);
  const lastSignatureRef = useRef<string>(questionsSignature);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Re-shuffle cleanly if the underlying lesson questions are edited dynamically
  useEffect(() => {
    if (lastSignatureRef.current !== questionsSignature) {
      lastSignatureRef.current = questionsSignature;
      setShuffledQuestions(prev => buildShuffledQuiz(safeQuestions, prev));
      setAnswers({});
      setSubmitted(false);
      setCalculatedScore(previousScore ?? null);
    }
  }, [questionsSignature, safeQuestions, previousScore]);

  const handleSelectOption = (questionKey: string, originalOptionIndex: number) => {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [questionKey]: originalOptionIndex }));
  };

  const handleCalculateScore = () => {
    if (shuffledQuestions.length === 0) return;
    if (Object.keys(answers).length < shuffledQuestions.length) return;

    let correctCount = 0;
    shuffledQuestions.forEach(q => {
      const selectedOriginalIdx = answers[q.key];
      const chosenOption = q.options.find(opt => opt.originalIndex === selectedOriginalIdx);
      if (chosenOption?.isCorrect) {
        correctCount += 1;
      }
    });

    const finalPct = Math.round((correctCount / shuffledQuestions.length) * 100);
    setCalculatedScore(finalPct);
    setSubmitted(true);
    onQuizCompleted(finalPct);

    if (finalPct === 100) {
      const count = 200;
      const defaults = { origin: { y: 0.6 } };

      const fire = (particleRatio: number, opts: confetti.Options) => {
        confetti({
          ...defaults,
          ...opts,
          particleCount: Math.floor(count * particleRatio)
        });
      };

      fire(0.25, { spread: 26, startVelocity: 55 });
      fire(0.2, { spread: 60 });
      fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
      fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
      fire(0.1, { spread: 120, startVelocity: 45 });
    } else if (finalPct >= passingScorePercentage) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  };

  const handleRetry = () => {
    setShuffledQuestions(prev => buildShuffledQuiz(safeQuestions, prev));
    setAnswers({});
    setSubmitted(false);
    setCalculatedScore(null);
    if (containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const totalQuestions = shuffledQuestions.length;
  const answeredCount = shuffledQuestions.filter(q => answers[q.key] !== undefined).length;
  const allAnswered = totalQuestions > 0 && answeredCount === totalQuestions;
  const isPassed = calculatedScore !== null && calculatedScore >= passingScorePercentage;
  const isFailed = calculatedScore !== null && calculatedScore < passingScorePercentage;
  const isNotStarted = calculatedScore === null && !isAlreadyPassed;
  const wrongCount = submitted
    ? shuffledQuestions.filter(q => {
        const chosen = q.options.find(opt => opt.originalIndex === answers[q.key]);
        return !chosen?.isCorrect;
      }).length
    : 0;

  return (
    <div ref={containerRef} className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-7 shadow-xs space-y-4 sm:space-y-6">
      {/* Header & Status Banner */}
      <div className="border-b border-slate-200 pb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="p-2.5 sm:p-3 bg-sky-100 text-sky-600 rounded-xl sm:rounded-2xl border border-sky-200 shrink-0">
              <Award className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">Quiz da Aula</h3>
              <p className="text-[11px] sm:text-xs text-slate-600 font-medium flex items-center gap-1.5 flex-wrap">
                <span>Mín. <strong className="text-sky-700 font-bold tabular-nums">{passingScorePercentage}%</strong></span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1">
                  <Shuffle className="w-3 h-3 text-sky-600 shrink-0" />
                  <span className="sm:hidden">Embaralhado</span>
                  <span className="hidden sm:inline">Questões e alternativas embaralhadas a cada tentativa</span>
                </span>
              </p>
            </div>
          </div>

          {/* Current Quiz Status Badge */}
          {isAlreadyPassed || (calculatedScore !== null && isPassed) ? (
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold px-2.5 sm:px-3 py-1.5 rounded-xl flex items-center gap-1.5 whitespace-nowrap tabular-nums shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Aprovado · {calculatedScore ?? previousScore}%</span>
            </span>
          ) : isFailed ? (
            <span className="bg-sky-50 text-sky-900 border border-sky-300 text-xs font-extrabold px-2.5 sm:px-3 py-1.5 rounded-xl flex items-center gap-1.5 whitespace-nowrap tabular-nums shrink-0">
              <RotateCcw className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Nota {calculatedScore}% · Refazer</span>
            </span>
          ) : (
            <span className="bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold px-2.5 sm:px-3 py-1 rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Não iniciado</span>
            </span>
          )}
        </div>

        {/* Informative Quiz State Alert (compact on mobile) */}
        {isNotStarted && (
          <div className="bg-sky-50 border border-sky-200 px-3 py-2.5 rounded-xl text-xs text-sky-900 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-sky-700 shrink-0" />
            <p className="font-semibold text-sky-950 leading-snug">
              <span className="sm:hidden">Responda todas as perguntas e envie ao final.</span>
              <span className="hidden sm:inline">Selecione uma alternativa para cada pergunta abaixo e clique em &ldquo;Enviar Respostas do Quiz&rdquo;.</span>
            </p>
          </div>
        )}

        {/* Prominent Quiz Score Display Panel */}
        {(calculatedScore !== null || isAlreadyPassed) && (() => {
          const displayedScore = calculatedScore ?? previousScore ?? 0;
          const correctCountDisplay = submitted ? totalQuestions - wrongCount : null;
          const passedState = Boolean(isAlreadyPassed || isPassed);

          return (
            <div
              className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                passedState
                  ? displayedScore === 100
                    ? 'bg-sky-50 border-sky-200'
                    : 'bg-emerald-50 border-emerald-200'
                  : 'bg-sky-50/70 border-sky-200'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className={`min-w-[84px] px-3 py-2.5 rounded-2xl border text-center shrink-0 ${
                    passedState
                      ? displayedScore === 100
                        ? 'bg-sky-600 border-sky-700 text-white'
                        : 'bg-emerald-600 border-emerald-700 text-white'
                      : 'bg-white border-sky-300 text-sky-950'
                  }`}
                >
                  <p className={`text-[10px] font-bold uppercase tracking-wider leading-none ${passedState ? 'text-white/90' : 'text-sky-700'}`}>
                    Sua Nota
                  </p>
                  <p className="text-2xl sm:text-3xl font-black leading-tight tabular-nums mt-1">
                    {displayedScore}%
                  </p>
                </div>

                <div className="space-y-1 min-w-0">
                  {passedState && displayedScore === 100 ? (
                    <>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Trophy className="w-4 h-4 text-sky-600 shrink-0" />
                        <p className="font-black text-slate-900 text-sm sm:text-base">
                          Nota Máxima! 100% de aproveitamento
                        </p>
                        <span className="inline-flex text-sky-500">
                          <Star className="w-3.5 h-3.5 fill-sky-500" />
                          <Star className="w-3.5 h-3.5 fill-sky-500" />
                          <Star className="w-3.5 h-3.5 fill-sky-500" />
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 font-medium">
                        {correctCountDisplay !== null
                          ? `Você acertou ${correctCountDisplay} de ${totalQuestions} questões. Material em PDF e próxima aula liberados.`
                          : 'Todas as questões respondidas corretamente. Material em PDF e próxima aula liberados.'}
                      </p>
                    </>
                  ) : passedState ? (
                    <>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <p className="font-extrabold text-emerald-950 text-sm sm:text-base">
                          Parabéns! Você atingiu a meta da aula
                        </p>
                      </div>
                      <p className="text-xs text-emerald-900 font-medium tabular-nums">
                        {correctCountDisplay !== null
                          ? `Acertou ${correctCountDisplay} de ${totalQuestions} questões (mínimo: ${passingScorePercentage}%).${wrongCount > 0 ? ` Você pode revisar em vermelho ${wrongCount === 1 ? 'a questão incorreta' : `as ${wrongCount} questões incorretas`}.` : ''}`
                          : `Você superou a nota mínima de ${passingScorePercentage}%. Próxima aula liberada!`}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
                        <p className="font-extrabold text-sky-950 text-sm sm:text-base">
                          Você é capaz e consegue! Tente mais uma vez
                        </p>
                      </div>
                      <p className="text-xs text-slate-700 font-medium tabular-nums">
                        {correctCountDisplay !== null
                          ? `Você acertou ${correctCountDisplay} de ${totalQuestions} questões (meta: ${passingScorePercentage}%). Confira em vermelho ${wrongCount === 1 ? 'a questão que errou' : `as ${wrongCount} questões que errou`}, veja a correta em verde e refaça o quiz.`
                          : `Falta pouco para atingir os ${passingScorePercentage}% necessários. Refaça o quiz — você consegue!`}
                      </p>
                    </>
                  )}
                </div>
              </div>

              {!passedState && submitted && (
                <button
                  id="btn-retry-quiz-top"
                  type="button"
                  onClick={handleRetry}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Refazer Quiz</span>
                </button>
              )}
            </div>
          );
        })()}
      </div>

      {/* Questions list */}
      <div className="space-y-5">
        {totalQuestions === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-600">
            <HelpCircle className="w-8 h-8 mx-auto text-slate-400 mb-2" />
            <p className="font-bold text-sm text-slate-900">Nenhuma pergunta cadastrada para o quiz desta aula.</p>
            <p className="text-xs text-slate-500 mt-1">O professor ou administrador adicionará questões em breve.</p>
          </div>
        ) : (
          shuffledQuestions.map((q, qIdx) => {
            const selectedOriginalIdx = answers[q.key];
            const selectedOptionObj = q.options.find(opt => opt.originalIndex === selectedOriginalIdx);
            const isCorrect = Boolean(submitted && selectedOptionObj?.isCorrect);
            const isWrong = Boolean(submitted && !isCorrect);

            const cardClass = isWrong
              ? 'bg-red-50/50 border-red-300'
              : isCorrect
              ? 'bg-emerald-50/30 border-emerald-200'
              : 'bg-white border-slate-200';

            const numberBadgeClass = isWrong
              ? 'bg-red-100 text-red-800 border-red-300'
              : isCorrect
              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
              : 'bg-sky-100 text-sky-800 border-sky-200';

            return (
              <div
                key={`${q.key}_${qIdx}`}
                className={`p-3.5 sm:p-5 rounded-2xl border space-y-3 transition-colors duration-200 ${cardClass}`}
              >
                <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                  <div className="flex items-start gap-2 sm:gap-2.5 min-w-0 flex-1">
                    <span className={`font-bold text-xs border px-2 sm:px-2.5 py-0.5 rounded-md shrink-0 mt-0.5 tabular-nums ${numberBadgeClass}`}>
                      Q{qIdx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <ExpandableText
                        text={q.question}
                        collapsedLines={3}
                        minCharsForToggle={180}
                        tone={isWrong ? 'danger' : 'default'}
                        className={`font-semibold text-sm sm:text-base leading-snug ${isWrong ? 'text-red-950' : 'text-slate-900'}`}
                      />
                    </div>
                  </div>

                  {isWrong && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 shrink-0 whitespace-nowrap mt-0.5">
                      <XCircle className="w-4 h-4 text-red-600" />
                      <span>Incorreta</span>
                    </span>
                  )}

                  {isCorrect && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 shrink-0 whitespace-nowrap mt-0.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Correta</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 pl-0 sm:pl-9">
                  {q.options.map((opt, displayOptIdx) => {
                    const isThisSelected = selectedOriginalIdx === opt.originalIndex;
                    let optStyle = 'bg-white border-slate-200 text-slate-800 hover:bg-sky-50/50 hover:border-sky-300';

                    if (submitted) {
                      if (opt.isCorrect) {
                        optStyle = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold';
                      } else if (isThisSelected && !opt.isCorrect) {
                        optStyle = 'bg-red-100/80 border-red-400 text-red-950 font-bold';
                      } else {
                        optStyle = 'bg-white/80 border-slate-200 text-slate-500 font-medium';
                      }
                    } else if (isThisSelected) {
                      optStyle = 'bg-sky-50 border-sky-400 text-sky-950 font-bold ring-2 ring-sky-200';
                    }

                    const letter = String.fromCharCode(65 + displayOptIdx);

                    return (
                      <button
                        key={`${q.key}_opt_${opt.originalIndex}`}
                        id={`quiz-q${qIdx}-opt${displayOptIdx}`}
                        type="button"
                        disabled={submitted}
                        onClick={() => handleSelectOption(q.key, opt.originalIndex)}
                        className={`w-full text-left min-h-[44px] p-3 sm:p-3.5 rounded-xl border text-xs sm:text-sm transition-all duration-150 flex items-center justify-between gap-2.5 sm:gap-3 ${
                          submitted ? 'cursor-default' : 'cursor-pointer'
                        } ${optStyle}`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`text-[11px] font-bold shrink-0 mt-0.5 tabular-nums ${
                              submitted && opt.isCorrect
                                ? 'text-emerald-700'
                                : submitted && isThisSelected && !opt.isCorrect
                                ? 'text-red-700'
                                : isThisSelected
                                ? 'text-sky-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {letter})
                          </span>
                          <span className={submitted && isThisSelected && !opt.isCorrect ? 'line-through decoration-red-400' : ''}>
                            {opt.text}
                          </span>
                        </div>

                        {submitted && opt.isCorrect && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 shrink-0 whitespace-nowrap">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span className="hidden sm:inline">{isThisSelected ? 'Sua resposta · Correta' : 'Correta'}</span>
                          </span>
                        )}

                        {submitted && isThisSelected && !opt.isCorrect && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 shrink-0 whitespace-nowrap">
                            <XCircle className="w-4 h-4 text-red-600" />
                            <span className="hidden sm:inline">Sua resposta</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Explanation note when submitted */}
                {submitted && q.explanation && (
                  <div
                    className={`sm:ml-9 p-3 sm:p-3.5 rounded-xl text-xs border space-y-1 ${
                      isWrong
                        ? 'bg-red-50 text-red-950 border-red-200'
                        : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    }`}
                  >
                    <p className={`font-bold ${isWrong ? 'text-red-900' : 'text-emerald-950'}`}>Explicação:</p>
                    <ExpandableText
                      text={q.explanation}
                      collapsedLines={2}
                      tone={isWrong ? 'danger' : 'success'}
                      className="text-xs leading-relaxed"
                    />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Actions */}
      <div className="mt-8 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
        {!submitted ? (
          <div className="flex flex-wrap items-center justify-between w-full gap-3">
            <p className="text-xs text-slate-600 font-medium tabular-nums">
              Respondidas: <strong className="text-slate-900">{answeredCount} de {totalQuestions}</strong>
            </p>
            <button
              id="btn-submit-quiz"
              type="button"
              onClick={handleCalculateScore}
              disabled={!allAnswered}
              className="w-full sm:w-auto min-h-[44px] px-6 py-3 bg-sky-600 hover:bg-sky-700 disabled:opacity-40 disabled:bg-slate-100 disabled:text-slate-400 text-white font-extrabold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
            >
              <span>
                <span className="sm:hidden">Enviar Respostas</span>
                <span className="hidden sm:inline">Enviar Respostas do Quiz</span>
              </span>
              <Sparkles className="w-4 h-4 shrink-0" />
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between w-full gap-3">
            <div className="min-w-0 flex-1">
              {isPassed ? (
                <div className="flex items-start sm:items-center gap-2 text-emerald-800 font-bold text-xs sm:text-sm tabular-nums">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
                  <span>Parabéns! Sua nota foi {calculatedScore}% — próxima aula liberada conforme as regras da aula.</span>
                </div>
              ) : (
                <div className="flex items-start sm:items-center gap-2 text-sky-900 font-bold text-xs sm:text-sm tabular-nums">
                  <Sparkles className="w-4 h-4 text-sky-600 shrink-0 mt-0.5 sm:mt-0" />
                  <span>Sua nota foi {calculatedScore}% (meta: {passingScorePercentage}%). Você é capaz e consegue — é só tentar mais uma vez!</span>
                </div>
              )}
            </div>

            <button
              id="btn-retry-quiz"
              type="button"
              onClick={handleRetry}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Refazer Quiz</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
