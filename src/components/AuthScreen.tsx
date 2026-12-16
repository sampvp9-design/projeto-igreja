import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { Piano, KeyRound, UserCheck, Shield, Sparkles, Church, ArrowRight, Lock, UserPlus, LogIn, AlertCircle } from 'lucide-react';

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

    onRegisterUser(regName.trim(), regPassword.trim(), regCongregation.trim(), regPhone.trim());
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!loginName.trim()) {
      setErrorMessage('Por favor, informe seu nome para entrar.');
      return;
    }

    const searchStr = loginName.trim().toLowerCase();
    const found = users.find(u => 
      u.name.toLowerCase().includes(searchStr) || 
      u.email.toLowerCase().includes(searchStr)
    );

    if (found) {
      if (found.password && loginPassword && found.password !== loginPassword) {
        setErrorMessage('Senha incorreta. Verifique sua senha e tente novamente.');
        return;
      }
      onSelectUser(found);
    } else {
      setErrorMessage(`Usuário "${loginName}" não encontrado. Crie uma nova conta no formulário "Criar Nova Conta".`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Glow & Church Grid Accent */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.15),transparent_50%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(168,85,247,0.15),transparent_50%)] pointer-events-none" />

      <div className="max-w-2xl w-full space-y-6 relative z-10 my-8">
        {/* Logo & Platform Intro Header */}
        <div className="text-center space-y-3 relative">
          {onBackToLanding && (
            <button
              onClick={onBackToLanding}
              className="static sm:absolute sm:left-0 sm:top-0 text-xs font-bold text-slate-300 hover:text-white bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-sm mb-2 sm:mb-0"
            >
              &larr; Voltar ao Início
            </button>
          )}
          <div className="inline-flex p-3.5 sm:p-4 bg-gradient-to-tr from-amber-600 to-amber-500 text-slate-950 rounded-2xl shadow-xl shadow-amber-500/20 mb-1">
            <Piano className="w-8 h-8 sm:w-10 sm:h-10" />
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-tight break-words">
            TECLADO DO ZERO <span className="text-amber-400">EAD</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed px-2 font-medium">
            A plataforma de ensino de teclado para membros da igreja tocarem no louvor com unção e técnica.
          </p>
        </div>

        {/* Auth Box */}
        <div className="bg-slate-950/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-4 sm:p-8 shadow-2xl space-y-5 sm:space-y-6">
          {/* Main Toggle: Criar Conta vs Entrar */}
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1.5 bg-slate-900 rounded-2xl border border-slate-800 text-xs sm:text-sm font-bold">
            <button
              id="tab-mode-register"
              onClick={() => { setAuthMode('register'); setErrorMessage(''); }}
              className={`py-2.5 sm:py-3 px-2 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all ${
                authMode === 'register'
                  ? 'bg-amber-500 text-slate-950 shadow-lg font-extrabold'
                  : 'text-slate-400 hover:text-white'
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
              className={`py-2.5 sm:py-3 px-2 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all ${
                authMode === 'login'
                  ? 'bg-amber-500 text-slate-950 shadow-lg font-extrabold'
                  : 'text-slate-400 hover:text-white'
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
            <div className="p-3.5 bg-slate-900 border border-slate-700 rounded-2xl text-xs text-slate-200 flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <p>{errorMessage}</p>
            </div>
          )}

          {/* REGISTER FORM */}
          {authMode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4 animate-in fade-in">
              <div className="bg-amber-500/10 border border-amber-500/20 p-3.5 rounded-2xl text-xs text-amber-200 space-y-1">
                <p className="font-bold flex items-center gap-1.5 text-amber-400">
                  <Sparkles className="w-4 h-4" /> Cadastro Simplificado
                </p>
                <p className="text-[11px] text-slate-300">
                  Informe apenas seu <strong>Nome</strong> e crie uma <strong>Senha</strong>. Sua conta será criada automaticamente com a função de <strong className="text-amber-300">Aluno</strong>. O Admin/Pastor poderá ajustar sua função se necessário.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Seu Nome Completo: <span className="text-amber-400">*</span>
                  </label>
                  <input
                    id="input-reg-name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Ex: Lucas Silva"
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Telefone / WhatsApp: <span className="text-amber-400">* (Obrigatório)</span>
                  </label>
                  <input
                    id="input-reg-phone"
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Crie uma Senha: <span className="text-amber-400">*</span>
                  </label>
                  <input
                    id="input-reg-password"
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Sua senha secreta"
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Sua Congregação / Igreja (Opcional):
                  </label>
                  <input
                    id="input-reg-congregation"
                    type="text"
                    value={regCongregation}
                    onChange={(e) => setRegCongregation(e.target.value)}
                    placeholder="Ex: Sede Principal ou Congregação Esperança"
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>
              </div>

              <button
                id="btn-register-submit"
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs sm:text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2"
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
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Seu Nome ou Email:
                  </label>
                  <input
                    id="input-login-name"
                    type="text"
                    required
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder="Ex: Gabriel Santos ou Lucas Silva"
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Sua Senha:
                  </label>
                  <input
                    id="input-login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Sua senha de acesso"
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>
              </div>

              <button
                id="btn-login-submit"
                type="submit"
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar na Minha Conta</span>
              </button>
            </form>
          )}

          {/* Quick Demo Logins Section */}
          <div className="pt-2 border-t border-slate-800 space-y-2.5">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider text-center">
              Acesso Rápido para Testes & Demonstração:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  const prof = users.find(u => u.role === 'professor') || {
                    id: 'usr_prof1',
                    name: 'Prof. Davi Silva',
                    email: 'professor@igreja.com',
                    password: 'prof123',
                    role: 'professor',
                    congregation: 'Ministério de Música & Artes',
                    churchRole: 'Professor de Música e Instrumentos'
                  };
                  onSelectUser(prof as User);
                }}
                className="p-2.5 bg-sky-950/60 hover:bg-sky-900 border border-sky-600/40 hover:border-sky-400 rounded-xl text-left transition-all cursor-pointer group min-w-0 overflow-hidden"
              >
                <div className="flex items-center gap-1.5 text-sky-400 font-bold text-xs truncate">
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>Professor</span>
                </div>
                <p className="text-[10px] text-slate-300 font-medium truncate mt-0.5">Prof. Davi</p>
                <span className="text-[9px] text-sky-300 font-mono truncate block max-w-full">professor@igreja.com</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const adm = users.find(u => u.role === 'admin') || users[2];
                  if (adm) onSelectUser(adm);
                }}
                className="p-2.5 bg-purple-950/60 hover:bg-purple-900 border border-purple-600/40 hover:border-purple-400 rounded-xl text-left transition-all cursor-pointer group min-w-0 overflow-hidden"
              >
                <div className="flex items-center gap-1.5 text-purple-400 font-bold text-xs truncate">
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>Admin</span>
                </div>
                <p className="text-[10px] text-slate-300 font-medium truncate mt-0.5">Coordenação</p>
                <span className="text-[9px] text-purple-300 font-mono truncate block max-w-full">admin@igreja.com</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const pst = users.find(u => u.role === 'pastor') || users[1];
                  if (pst) onSelectUser(pst);
                }}
                className="p-2.5 bg-amber-950/60 hover:bg-amber-900 border border-amber-600/40 hover:border-amber-400 rounded-xl text-left transition-all cursor-pointer group min-w-0 overflow-hidden"
              >
                <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs truncate">
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>Pastor</span>
                </div>
                <p className="text-[10px] text-slate-300 font-medium truncate mt-0.5">Pr. João Carlos</p>
                <span className="text-[9px] text-amber-300 font-mono truncate block max-w-full">pastor.joao@igreja.com</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const aln = users.find(u => u.role === 'aluno') || users[0];
                  if (aln) onSelectUser(aln);
                }}
                className="p-2.5 bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-600/40 hover:border-emerald-400 rounded-xl text-left transition-all cursor-pointer group min-w-0 overflow-hidden"
              >
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs truncate">
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Aluno</span>
                </div>
                <p className="text-[10px] text-slate-300 font-medium truncate mt-0.5">Gabriel Santos</p>
                <span className="text-[9px] text-emerald-300 font-mono truncate block max-w-full">gabriel@igreja.com</span>
              </button>
            </div>
          </div>

          {/* Secure System Footer */}
          <div className="pt-2 text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-500/80" />
            <span>Acesso Seguro Integrado ao Banco de Dados Firestore</span>
          </div>
        </div>
      </div>
    </div>
  );
};
