import React, { useState } from 'react';
import { User } from '../types';
import { Phone, ShieldAlert, Check } from 'lucide-react';

interface PhoneRequiredModalProps {
  currentUser: User;
  isOpen: boolean;
  onSavePhone: (phone: string) => void;
}

export const PhoneRequiredModal: React.FC<PhoneRequiredModalProps> = ({
  currentUser,
  isOpen,
  onSavePhone
}) => {
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.length < 8) {
      setError('Por favor, insira um número de telefone/WhatsApp válido com DDD.');
      return;
    }

    onSavePhone(cleanPhone);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-sky-200 overflow-hidden">
        {/* Top Banner Header */}
        <div className="p-6 bg-gradient-to-r from-sky-600 via-sky-500 to-sky-600 text-white text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-white/20 backdrop-blur-sm border border-white/40 flex items-center justify-center text-white shadow-md">
            <Phone className="w-7 h-7" />
          </div>
          <h3 className="font-extrabold text-lg sm:text-xl">Atualização Obrigatória de Cadastro</h3>
          <p className="text-xs font-medium text-sky-100 max-w-xs mx-auto">
            Para continuar utilizando a plataforma, informe seu número de telefone/WhatsApp.
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-sky-50 border border-sky-200 rounded-2xl text-xs text-slate-900 flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold">Aviso de Segurança:</strong>
              <p className="mt-0.5 text-slate-700">
                O seu número de WhatsApp é necessário para comunicação oficial com a coordenação e avisos de liberação de acessos.
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 font-bold text-xs rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <Phone className="w-4 h-4 text-sky-600" />
              <span>Número de Telefone / WhatsApp *</span>
            </label>
            <input
              type="tel"
              required
              autoFocus
              placeholder="(11) 99999-9999"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">Exemplo: (11) 98765-4321</p>
          </div>

          <button
            type="submit"
            id="btn-save-mandatory-phone"
            className="w-full py-3.5 px-4 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm rounded-2xl shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Check className="w-5 h-5" />
            <span>Salvar Telefone e Continuar</span>
          </button>
        </form>
      </div>
    </div>
  );
};
