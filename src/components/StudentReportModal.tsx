import React, { useState } from 'react';
import { User, CourseModule } from '../types';
import { X, CheckCircle2, Award, BookOpen, KeyRound, Clock, UserCheck } from 'lucide-react';
import { CertificateModal } from './CertificateModal';

interface StudentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: User | null;
  modules: CourseModule[];
}

export const StudentReportModal: React.FC<StudentReportModalProps> = ({
  isOpen,
  onClose,
  student,
  modules
}) => {
  const [isCertOpen, setIsCertOpen] = useState(false);

  if (!isOpen || !student) return null;

  const allLessons = (modules || []).flatMap(m => m?.lessons || []);
  const progress = student.progress || {};

  let totalScore = 0;
  let scoredCount = 0;
  let completedCount = 0;

  allLessons.forEach(les => {
    if (!les?.id) return;
    const prog = progress[les.id];
    if (prog?.quizPassed) {
      completedCount++;
      totalScore += prog.quizScore || 0;
      scoredCount++;
    }
  });

  const avgScore = scoredCount > 0 ? Math.round(totalScore / scoredCount) : 0;
  const isPastorCodeActive = Boolean(student.activeCodeUntil && new Date(student.activeCodeUntil) > new Date());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
        <button
          id="btn-close-report-modal"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Profile */}
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <img
            src={student.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
            alt={student.name}
            className="w-16 h-16 rounded-full object-cover border-2 border-amber-400 shrink-0"
          />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-extrabold text-slate-900">{student.name}</h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase border ${
                isPastorCodeActive ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-amber-100 text-amber-800 border-amber-300'
              }`}>
                {isPastorCodeActive ? 'Acesso Ativo' : 'Acesso Pendente'}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">{student.congregation} • {student.churchRole}</p>
            <p className="text-xs text-slate-400 mt-0.5">Email: {student.email} • Aluno desde: {student.joinedAt || '2026'}</p>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-6">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-center">
            <p className="text-xs font-semibold text-slate-500">Aulas Concluídas</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{completedCount} / {allLessons.length}</p>
          </div>

          <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-center">
            <p className="text-xs font-semibold text-amber-800">Média Geral nos Quizzes</p>
            <p className="text-2xl font-black text-amber-900 mt-1">{avgScore}%</p>
          </div>

          <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200 text-center">
            <p className="text-xs font-semibold text-emerald-800">Status de Acesso</p>
            <p className="text-xs font-bold text-emerald-900 mt-2">
              {isPastorCodeActive ? `Ativo até ${new Date(student.activeCodeUntil!).toLocaleDateString('pt-BR')}` : 'Pendente de Liberação'}
            </p>
          </div>
        </div>

        {/* Certificate Completion Badge if 100% */}
        {completedCount === allLessons.length && allLessons.length > 0 && (
          <div className="mb-6 p-4 bg-gradient-to-r from-amber-500 to-amber-400 rounded-2xl text-slate-950 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-slate-950 text-amber-400 rounded-xl shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm">Certificado Liberado (100% Concluído)</h4>
                <p className="text-xs text-slate-900 font-medium">Este aluno concluiu a grade completa e possui certificado válido.</p>
              </div>
            </div>
            <button
              id="btn-report-view-certificate"
              onClick={() => setIsCertOpen(true)}
              className="w-full sm:w-auto px-4 py-2 bg-slate-950 hover:bg-slate-900 text-amber-400 font-black text-xs rounded-xl transition-transform active:scale-95 shrink-0 flex items-center justify-center gap-1.5"
            >
              <Award className="w-4 h-4" />
              <span>Ver Certificado PDF</span>
            </button>
          </div>
        )}

        {/* Detailed Lesson Breakdown */}
        <div className="space-y-4">
          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-600" /> Relatório Detalhado por Aula
          </h4>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
            {allLessons.map((les) => {
              const prog = progress[les.id];
              const isDone = prog?.quizPassed;

              return (
                <div key={les.id} className="p-3.5 bg-white flex items-center justify-between text-xs gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-slate-300 shrink-0" />
                    )}
                    <span className="font-semibold text-slate-800 truncate">{les.title}</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      prog?.watchedVideo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {prog?.watchedVideo ? 'Vídeo OK' : 'Pendente'}
                    </span>

                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      prog?.quizPassed ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-500'
                    }`}>
                      Quiz: {prog?.quizPassed ? `${prog.quizScore}%` : 'Não feito'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Certificate Modal */}
      <CertificateModal
        isOpen={isCertOpen}
        onClose={() => setIsCertOpen(false)}
        student={student}
        modules={modules}
      />
    </div>
  );
};
