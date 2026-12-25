import React, { useEffect, useState } from 'react';
import { User, CourseModule } from '../types';
import { X, Printer, Award, ShieldCheck, Sparkles, Share2, Church, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';
import { getPublishedLessons } from '../utils/lessonStatus';

interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  student?: User | null;
  modules?: CourseModule[];
  pastorName?: string;
  milestoneLessonTitle?: string;
  completedLessonsOverride?: number;
  courseTitleOverride?: string;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  isOpen,
  onClose,
  student,
  modules = [],
  pastorName,
  milestoneLessonTitle,
  completedLessonsOverride,
  courseTitleOverride
}) => {
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    if (isOpen && student) {
      // Fire celebratory confetti when certificate opens!
      try {
        const count = 200;
        const defaults = { origin: { y: 0.7 } };

        const fire = (particleRatio: number, opts: confetti.Options) => {
          confetti({
            ...defaults,
            ...opts,
            particleCount: Math.floor(count * particleRatio)
          });
        };

        fire(0.25, { spread: 26, startVelocity: 55, colors: ['#0284c7', '#0ea5e9', '#38bdf8'] });
        fire(0.2, { spread: 60, colors: ['#0369a1', '#075985', '#7dd3fc'] });
        fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
        fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
        fire(0.1, { spread: 120, startVelocity: 45 });
      } catch (e) {
        console.error('Confetti error:', e);
      }
    }
  }, [isOpen, student]);

  if (!isOpen || !student) return null;

  const issueDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const studentIdSafe = student?.id || 'TZ0000';
  const authCode = `TZ-${new Date().getFullYear()}-${studentIdSafe.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}-100`;

  const totalLessons = (modules || []).reduce(
    (acc, m) =>
      acc +
      getPublishedLessons(m?.lessons || []).length +
      ((m?.subModules || []).reduce((sAcc, sm) => sAcc + getPublishedLessons(sm?.lessons || []).length, 0)),
    0
  );
  const displayLessonCount = typeof completedLessonsOverride === 'number' && completedLessonsOverride > 0
    ? completedLessonsOverride
    : totalLessons;
  const displayCourseTitle = courseTitleOverride?.trim() || 'TECLADO DO ZERO — MÚSICO NO ALTAR';

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Meu Certificado - TECLADO DO ZERO',
          text: `Concluí 100% do curso Teclado do Zero e emiti meu Certificado de Músico no Louvor!`,
          url: window.location.href
        });
      } catch {
        // User cancelled share
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 3000);
    }
  };

  return (
    <>
      {/* Print-specific style block */}
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 0;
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
          #certificate-print-area, #certificate-print-area * {
            visibility: visible !important;
          }
          #certificate-print-area {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            margin: 0 !important;
            padding: 24px !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            z-index: 999999 !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            page-break-after: always;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
        <div className="bg-white rounded-3xl max-w-5xl w-full p-4 sm:p-6 text-slate-900 shadow-2xl border border-sky-200 relative my-auto max-h-[95vh] flex flex-col">
          {/* Top Bar Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-sky-100 no-print">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-sky-100 text-sky-700 rounded-xl border border-sky-200">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900">Certificado de Conclusão de Curso</h3>
                <p className="text-xs text-slate-500">Parabéns por atingir 100% de aproveitamento na plataforma!</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="btn-print-certificate"
                onClick={handlePrint}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-black text-xs rounded-xl shadow-md transition-transform active:scale-95 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4" />
                <span>Baixar PDF / Imprimir</span>
              </button>

              <button
                id="btn-share-certificate"
                onClick={handleShare}
                className="px-3.5 py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 border border-sky-200 whitespace-nowrap shrink-0"
                title="Compartilhar Conquista"
              >
                {linkCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                <span className="hidden sm:inline">{linkCopied ? 'Link copiado!' : 'Compartilhar'}</span>
              </button>

              <button
                id="btn-close-certificate-modal"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Certificate Display / Printable Area */}
          <HorizontalScrollContainer
            ariaLabel="Pré-visualização horizontal do certificado"
            scrollClassName="p-1"
            barContainerClassName="no-print"
          >
            <div
              id="certificate-print-area"
              className="bg-white text-slate-900 rounded-2xl p-6 sm:p-10 border-8 border-double border-sky-600/90 shadow-xl relative min-w-[700px] sm:min-w-[800px] flex flex-col justify-between select-none mx-auto aspect-[1.414/1] max-w-[900px] text-center"
              style={{
                backgroundImage: `radial-gradient(circle at 50% 50%, rgba(14, 165, 233, 0.06) 0%, rgba(255, 255, 255, 1) 100%)`
              }}
            >
              {/* Ornate Sky-Blue Corners */}
              <div className="absolute top-3 left-3 w-8 h-8 border-t-2 border-l-2 border-sky-600 pointer-events-none" />
              <div className="absolute top-3 right-3 w-8 h-8 border-t-2 border-r-2 border-sky-600 pointer-events-none" />
              <div className="absolute bottom-3 left-3 w-8 h-8 border-b-2 border-l-2 border-sky-600 pointer-events-none" />
              <div className="absolute bottom-3 right-3 w-8 h-8 border-b-2 border-r-2 border-sky-600 pointer-events-none" />

              {/* Watermark Logo background */}
              <div className="absolute inset-0 flex items-center justify-center opacity-[0.04] pointer-events-none">
                <Church className="w-96 h-96 text-sky-900" />
              </div>

              {/* Header */}
              <div className="relative z-10 space-y-2">
                <div className="flex items-center justify-center gap-2 text-sky-700 font-extrabold text-xs uppercase tracking-widest">
                  <Sparkles className="w-4 h-4 text-sky-600" />
                  <span>Escola de Louvor & Teoria Musical</span>
                  <Sparkles className="w-4 h-4 text-sky-600" />
                </div>

                <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900 uppercase font-serif">
                  TECLADO DO ZERO
                </h1>

                <div className="w-32 h-1 bg-gradient-to-r from-transparent via-sky-500 to-transparent mx-auto my-2" />

                <h2 className="text-xl sm:text-2xl font-bold text-sky-800 tracking-wider font-serif uppercase">
                  CERTIFICADO DE CONCLUSÃO
                </h2>
              </div>

              {/* Body Text */}
              <div className="relative z-10 my-4 space-y-4 px-4 sm:px-12 text-slate-700 text-xs sm:text-sm leading-relaxed">
                <p className="italic text-slate-600">
                  Certificamos para os devidos fins de ministério e capacitação técnica que
                </p>

                <div className="py-2 border-b-2 border-sky-500/40 inline-block px-8 min-w-[280px]">
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-wide font-serif">
                    {student.name}
                  </h3>
                </div>

                <p className="text-slate-700 font-medium max-w-2xl mx-auto">
                  {milestoneLessonTitle ? (
                    <>
                      membro da congregação <strong className="text-slate-900">{student.congregation || 'Igreja Local'}</strong>, concluiu com aproveitamento todas as <strong>{displayLessonCount}</strong> aulas obrigatórias até o marco <strong>“{milestoneLessonTitle}”</strong> do curso
                    </>
                  ) : (
                    <>
                      membro da congregação <strong className="text-slate-900">{student.congregation || 'Igreja Local'}</strong>, concluiu com aproveitamento de <strong>100%</strong> a grade curricular completa do curso
                    </>
                  )}
                </p>

                <div className="bg-sky-50/90 border border-sky-200 rounded-xl p-3 max-w-xl mx-auto">
                  <h4 className="font-extrabold text-sm sm:text-base text-sky-900 font-serif">
                    {displayCourseTitle}
                  </h4>
                  <p className="text-[11px] text-sky-800 mt-0.5">
                    Carga Horária Total: <strong>60 Horas</strong> • {modules.length} Módulos • {displayLessonCount} Aulas Práticas & Quizzes de Avaliação
                  </p>
                </div>

                <p className="text-[11px] sm:text-xs text-slate-500 italic">
                  Estando devidamente apto(a) para atuar no ministério de louvor da igreja com técnica musical, unção e conhecimento teórico.
                </p>
              </div>

              {/* Footer Signatures & Seal */}
              <div className="relative z-10 grid grid-cols-3 items-end gap-4 pt-4 border-t border-slate-200 text-slate-800 text-[10px] sm:text-xs">
                {/* Director Signature */}
                <div className="text-center space-y-1">
                  <div className="h-8 border-b border-slate-400 max-w-[140px] sm:max-w-[180px] mx-auto flex items-end justify-center">
                    <span className="font-serif italic text-slate-700 text-xs sm:text-sm font-bold">
                      Pr. Samuel Oliveira
                    </span>
                  </div>
                  <p className="font-bold text-slate-900 text-[10px] sm:text-xs">Coordenação Pedagógica</p>
                  <p className="text-[9px] text-slate-500">Escola Teclado do Zero</p>
                </div>

                {/* Sky-Blue Seal Emblem */}
                <div className="flex flex-col items-center justify-center">
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-sky-700 via-sky-500 to-sky-300 p-1 shadow-lg flex items-center justify-center text-white border-2 border-white">
                    <div className="w-full h-full rounded-full border border-dashed border-white/60 flex flex-col items-center justify-center p-1 text-center bg-sky-600">
                      <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                      <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-tighter leading-tight mt-0.5 text-white">
                        ALUNO APROVADO 100%
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] font-bold text-sky-800 mt-1">CÓDIGO: {authCode}</span>
                </div>

                {/* Pastor Signature */}
                <div className="text-center space-y-1">
                  <div className="h-8 border-b border-slate-400 max-w-[140px] sm:max-w-[180px] mx-auto flex items-end justify-center">
                    <span className="font-serif italic text-slate-700 text-xs sm:text-sm font-bold">
                      {pastorName || 'Liderança Pastoral'}
                    </span>
                  </div>
                  <p className="font-bold text-slate-900 text-[10px] sm:text-xs">
                    {pastorName ? 'Pastor Local' : 'Ministério de Louvor'}
                  </p>
                  <p className="text-[9px] text-slate-500">
                    Emitido em: {issueDate}
                  </p>
                </div>
              </div>
            </div>
          </HorizontalScrollContainer>

          {/* Modal Footer Tip */}
          <div className="mt-4 pt-3 border-t border-sky-100 text-center text-xs text-slate-500 no-print flex flex-col sm:flex-row items-center justify-between gap-2">
            <span className="text-slate-600">
              Dica: Ao clicar em <strong className="text-slate-900">Baixar PDF / Imprimir</strong>, selecione a opção "Salvar como PDF" no seu navegador.
            </span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-lg text-xs font-bold transition-colors border border-sky-200 whitespace-nowrap shrink-0"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
