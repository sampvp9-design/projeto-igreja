import React, { useState } from 'react';
import { User } from '../types';
import { Piano, Sparkles, Lock, UserPlus, LogIn, AlertCircle } from 'lucide-react';

interface AuthScreenProps {
  users: User[];
  onSelectUser: (user: User) => void;
  onRegisterUser: (name: string, password: string, congregation?: string, phone?: string) => void;
  initialMode?: 'login' | 'register';
  onBackToLanding?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ users, onSelectUser, onRegisterUser, initialMode = 'register', onBackToLanding }) => {
  const [authMode, setAuthMode] = useState<'register' | 'login'>(initialMode);
  
  // Registration fields
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCongregation, setRegCongregation] = useState('Sede Principal');
  
  // Login fields
  const [loginName, setLoginName] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    
    if (!regName.trim()) {
      setErrorMessage('Por favor, informe seu nome completo.');
      return;
    }
    if (!regPhone.trim() || regPhone.trim().length < 8) {
      setErrorMessage('Por favor, informe seu telefone/WhatsApp com DDD (obrigatório).');
      return;
    }
    if (!regPassword.trim() || regPassword.length < 3) {
      setErrorMessage('Crie uma senha com pelo menos 3 caracteres.');
      return;
    }

    const trimmedName = regName.trim();
    const generatedEmail = `${trimmedName.toLowerCase().replace(/\s+/g, '.')}@igreja.com`;
    const duplicateExists = users.some(
      u =>
        u.name.trim().toLowerCase() === trimmedName.toLowerCase() ||
        u.email.trim().toLowerCase() === generatedEmail
    );
    if (duplicateExists) {
      setErrorMessage('Já existe uma conta com este nome. Faça login ou escolha outro nome.');
      return;
    }

    onRegisterUser(trimmedName, regPassword.trim(), regCongregation.trim(), regPhone.trim());
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!loginName.trim()) {
      setErrorMessage('Por favor, informe seu nome ou email para entrar.');
      return;
    }

    if (!loginPassword) {
      setErrorMessage('Por favor, informe sua senha de acesso.');
      return;
    }

    const searchStr = loginName.trim().toLowerCase();
    const found = users.find(u => 
      u.name.trim().toLowerCase() === searchStr || 
      u.email.trim().toLowerCase() === searchStr
    );

    if (found) {
      if (found.password && found.password !== loginPassword) {
        setErrorMessage('Senha incorreta. Verifique sua senha e tente novamente.');
        return;
      }
      onSelectUser(found);
    } else {
      setErrorMessage(`Usuário "${loginName}" não encontrado. Verifique os dados ou crie uma nova conta na aba "Criar Nova Conta".`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-sky-100/70 text-slate-900 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Soft Sky-Blue Light Accents */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,0.12),transparent_50%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(56,189,248,0.12),transparent_50%)] pointer-events-none" />

      <div className="max-w-2xl w-full space-y-6 relative z-10 my-8">
        {/* Logo & Platform Intro Header */}
        <div className="text-center space-y-3 relative">
          {onBackToLanding && (
            <button
              onClick={onBackToLanding}
              className="static sm:absolute sm:left-0 sm:top-0 text-xs font-bold text-sky-900 hover:text-sky-700 bg-white border border-sky-200 hover:bg-sky-50 px-3 py-1.5 rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-xs mb-2 sm:mb-0 cursor-pointer"
            >
              &larr; Voltar ao Início
            </button>
          )}
          <div className="inline-flex p-3.5 sm:p-4 bg-gradient-to-tr from-sky-600 to-sky-500 text-white rounded-2xl shadow-lg shadow-sky-200 mb-1">
            <Piano className="w-8 h-8 sm:w-10 sm:h-10" />
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900 leading-tight break-words">
            TECLADO DO ZERO <span className="text-sky-600">EAD</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed px-2 font-medium">
            A plataforma de ensino de teclado para membros da igreja tocarem no louvor com unção e técnica.
          </p>
        </div>

        {/* Auth Box */}
        <div className="bg-white/95 backdrop-blur-xl border border-sky-200 rounded-3xl p-4 sm:p-8 shadow-xl shadow-sky-100/80 space-y-5 sm:space-y-6">
          {/* Main Toggle: Criar Conta vs Entrar */}
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1.5 bg-sky-50 rounded-2xl border border-sky-100 text-xs sm:text-sm font-bold">
            <button
              id="tab-mode-register"
              onClick={() => { setAuthMode('register'); setErrorMessage(''); }}
              className={`py-2.5 sm:py-3 px-2 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                authMode === 'register'
                  ? 'bg-sky-600 text-white shadow-md font-extrabold'
                  : 'text-slate-600 hover:text-sky-900 hover:bg-white/70'
              }`}
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span className="text-center leading-tight">
                <span className="hidden sm:inline">Criar Nova Conta (Aluno)</span>
                <span className="sm:hidden">Criar Conta</span>
              </span>
            </button>

            <button
              id="tab-mode-login"
              onClick={() => { setAuthMode('login'); setErrorMessage(''); }}
              className={`py-2.5 sm:py-3 px-2 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                authMode === 'login'
                  ? 'bg-sky-600 text-white shadow-md font-extrabold'
                  : 'text-slate-600 hover:text-sky-900 hover:bg-white/70'
              }`}
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span className="text-center leading-tight">
                <span className="hidden sm:inline">Entrar na Minha Conta</span>
                <span className="sm:hidden">Entrar</span>
              </span>
            </button>
          </div>

          {/* Error Feedback */}
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 flex items-start gap-2.5 animate-in fade-in font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <p>{errorMessage}</p>
            </div>
          )}

          {/* REGISTER FORM */}
          {authMode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4 animate-in fade-in">
              <div className="bg-sky-50 border border-sky-200 p-3.5 rounded-2xl text-xs text-sky-950 space-y-1">
                <p className="font-bold flex items-center gap-1.5 text-sky-700">
                  <Sparkles className="w-4 h-4 text-sky-600" /> Cadastro Simplificado
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Informe apenas seu <strong>Nome</strong> e crie uma <strong>Senha</strong>. Sua conta será criada automaticamente com a função de <strong className="text-sky-700">Aluno</strong>. O Admin/Pastor poderá ajustar sua função se necessário.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Seu Nome Completo: <span className="text-sky-600">*</span>
                  </label>
                  <input
                    id="input-reg-name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Ex: Lucas Silva"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Telefone / WhatsApp: <span className="text-sky-600">* (Obrigatório)</span>
                  </label>
                  <input
                    id="input-reg-phone"
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Crie uma Senha: <span className="text-sky-600">*</span>
                  </label>
                  <input
                    id="input-reg-password"
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Sua senha secreta"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sua Congregação / Igreja (Opcional):
                  </label>
                  <input
                    id="input-reg-congregation"
                    type="text"
                    value={regCongregation}
                    onChange={(e) => setRegCongregation(e.target.value)}
                    placeholder="Ex: Sede Principal ou Congregação Esperança"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  />
                </div>
              </div>

              <button
                id="btn-register-submit"
                type="submit"
                className="w-full py-3.5 bg-sky-600 hover:bg-sky-500 text-white font-black text-xs sm:text-sm rounded-2xl shadow-lg shadow-sky-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Criar Conta de Aluno e Acessar</span>
              </button>
            </form>
          )}

          {/* LOGIN FORM */}
          {authMode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4 animate-in fade-in">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Seu Nome ou Email:
                  </label>
                  <input
                    id="input-login-name"
                    type="text"
                    required
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder="Ex: Seu nome ou email"
                    className="w-full min-h-[44px] px-4 py-3 leading-normal bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sua Senha:
                  </label>
                  <input
                    id="input-login-password"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Sua senha de acesso"
                    className="w-full min-h-[44px] px-4 py-3 leading-normal bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  />
                </div>
              </div>

              <button
                id="btn-login-submit"
                type="submit"
                className="w-full py-3.5 bg-sky-600 hover:bg-sky-500 text-white font-black text-xs sm:text-sm rounded-2xl shadow-lg shadow-sky-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar na Minha Conta</span>
              </button>
            </form>
          )}

          {/* Secure System Footer */}
          <div className="pt-2 text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-sky-600" />
            <span>Acesso Seguro Integrado ao Banco de Dados Firestore</span>
          </div>
        </div>
      </div>
    </div>
  );
};
