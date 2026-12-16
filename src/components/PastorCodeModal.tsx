import React from 'react';
import { KeyRound, CheckCircle2, Clock, ShieldCheck, X } from 'lucide-react';

interface PastorCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onValidateCode: (code: string) => Promise<{ success: boolean; message: string; pastorName?: string }>;
  currentStatus: { isValid: boolean; expiresAt?: string };
}

export const PastorCodeModal: React.FC<PastorCodeModalProps> = ({
  isOpen,
  onClose,
  currentStatus
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative overflow-hidden">
        {/* Decorative corner glow */}
        <div className={`absolute top-0 right-0 w-32 h-32 -mr-16 -mt-16 rounded-full opacity-10 pointer-events-none ${
          currentStatus.isValid ? 'bg-emerald-500' : 'bg-amber-500'
        }`} />

        <button
          id="btn-close-code-modal"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6 relative z-10">
          <div className={`p-3 rounded-2xl border ${
            currentStatus.isValid 
              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' 
              : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
          }`}>
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Acesso à Plataforma</h3>
            <p className="text-xs text-slate-500">Status de liberação do curso de teclado</p>
          </div>
        </div>

        {/* Content Section based on Approval */}
        <div className="space-y-5 relative z-10 text-center py-4">
          {currentStatus.isValid ? (
            <div className="space-y-4">
              <div className="inline-flex p-4 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100">
                <CheckCircle2 className="w-12 h-12 animate-bounce" />
              </div>
              <div className="space-y-2">
                <h4 className="text-lg font-black text-emerald-950">Seu Acesso está Liberado!</h4>
                <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                  Sua conta foi aprovada pelo pastor da sua congregação. Você tem acesso completo e permanente a todas as videoaulas, quizzes, teclado prático e materiais de apoio em PDF.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="inline-flex p-4 bg-amber-50 text-amber-600 rounded-full border border-amber-100">
                <Clock className="w-12 h-12" />
              </div>
              <div className="space-y-2">
                <h4 className="text-lg font-black text-amber-950">Acesso Pendente de Liberação</h4>
                <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                  O acesso à plataforma de estudos é liberado diretamente pelo pastor responsável pela sua congregação ou pela coordenação de música.
                </p>
                <div className="p-3 bg-amber-50/50 border border-amber-200/50 rounded-2xl text-[11px] text-amber-900 font-medium text-left mt-3">
                  💡 <strong>Como funciona?</strong> Seu pastor pode aprovar o seu cadastro no painel pastoral <strong>a qualquer momento</strong>. Assim que ele clicar em aprovar, o curso será desbloqueado instantaneamente!
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center pt-4 border-t border-slate-100 mt-6">
          <button
            id="btn-close-code-modal-footer"
            type="button"
            onClick={onClose}
            className={`w-full py-2.5 text-xs font-bold rounded-xl transition-all shadow-xs ${
              currentStatus.isValid
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-white'
            }`}
          >
            {currentStatus.isValid ? 'Entendido, Bons Estudos!' : 'Fechar e Aguardar'}
          </button>
        </div>
      </div>
    </div>
  );
};
