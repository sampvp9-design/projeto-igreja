import React, { useState } from 'react';
import { X, Calendar, Clock, Check, ShieldCheck } from 'lucide-react';
import { User } from '../types';

interface ApprovalDurationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (durationHours: number) => void;
  student: User | null;
}

interface Preset {
  label: string;
  hours: number;
  desc: string;
}

const PRESET_OPTIONS: Preset[] = [
  { label: '2 Horas', hours: 2, desc: 'Culto/Sessão' },
  { label: '12 Horas', hours: 12, desc: 'Meio Dia' },
  { label: '24 Horas', hours: 24, desc: '1 Dia Completo' },
  { label: '3 Dias', hours: 72, desc: 'Fim de Semana' },
  { label: '7 Dias', hours: 168, desc: '1 Semana' },
  { label: '15 Dias', hours: 360, desc: 'Quinzenal' },
  { label: '30 Dias', hours: 720, desc: '1 Mês (Padrão)' },
  { label: '90 Dias', hours: 2160, desc: 'Trimestral' },
  { label: '365 Dias', hours: 8760, desc: '1 Ano (Anual)' },
];

export const ApprovalDurationModal: React.FC<ApprovalDurationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  student,
}) => {
  const [selectedHours, setSelectedHours] = useState<number>(720); // 30 days default
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [customUnit, setCustomUnit] = useState<'hours' | 'days'>('days');
  const [customValue, setCustomValue] = useState<string>('30');

  if (!isOpen || !student) return null;

  const numericValue = Math.max(1, Math.min(10000, parseInt(customValue) || 1));
  const currentHours = isCustomMode
    ? (customUnit === 'days' ? numericValue * 24 : numericValue)
    : selectedHours;

  const expiresDate = new Date(Date.now() + currentHours * 60 * 60 * 1000);
  const formattedExpiration = expiresDate.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const displayDays = Math.floor(currentHours / 24);
  const displayRemainingHours = currentHours % 24;

  let durationSummaryText = '';
  if (currentHours < 24) {
    durationSummaryText = `${currentHours} hora${currentHours > 1 ? 's' : ''}`;
  } else if (displayRemainingHours === 0) {
    durationSummaryText = `${displayDays} dia${displayDays > 1 ? 's' : ''} (${currentHours}h)`;
  } else {
    durationSummaryText = `${displayDays}d e ${displayRemainingHours}h (${currentHours}h total)`;
  }

  const handleConfirm = () => {
    onConfirm(currentHours);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 relative overflow-hidden">
        
        {/* Fixed Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <img
              src={student.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={student.name}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border-2 border-amber-400 shrink-0"
            />
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                  Liberar Acesso
                </h3>
                <span className="px-2 py-0.5 bg-amber-100 text-amber-950 font-bold text-[10px] rounded-md border border-amber-300">
                  Defina o Tempo
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate max-w-[220px] sm:max-w-[300px]">
                {student.name} • {student.congregation || 'Membro'}
              </p>
            </div>
          </div>

          <button
            id="btn-close-duration-modal"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto custom-scrollbar">
          {/* Mandatory Selection Notice */}
          <div className="bg-amber-50 border border-amber-200/80 p-3 rounded-2xl text-xs text-amber-950 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Defina o tempo em <strong>Horas</strong> ou <strong>Dias</strong>. Após o prazo expirar, o aluno precisará de nova autorização para assistir às aulas.
            </p>
          </div>

          {/* Options Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span className="uppercase tracking-wider">Tempo de Validade:</span>
              <span className="text-amber-600 font-black text-xs sm:text-sm bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200">
                {durationSummaryText}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PRESET_OPTIONS.map((opt) => {
                const isSelected = !isCustomMode && selectedHours === opt.hours;
                return (
                  <button
                    key={opt.hours}
                    type="button"
                    id={`btn-preset-duration-${opt.hours}h`}
                    onClick={() => {
                      setIsCustomMode(false);
                      setSelectedHours(opt.hours);
                    }}
                    className={`p-2.5 sm:p-3 rounded-2xl border text-left transition-all relative ${
                      isSelected
                        ? 'bg-amber-50 border-amber-500 text-amber-950 font-bold shadow-sm ring-2 ring-amber-400/30'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-black">{opt.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">{opt.desc}</span>
                  </button>
                );
              })}

              {/* Custom Option Button */}
              <button
                type="button"
                id="btn-custom-duration-toggle"
                onClick={() => setIsCustomMode(true)}
                className={`p-2.5 sm:p-3 rounded-2xl border text-left transition-all ${
                  isCustomMode
                    ? 'bg-amber-50 border-amber-500 text-amber-950 font-bold shadow-sm ring-2 ring-amber-400/30'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-black">Personalizado</span>
                  {isCustomMode && <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                </div>
                <span className="text-[10px] text-slate-500 block mt-0.5">Horas / Dias</span>
              </button>
            </div>

            {/* Custom Input Field with Horas/Dias selector */}
            {isCustomMode && (
              <div className="mt-2 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 animate-in fade-in">
                <label className="text-xs font-bold text-slate-700 block">
                  Defina a quantidade e a unidade de tempo:
                </label>

                {/* Unit Switcher: Horas / Dias */}
                <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl">
                  <button
                    type="button"
                    id="btn-unit-hours"
                    onClick={() => setCustomUnit('hours')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      customUnit === 'hours'
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Em Horas
                  </button>
                  <button
                    type="button"
                    id="btn-unit-days"
                    onClick={() => setCustomUnit('days')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      customUnit === 'days'
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Em Dias
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="input-custom-duration-value"
                    type="number"
                    min="1"
                    max="10000"
                    value={customValue}
                    onChange={(e) => setCustomValue(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    placeholder={customUnit === 'hours' ? 'Ex: 6 (horas)' : 'Ex: 30 (dias)'}
                  />
                  <span className="text-xs font-extrabold text-slate-700 shrink-0 px-2 py-1 bg-slate-200 rounded-lg">
                    {customUnit === 'hours' ? 'Horas' : 'Dias'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Expiration Preview Card */}
          <div className="bg-slate-900 text-white p-3.5 sm:p-4 rounded-2xl space-y-1 border border-slate-800 shadow-inner">
            <div className="flex items-center gap-2 text-amber-400 text-[11px] font-bold uppercase tracking-wider">
              <Calendar className="w-3.5 h-3.5" />
              <span>Vencimento do Acesso:</span>
            </div>
            <p className="text-sm sm:text-base font-black text-amber-300">
              {formattedExpiration}
            </p>
            <p className="text-[10px] sm:text-[11px] text-slate-400">
              Após esta data/hora ({formattedExpiration}), o acesso expira automaticamente.
            </p>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-2.5 shrink-0">
          <button
            id="btn-cancel-duration-modal"
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors"
          >
            Cancelar
          </button>
          <button
            id="btn-confirm-duration-modal"
            type="button"
            onClick={handleConfirm}
            className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4 text-slate-950" />
            <span>Confirmar Liberação ({durationSummaryText})</span>
          </button>
        </div>

      </div>
    </div>
  );
};
