import React, { useState } from 'react';
import { QuizQuestion } from '../types';
import { HelpCircle, CheckCircle2, XCircle, Award, RotateCcw, ArrowRight, Sparkles, BookOpen, AlertCircle, Clock, Trophy, Star } from 'lucide-react';
import confetti from 'canvas-confetti';

interface QuizViewProps {
  lessonTitle: string;
  questions: QuizQuestion[];
  passingScorePercentage?: number; // default 70
  onQuizCompleted: (scorePercentage: number) => void;
  previousScore?: number;
  isAlreadyPassed?: boolean;
  attemptsCount?: number;
}

export const QuizView: React.FC<QuizViewProps> = ({
  lessonTitle,
  questions = [],
  passingScorePercentage = 70,
  onQuizCompleted,
  previousScore,
  isAlreadyPassed,
  attemptsCount = 0
}) => {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [calculatedScore, setCalculatedScore] = useState<number | null>(previousScore ?? null);

  const safeQuestions = questions || [];

  const handleSelectOption = (questionIndex: number, optionIndex: number) => {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const handleCalculateScore = () => {
    if (safeQuestions.length === 0) return;
    if (Object.keys(answers).length < safeQuestions.length) return;

    let correctCount = 0;
    safeQuestions.forEach((q, idx) => {
      if (q && answers[idx] === q.correctOptionIndex) {
        correctCount += 1;
      }
    });

    const finalPct = Math.round((correctCount / safeQuestions.length) * 100);
    setCalculatedScore(finalPct);
    setSubmitted(true);
    onQuizCompleted(finalPct);

    if (finalPct === 100) {
      // Nota Máxima! Multi-burst celebratory confetti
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
    setAnswers({});
    setSubmitted(false);
    setCalculatedScore(null);
  };

  const allAnswered = Object.keys(answers).length === questions.length;
  const isPassed = calculatedScore !== null && calculatedScore >= passingScorePercentage;
  const isFailed = calculatedScore !== null && calculatedScore < passingScorePercentage;
  const isNotStarted = calculatedScore === null && !isAlreadyPassed;

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xs space-y-6">
      {/* Header & Status Banner */}
      <div className="border-b border-slate-200 pb-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-sky-100 text-sky-600 rounded-2xl border border-sky-200">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Quiz de Fixação da Aula</h3>
              <p className="text-xs text-slate-800 font-semibold">
                Responda às questões abaixo. Nota mínima para aprovação: <strong className="text-sky-600 font-bold">{passingScorePercentage}%</strong>
              </p>
            </div>
          </div>

          {/* Current Quiz Status Badge */}
          {isAlreadyPassed || (calculatedScore !== null && isPassed) ? (
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Status: APROVADO ({calculatedScore ?? previousScore}%)</span>
            </span>
          ) : isFailed ? (
            <span className="bg-slate-100 text-slate-800 border border-slate-350 text-xs font-extrabold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-sm">
              <XCircle className="w-4 h-4 text-slate-600 shrink-0" />
              <span>Status: REPROVADO ({calculatedScore}%) — Tente Novamente</span>
            </span>
          ) : (
            <span className="bg-slate-100 text-slate-700 border border-slate-200 text-xs font-extrabold px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Status: NÃO INICIADO</span>
            </span>
          )}
        </div>

        {/* Informative Quiz State Alert */}
        {isNotStarted && (
          <div className="bg-sky-50 border border-sky-200 p-3.5 rounded-2xl text-xs text-sky-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sky-950">Você ainda não enviou as respostas deste Quiz.</p>
              <p className="text-[11px] text-sky-900 font-bold mt-0.5">
                Selecione uma alternativa para cada pergunta abaixo e clique em "Enviar Respostas do Quiz".
              </p>
            </div>
          </div>
        )}

        {isFailed && (
          <div className="bg-slate-100 border border-slate-300 p-3.5 rounded-2xl text-xs text-slate-900 flex items-start gap-2.5">
            <XCircle className="w-4 h-4 text-slate-800 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-950">Atenção: Sua nota ({calculatedScore}%) ficou abaixo dos {passingScorePercentage}% necessários.</p>
              <p className="text-[11px] text-slate-800 font-bold mt-0.5">
                Revise as alternativas incorretas abaixo e clique em <strong className="text-slate-900">"Refazer Quiz"</strong> para tentar novamente e obter a aprovação.
              </p>
            </div>
          </div>
        )}

        {isPassed && (calculatedScore === 100 || previousScore === 100) ? (
          <div className="bg-sky-50 border-2 border-sky-200 p-4 rounded-2xl text-xs text-slate-900 flex items-center justify-between gap-3 shadow-sm animate-in zoom-in-95 duration-300">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-sky-600 text-white rounded-2xl shadow-sm shrink-0 animate-bounce">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-slate-900 text-sm sm:text-base">🏆 NOTA MÁXIMA! 100% DE APROVEITAMENTO!</span>
                  <div className="flex text-sky-500">
                    <Star className="w-4 h-4 fill-sky-500" />
                    <Star className="w-4 h-4 fill-sky-500" />
                    <Star className="w-4 h-4 fill-sky-500" />
                  </div>
                </div>
                <p className="text-[11px] text-slate-900 font-bold mt-0.5">
                  Desempenho perfeito! Todas as questões respondidas corretamente. Material em PDF e próxima aula totalmente liberados.
                </p>
              </div>
            </div>
            <Sparkles className="w-6 h-6 text-sky-600 shrink-0 hidden sm:block animate-pulse" />
          </div>
        ) : isPassed ? (
          <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl text-xs text-emerald-900 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-emerald-950">Parabéns! Você alcançou {calculatedScore ?? previousScore}% de acertos.</p>
              <p className="text-[11px] text-emerald-900 font-bold mt-0.5">
                Sua aprovação neste Quiz desbloqueou o material em PDF com a cifra e deu acesso à próxima aula do curso!
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* Questions list */}
      <div className="space-y-6">
        {safeQuestions.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-600">
            <HelpCircle className="w-8 h-8 mx-auto text-slate-400 mb-2" />
            <p className="font-bold text-sm text-slate-900">Nenhuma pergunta cadastrada para o quiz desta aula.</p>
            <p className="text-xs text-slate-500 mt-1">O professor ou administrador adicionará questões em breve.</p>
          </div>
        ) : (
          safeQuestions.map((q, qIdx) => {
            if (!q) return null;
            const selectedOption = answers[qIdx];
            const isCorrect = selectedOption === q.correctOptionIndex;

            return (
              <div key={q.id || qIdx} className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
                <div className="flex items-start gap-2.5">
                  <span className="font-bold text-xs bg-sky-100 text-sky-800 border border-sky-200 px-2.5 py-0.5 rounded-md shrink-0 mt-0.5">
                    Q{qIdx + 1}
                  </span>
                  <p className="font-semibold text-slate-900 text-sm sm:text-base leading-snug">{q.question}</p>
                </div>

                <div className="grid grid-cols-1 gap-2 pl-0 sm:pl-7">
                  {(q.options || []).map((opt, optIdx) => {
                    const isThisSelected = selectedOption === optIdx;
                    let optStyle = 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-350';

                    if (submitted) {
                      if (optIdx === q.correctOptionIndex) {
                        optStyle = 'bg-emerald-50 border-emerald-350 text-emerald-950 font-black';
                      } else if (isThisSelected && optIdx !== q.correctOptionIndex) {
                        optStyle = 'bg-slate-100 border-slate-300 text-slate-700 font-bold line-through';
                      } else {
                        optStyle = 'bg-white border-slate-200 text-slate-600 font-semibold';
                      }
                    } else if (isThisSelected) {
                      optStyle = 'bg-sky-50 border-sky-400 text-sky-950 font-bold ring-2 ring-sky-300 shadow-xs';
                    }

                    return (
                      <button
                        key={optIdx}
                        id={`quiz-q${qIdx}-opt${optIdx}`}
                        disabled={submitted}
                        onClick={() => handleSelectOption(qIdx, optIdx)}
                        className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm transition-all duration-150 flex items-center justify-between cursor-pointer ${optStyle}`}
                      >
                        <span>{opt}</span>
                        {submitted && optIdx === q.correctOptionIndex && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 ml-2" />
                        )}
                        {submitted && isThisSelected && optIdx !== q.correctOptionIndex && (
                          <XCircle className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Explanation note when submitted */}
                {submitted && (
                  <div className={`sm:ml-7 p-3.5 rounded-xl text-xs border ${isCorrect ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                    <strong className="text-slate-900">Explicação:</strong> {q.explanation}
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
          <div className="flex items-center justify-between w-full">
            <p className="text-xs text-slate-500 font-medium">
              Respondidas: <strong className="text-slate-900">{Object.keys(answers).length} de {questions.length}</strong>
            </p>
            <button
              id="btn-submit-quiz"
              onClick={handleCalculateScore}
              disabled={!allAnswered}
              className="px-6 py-3 bg-sky-600 hover:bg-sky-700 disabled:opacity-40 disabled:bg-slate-100 disabled:text-slate-400 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <span>Enviar Respostas do Quiz</span>
              <Sparkles className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between w-full gap-3">
            <div>
              {isPassed ? (
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs sm:text-sm">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>Parabéns! Nota {calculatedScore}% — Acesso ao PDF e Próxima Aula LIBERADOS!</span>
                </div>
              ) : (
                <div className="text-slate-700 font-bold text-xs sm:text-sm">
                  Sua nota ({calculatedScore}%) é menor que {passingScorePercentage}%. Revise o vídeo e tente novamente!
                </div>
              )}
            </div>

            <button
              id="btn-retry-quiz"
              onClick={handleRetry}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl flex items-center gap-2 transition-colors border border-slate-200 cursor-pointer active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Refazer Quiz</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
