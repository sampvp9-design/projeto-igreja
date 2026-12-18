import React, { useMemo, useState } from 'react';
import {
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Plus,
  RefreshCw,
  Trash2,
  ChevronDown,
  ChevronUp,
  FileText
} from 'lucide-react';
import { QuizQuestion } from '../types';
import { parseQuizWithLocalAI, ParsedQuizQuestion } from '../utils/localQuizParser';

interface LocalQuizSmartImporterProps {
  onImportQuestions: (questions: QuizQuestion[], mode: 'append' | 'replace') => void;
  existingCount: number;
}

const EXAMPLE_TEXT = `1. Qual é a formação da tríade do acorde de Dó Maior (C)?
A) Dó, Ré e Fá
B) Dó, Mi e Sol
C) Dó, Fá e Lá
D) Ré, Fá# e Lá
Gabarito: B
Explicação: A tríade maior é formada pela Tônica (Dó), Terça Maior (Mi) e Quinta Justa (Sol).

2. Quantos semitons existem em uma oitava completa no teclado?
a) 7 semitons
b) 10 semitons
c) 12 semitons (correta)
d) 14 semitons
Explicação: Entre uma nota e sua repetição na oitava seguinte existem exatamente 12 semitons.`;

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export const LocalQuizSmartImporter: React.FC<LocalQuizSmartImporterProps> = ({
  onImportQuestions,
  existingCount
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rawText, setRawText] = useState('');
  const [overrideAnswers, setOverrideAnswers] = useState<Record<string, number>>({});
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const parsedResult = useMemo(() => parseQuizWithLocalAI(rawText), [rawText]);

  const previewQuestions: ParsedQuizQuestion[] = useMemo(() => {
    return parsedResult.questions.map(q => {
      const override = overrideAnswers[q.id];
      if (typeof override === 'number' && override >= 0 && override < q.options.length) {
        return {
          ...q,
          correctOptionIndex: override,
          hasDetectedAnswer: true
        };
      }
      return q;
    });
  }, [parsedResult.questions, overrideAnswers]);

  const handleApply = (mode: 'append' | 'replace') => {
    if (previewQuestions.length === 0) return;

    const cleanQuestions: QuizQuestion[] = previewQuestions.map((pq, idx) => ({
      id: `q_localai_${Date.now()}_${idx + 1}`,
      question: pq.question,
      options: pq.options,
      correctOptionIndex: pq.correctOptionIndex,
      explanation: pq.explanation || ''
    }));

    onImportQuestions(cleanQuestions, mode);
    setImportFeedback(
      `${cleanQuestions.length} ${
        cleanQuestions.length === 1 ? 'questão separada e adicionada' : 'questões separadas e adicionadas'
      } ao quiz!`
    );
    setRawText('');
    setOverrideAnswers({});
    setTimeout(() => setImportFeedback(null), 4500);
  };

  return (
    <div className="bg-sky-50/70 border border-sky-200 rounded-2xl overflow-hidden transition-all">
      {/* Header / Toggle Bar */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-sky-100/60 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Cpu className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
              Separador Inteligente por IA Local (Questões, Alternativas e Gabarito)
            </h4>
            <p className="text-[11px] text-slate-600 truncate">
              Cole uma ou várias perguntas bagunçadas e o motor local separa enunciado, alternativas, gabarito e explicação na hora.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-sky-200 text-sky-800 text-xs font-bold shrink-0 whitespace-nowrap">
          <span>{isOpen ? 'Ocultar' : 'Colar Texto'}</span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {importFeedback && (
        <div className="mx-4 mb-3 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{importFeedback}</span>
        </div>
      )}

      {isOpen && (
        <div className="px-4 pb-4 pt-1 border-t border-sky-200/80 space-y-4 bg-white">
          <div className="pt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Aceita formatos com <strong className="text-slate-800">A) B) C) D)</strong>, <strong className="text-slate-800">(a) (b)</strong>, opções na mesma linha, <strong className="text-slate-800">Gabarito: B</strong>, marcação <strong className="text-slate-800">(correta)</strong> ou gabarito no final.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setRawText(EXAMPLE_TEXT);
                  setOverrideAnswers({});
                }}
                className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Carregar Exemplo</span>
              </button>
              {rawText && (
                <button
                  type="button"
                  onClick={() => {
                    setRawText('');
                    setOverrideAnswers({});
                  }}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>

          <textarea
            rows={6}
            value={rawText}
            onChange={e => {
              setRawText(e.target.value);
              setOverrideAnswers({});
            }}
            placeholder={`Cole aqui as perguntas com alternativas e gabarito...\nEx:\n1. Qual nota vem após o Dó na escala maior?\nA) Fá\nB) Ré\nC) Sol\nD) Si\nGabarito: B\nExplicação: O II grau da escala de Dó Maior é Ré.`}
            className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-sky-600 focus:ring-2 focus:ring-sky-500/20 rounded-xl p-3.5 text-xs text-slate-900 leading-relaxed outline-none resize-y font-sans"
          />

          {/* Live Local AI Extraction Preview */}
          {previewQuestions.length > 0 && (
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sky-600" />
                  <span>
                    Pré-visualização Automática: {previewQuestions.length}{' '}
                    {previewQuestions.length === 1 ? 'questão identificada' : 'questões identificadas'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {existingCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleApply('replace')}
                      className="px-3.5 py-2 bg-white hover:bg-sky-50 text-sky-800 border border-sky-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Substituir Quiz Atual</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleApply('append')}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-extrabold shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar ao Quiz ({previewQuestions.length})</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {previewQuestions.map((pq, idx) => (
                  <div
                    key={pq.id}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-extrabold text-slate-900 leading-snug">
                        {idx + 1}. {pq.question}
                      </p>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${
                          pq.hasDetectedAnswer
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-sky-50 text-sky-800 border-sky-200'
                        }`}
                      >
                        {pq.hasDetectedAnswer
                          ? `Gabarito: ${OPTION_LETTERS[pq.correctOptionIndex] || pq.correctOptionIndex + 1}`
                          : 'Marque a correta'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {pq.options.map((opt, optIdx) => {
                        const isSelected = pq.correctOptionIndex === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setOverrideAnswers(prev => ({ ...prev, [pq.id]: optIdx }))
                            }
                            className={`text-left px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-sky-300'
                            }`}
                          >
                            <span className="font-black shrink-0">
                              {OPTION_LETTERS[optIdx] || optIdx + 1})
                            </span>
                            <span className="truncate">{opt}</span>
                            {isSelected && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 ml-auto shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {pq.explanation && (
                      <p className="text-[11px] text-slate-600 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                        <strong className="text-slate-800">Explicação:</strong> {pq.explanation}
                      </p>
                    )}

                    {pq.warnings.length > 0 && !pq.hasDetectedAnswer && (
                      <p className="text-[11px] text-sky-800 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>{pq.warnings[0]}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
