import React from 'react';
import { User, CourseModule, StudentLessonProgress } from '../types';
import { X, Printer, Church, Users, Award, BookOpen, Clock, Calendar, CheckCircle, AlertTriangle } from 'lucide-react';
import { getPublishedLessons, isLessonCompleted, lessonRequiresQuiz } from '../utils/lessonStatus';

interface ClassReportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: User[];
  modules: CourseModule[];
  pastorName?: string;
  congregation?: string;
}

export const ClassReportPrintModal: React.FC<ClassReportPrintModalProps> = ({
  isOpen,
  onClose,
  students = [],
  modules = [],
  pastorName,
  congregation
}) => {
  if (!isOpen) return null;

  const allLessons = getPublishedLessons((modules || []).flatMap(m => [
    ...(m?.lessons || []),
    ...((m?.subModules || []).flatMap(sm => sm?.lessons || []))
  ]));
  const totalLessonsCount = allLessons.length;

  // Calculations for stats
  const safeStudents = students || [];
  const totalStudents = safeStudents.length;
  const activeStudents = safeStudents.filter(s =>
    Boolean(s.activeCodeUntil && new Date(s.activeCodeUntil) > new Date())
  ).length;
  const pendingStudents = totalStudents - activeStudents;

  let totalCompletedLessons = 0;
  let totalScoreSum = 0;
  let totalPassedQuizzesCount = 0;

  safeStudents.forEach(s => {
    const prog = s.progress || {};
    allLessons.forEach(les => {
      if (!les?.id) return;
      const p = prog[les.id];
      if (!p) return;
      if (isLessonCompleted(les, p)) totalCompletedLessons++;
      if (lessonRequiresQuiz(les) && p.quizPassed) {
        totalPassedQuizzesCount++;
        totalScoreSum += p.quizScore || 0;
      }
    });
  });

  const avgQuizzesScore = totalPassedQuizzesCount > 0 ? Math.round(totalScoreSum / totalPassedQuizzesCount) : 0;
  
  // Calculate average completion rate per student
  const avgCompletionRate = totalStudents > 0 ? Math.round(
    safeStudents.reduce((acc, s) => {
      const prog = s.progress || {};
      const completed = allLessons.filter(l => l?.id && isLessonCompleted(l, prog[l.id])).length;
      return acc + (totalLessonsCount > 0 ? (completed / totalLessonsCount) * 100 : 0);
    }, 0) / totalStudents
  ) : 0;

  const generationDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* Print-specific style block */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 1.5cm;
          }
          body {
            background: white !important;
            color: black !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden !important;
          }
          #report-print-area, #report-print-area * {
            visibility: visible !important;
          }
          #report-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
        <div className="bg-white rounded-3xl max-w-5xl w-full p-4 sm:p-6 text-slate-900 shadow-2xl border border-sky-200 relative my-auto max-h-[95vh] flex flex-col">
          
          {/* Top Bar Actions (No-Print) */}
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-sky-100 no-print shrink-0">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-sky-100 text-sky-700 rounded-xl border border-sky-200">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900">Relatório de Desempenho e Progresso</h3>
                <p className="text-xs text-slate-500">Exportação oficial em PDF / Impressão de dados da turma</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="btn-print-class-report"
                onClick={handlePrint}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-black text-xs rounded-xl shadow-md transition-transform active:scale-95 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4" />
                <span>Exportar PDF / Imprimir</span>
              </button>

              <button
                id="btn-close-class-report-modal"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Report Sheet Area (Print Area) */}
          <div className="flex-1 overflow-y-auto pr-1 no-scrollbar bg-white text-slate-900 rounded-2xl p-6 sm:p-8 border border-sky-100">
            <div id="report-print-area" className="space-y-6 text-slate-900">
              
              {/* Report Header */}
              <div className="border-b-4 border-sky-500 pb-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sky-600 font-extrabold text-xs uppercase tracking-wider">
                    <Church className="w-4 h-4" />
                    <span>Plataforma EAD Ministerial &bull; Teclado do Zero</span>
                  </div>
                  <h1 className="text-2xl font-black text-slate-950 tracking-tight">RELATÓRIO DE DESEMPENHO DOS ALUNOS</h1>
                  <p className="text-xs text-slate-500">
                    {congregation ? `Congregação: ${congregation}` : 'Todas as Congregações Afiliadas'}
                    {pastorName && ` &bull; Pastor Responsável: ${pastorName}`}
                  </p>
                </div>
                
                <div className="text-right sm:text-right text-slate-400 text-xs shrink-0 bg-sky-50/70 p-3 rounded-xl border border-sky-100">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5 justify-end">
                    <Calendar className="w-3.5 h-3.5 text-sky-600" />
                    <span>Emissão oficial</span>
                  </p>
                  <p className="text-[11px] mt-0.5 text-slate-600 font-medium">{generationDate}</p>
                </div>
              </div>

              {/* Class Summary Statistics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 text-slate-500 mb-1">
                    <Users className="w-4 h-4 text-sky-600" />
                    <span className="text-[10px] uppercase font-bold tracking-wider">Alunos Inscritos</span>
                  </div>
                  <p className="text-xl font-black text-slate-950">{totalStudents}</p>
                  <p className="text-[10px] text-slate-500 mt-1">Total de cadastros ativos</p>
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 text-slate-500 mb-1">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span className="text-[10px] uppercase font-bold tracking-wider">Acessos Liberados</span>
                  </div>
                  <p className="text-xl font-black text-emerald-700">{activeStudents}</p>
                  <p className="text-[10px] text-emerald-600 mt-1">{pendingStudents} pendente(s) de chave</p>
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 text-slate-500 mb-1">
                    <BookOpen className="w-4 h-4 text-sky-600" />
                    <span className="text-[10px] uppercase font-bold tracking-wider">Progresso Médio</span>
                  </div>
                  <p className="text-xl font-black text-sky-700">{avgCompletionRate}%</p>
                  <p className="text-[10px] text-sky-600 mt-1">Conclusão média do curso</p>
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 text-slate-500 mb-1">
                    <Award className="w-4 h-4 text-sky-600" />
                    <span className="text-[10px] uppercase font-bold tracking-wider">Média nos Quizzes</span>
                  </div>
                  <p className="text-xl font-black text-sky-700">{avgQuizzesScore}%</p>
                  <p className="text-[10px] text-sky-600 mt-1">Aproveitamento nos testes</p>
                </div>
              </div>

              {/* Students Listing Table */}
              <div className="space-y-2">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-sky-600" />
                  <span>Lista Detalhada de Alunos e Progresso</span>
                </h3>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                        <th className="p-3">Aluno</th>
                        <th className="p-3">Congregação / Função</th>
                        <th className="p-3 text-center">Status de Acesso</th>
                        <th className="p-3 text-center">Conclusão</th>
                        <th className="p-3 text-center">Média Quizzes</th>
                        <th className="p-3 text-right">Último Acesso</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {students.length > 0 ? (
                        students.map((st) => {
                          const isStActive = Boolean(st.activeCodeUntil && new Date(st.activeCodeUntil) > new Date());
                          const prog = st.progress || {};
                          const completed = allLessons.filter(l => l?.id && isLessonCompleted(l, prog[l.id])).length;
                          const completionPct = totalLessonsCount > 0 ? Math.round((completed / totalLessonsCount) * 100) : 0;

                          // Compute average quiz score for this student (only quiz-enabled lessons)
                          let studentQuizzesPassed = 0;
                          let studentScoreSum = 0;
                          allLessons.forEach(les => {
                            if (!les?.id || !lessonRequiresQuiz(les)) return;
                            const p = prog[les.id];
                            if (p?.quizPassed) {
                              studentQuizzesPassed++;
                              studentScoreSum += p.quizScore || 0;
                            }
                          });
                          const studentAvgScore = studentQuizzesPassed > 0 ? Math.round(studentScoreSum / studentQuizzesPassed) : 0;

                          const lastAccessStr = st.lastLoginAt 
                            ? new Date(st.lastLoginAt).toLocaleDateString('pt-BR', { dateStyle: 'short' })
                            : 'Nunca acessou';

                          return (
                            <tr key={st.id} className="hover:bg-slate-50/50">
                              <td className="p-3">
                                <div className="font-bold text-slate-950">{st.name}</div>
                                <div className="text-[10px] text-slate-500">{st.email}</div>
                              </td>
                              <td className="p-3 text-slate-600">
                                <div className="font-medium">{st.congregation}</div>
                                <div className="text-[10px] text-slate-400 font-semibold">{st.churchRole || 'Membro'}</div>
                              </td>
                              <td className="p-3 text-center">
                                <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] border ${
                                  isStActive 
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                                    : 'bg-sky-50 text-sky-800 border-sky-200'
                                }`}>
                                  {isStActive ? 'Liberado / Ativo' : 'Pendente'}
                                </span>
                              </td>
                              <td className="p-3 text-center">
                                <div className="font-bold text-slate-900">{completed} / {totalLessonsCount}</div>
                                <div className="text-[10px] text-slate-400">{completionPct}% concluído</div>
                              </td>
                              <td className="p-3 text-center">
                                <div className="font-black text-slate-950">{studentAvgScore > 0 ? `${studentAvgScore}%` : '-'}</div>
                                <div className="text-[9px] text-slate-400">
                                  {studentQuizzesPassed > 0 ? `${studentQuizzesPassed} quiz(es) feito(s)` : 'Nenhum teste'}
                                </div>
                              </td>
                              <td className="p-3 text-right font-medium text-slate-600">
                                {lastAccessStr}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 font-medium italic">
                            Nenhum aluno afiliado ou cadastrado para exibição.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Platform footer terms / signatures */}
              <div className="pt-8 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400">
                <span>Relatório Gerado por Autenticação Ministerial via EAD Teclado do Zero</span>
                <span className="font-bold text-sky-600">TECLADO DO ZERO &bull; Louvor & Adoração</span>
              </div>
            </div>
          </div>

          {/* Dica / Modal Footer (No-Print) */}
          <div className="mt-4 text-center text-[11px] text-slate-500 no-print flex justify-center items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-sky-600" />
            <span>Dica: Ao abrir a tela de impressão, ative as opções de <strong>"Gráficos de segundo plano"</strong> para preservar os estilos visuais.</span>
          </div>

        </div>
      </div>
    </>
  );
};
