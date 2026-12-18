import React, { useState } from 'react';
import { User, AdConfig, OfferingRecord } from '../types';
import { HeartHandshake, CheckCircle2, Copy, Sparkles, KeyRound, AlertCircle, Clock, ShieldCheck, X, DollarSign, Send } from 'lucide-react';

interface OfferingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  adConfig: AdConfig;
  pastorCodeValid: boolean;
  onSubmitOffering: (amountReais: number, note: string) => Promise<void>;
  onOpenCodeModal: () => void;
}

export const OfferingModal: React.FC<OfferingModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  adConfig,
  pastorCodeValid,
  onSubmitOffering,
  onOpenCodeModal
}) => {
  const [offerAmount, setOfferAmount] = useState<number>(1.00);
  const [note, setNote] = useState<string>('');
  const [copiedPix, setCopiedPix] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  // Calculate days based on rule set by Admin
  const centsRule = adConfig.centsPerAdFreeDay || 10; // Default 10 cents = 1 day
  const calculateDays = (reais: number) => {
    if (!reais || reais <= 0) return 0;
    const totalCents = Math.round(reais * 100);
    return Math.floor(totalCents / centsRule);
  };

  const adFreeDaysCalculated = calculateDays(offerAmount);

  // Check user ad-free status
  const now = new Date();
  const adFreeUntilDate = currentUser.adFreeUntil ? new Date(currentUser.adFreeUntil) : null;
  const isAdFreeViaOffering = adFreeUntilDate && adFreeUntilDate > now;
  const daysRemainingOffering = isAdFreeViaOffering
    ? Math.ceil((adFreeUntilDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  const handleCopyPix = () => {
    if (adConfig.pixKey) {
      navigator.clipboard.writeText(adConfig.pixKey);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2500);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (offerAmount <= 0) return;

    setIsSubmitting(true);
    setFeedbackSuccess(null);
    try {
      await onSubmitOffering(offerAmount, note);
      setFeedbackSuccess(`Sua oferta de R$ ${offerAmount.toFixed(2)} foi registrada com sucesso! ${adFreeDaysCalculated} dias sem anúncios foram concedidos/solicitados.`);
      setNote('');
    } catch (err) {
      console.error('Erro ao enviar oferta:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-3 sm:p-6 animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl border border-sky-200 shadow-2xl overflow-hidden my-auto flex flex-col">
        
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-sky-600 to-sky-500 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 text-white flex items-center justify-center font-bold shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight text-white">
                Oferta & Isenção de Anúncios
              </h2>
              <p className="text-xs font-medium text-sky-100">
                Apoie o EAD Teclado do Zero e estude sem interrupções
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-white hover:bg-white/20 rounded-full transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto max-h-[80vh]">
          
          {/* Current Ad Status Card */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">Seu Status Atual de Anúncios:</span>
              <span className="text-xs font-extrabold text-slate-800">Cursos Gratuitos</span>
            </div>

            {pastorCodeValid ? (
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-bold">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-extrabold text-emerald-900">100% Isento via Código do Pastor!</p>
                  <p className="text-[11px] font-medium text-emerald-800">Sua conta já não exibe nenhum anúncio em nenhuma aula.</p>
                </div>
              </div>
            ) : isAdFreeViaOffering ? (
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-sky-50 text-sky-900 border border-sky-200 text-xs font-bold">
                <Sparkles className="w-5 h-5 text-sky-600 shrink-0" />
                <div>
                  <p className="font-extrabold text-sky-900">Isento via Oferta ({daysRemainingOffering} dia{daysRemainingOffering > 1 ? 's' : ''} restante{daysRemainingOffering > 1 ? 's' : ''})!</p>
                  <p className="text-[11px] font-medium text-sky-800">
                    Acesso sem anúncios válido até {adFreeUntilDate?.toLocaleDateString('pt-BR')}.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white text-slate-800 border border-slate-200 text-xs font-bold">
                <AlertCircle className="w-5 h-5 text-sky-600 shrink-0" />
                <div>
                  <p className="font-extrabold text-slate-900">Exibindo Anúncios em Aulas Gratuitas</p>
                  <p className="text-[11px] font-medium text-slate-600">
                    Insira o código do seu pastor ou faça uma oferta para isentar anúncios.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Admin Rule Banner */}
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-2 text-xs">
            <h3 className="font-extrabold text-sky-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky-600" />
              <span>Regra de Isenção por Oferta (Definida pela Coordenação):</span>
            </h3>
            <p className="text-slate-700 font-semibold leading-relaxed">
              Cada <strong className="text-sky-700 underline">R$ {(centsRule / 100).toFixed(2).replace('.', ',')}</strong> ofertados garantem <strong className="text-sky-700">1 dia inteiro sem propagandas</strong> em todos os cursos gratuitos!
            </p>
            <p className="text-[11px] text-slate-600">
              * Cursos pagos nunca possuem propagandas.
            </p>
          </div>

          {/* Interactive Calculator */}
          <div className="space-y-4 p-5 bg-sky-50 text-slate-900 rounded-2xl border border-sky-200">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Escolha um valor sugerido:
              </label>
              <div className="flex flex-wrap gap-2">
                {[0.50, 1.00, 2.00, 5.00, 10.00, 20.00].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setOfferAmount(val)}
                    className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer flex-1 text-center min-w-[70px] ${
                      offerAmount === val
                        ? 'bg-sky-600 text-white border-sky-600 font-black shadow-xs'
                        : 'bg-white hover:bg-sky-100 text-slate-700 border-sky-200'
                    }`}
                  >
                    R$ {val.toFixed(2).replace('.', ',')}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Ou digite outro valor que deseja ofertar:
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs font-bold text-sky-600">R$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0,00"
                  value={offerAmount || ''}
                  onChange={(e) => setOfferAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white text-slate-900 font-extrabold text-sm pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <p className="text-[10px] text-slate-500 font-medium">Você pode digitar qualquer quantia (ex: 2,50 ou 15,00) que o sistema calculará proporcionalmente.</p>
            </div>

            <div className="p-3 bg-white rounded-xl border border-sky-200 flex items-center justify-between text-xs font-extrabold text-sky-900">
              <span>Resultado da Isenção:</span>
              <span className="text-sm text-sky-700 bg-sky-50 px-3 py-1 rounded-lg border border-sky-200">
                +{adFreeDaysCalculated} Dia{adFreeDaysCalculated !== 1 ? 's' : ''} Sem Propaganda
              </span>
            </div>
          </div>

          {/* Pix Key Display */}
          {adConfig.pixKey && (
            <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                Chave Pix para Oferta:
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={adConfig.pixKey}
                  className="flex-1 bg-white text-slate-800 font-mono text-xs font-bold px-3 py-2 rounded-xl border border-slate-300 select-all"
                />
                <button
                  type="button"
                  onClick={handleCopyPix}
                  className="px-3 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copiedPix ? <CheckCircle2 className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedPix ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Submit Offering Form */}
          <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-slate-200">
            <label className="text-xs font-extrabold text-slate-900 block">
              Registrar Notificação de Oferta ao Admin:
            </label>

            <div>
              <input
                type="text"
                placeholder="Observação ou ID do Comprovante (opcional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full bg-white text-slate-800 font-medium text-xs px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {feedbackSuccess && (
              <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-300 text-xs font-bold rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{feedbackSuccess}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Fechar
              </button>

              <button
                type="submit"
                disabled={isSubmitting || offerAmount <= 0}
                className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Enviando...' : 'Confirmar Oferta'}</span>
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  );
};
