import React, { useState } from 'react';
import { User, UserRole, AppNotification } from '../types';
import { 
  X, 
  User as UserIcon, 
  KeyRound, 
  LogOut, 
  Shield, 
  UserCheck, 
  BookOpen, 
  Film, 
  Download, 
  Smartphone, 
  Church, 
  AlertTriangle, 
  CheckCircle2, 
  RotateCcw, 
  Ban,
  Home,
  Menu,
  Bell,
  CheckCheck,
  ChevronRight,
  ChevronDown,
  Sparkles,
  MessageSquare
} from 'lucide-react';

interface GlobalMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  pastorCodeStatus: { isValid: boolean; expiresAt?: string };
  onOpenCodeModal: () => void;
  onOpenProfileModal: () => void;
  onOpenInstallModal: () => void;
  onOpenNetflixCatalog?: () => void;
  isNetflixCatalogActive?: boolean;
  activeRoleView?: 'admin' | 'pastor' | 'professor' | 'aluno';
  onChangeRoleView?: (view: 'admin' | 'pastor' | 'professor' | 'aluno') => void;
  onLogout: () => void;
  onGoToHome?: () => void;
  notifications?: AppNotification[];
  onMarkNotificationAsRead?: (id: string) => void;
  onMarkAllNotificationsAsRead?: () => void;
  onNotificationAction?: (notification: AppNotification) => void;
}

export const GlobalMenuDrawer: React.FC<GlobalMenuDrawerProps> = ({
  isOpen,
  onClose,
  currentUser,
  pastorCodeStatus,
  onOpenCodeModal,
  onOpenProfileModal,
  onOpenInstallModal,
  onOpenNetflixCatalog,
  isNetflixCatalogActive = false,
  activeRoleView,
  onChangeRoleView,
  onLogout,
  onGoToHome,
  notifications = [],
  onMarkNotificationAsRead = () => {},
  onMarkAllNotificationsAsRead = () => {},
  onNotificationAction = () => {}
}) => {
  const [showNotificationsList, setShowNotificationsList] = useState(false);

  if (!isOpen) return null;

  const expString = pastorCodeStatus.expiresAt || currentUser.activeCodeUntil;
  const expDate = expString ? new Date(expString) : null;
  const now = new Date();
  const diffMs = expDate ? expDate.getTime() - now.getTime() : 0;
  const diffHours = expDate ? Math.max(0, diffMs / (1000 * 60 * 60)) : 0;
  const isExpiringSoon = pastorCodeStatus.isValid && diffHours > 0 && diffHours <= 24;
  const hoursRounded = Math.ceil(diffHours);

  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'aluno':
        return { label: 'Aluno', bg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', icon: <UserCheck className="w-3.5 h-3.5" /> };
      case 'pastor':
        return { label: 'Pastor', bg: 'bg-amber-500/20 text-amber-400 border-amber-500/30', icon: <KeyRound className="w-3.5 h-3.5" /> };
      case 'professor':
        return { label: 'Professor', bg: 'bg-sky-500/20 text-sky-400 border-sky-500/30', icon: <Shield className="w-3.5 h-3.5" /> };
      case 'admin':
        return { label: 'Admin', bg: 'bg-purple-500/20 text-purple-400 border-purple-500/30', icon: <Shield className="w-3.5 h-3.5" /> };
    }
  };

  const badge = getRoleBadge(currentUser.role);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop overlay */}
      <div 
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity cursor-pointer"
        onClick={onClose}
      />

      {/* Slide-in Container from Right to Left */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 pointer-events-none">
        <div className="w-screen max-w-md bg-slate-950 border-l border-slate-800/80 text-slate-100 shadow-2xl flex flex-col justify-between overflow-y-auto pointer-events-auto transform transition-transform duration-300 ease-in-out animate-in slide-in-from-right">
          
          {/* Superior Header Card (Parte Superior Aprimorada do Pop-up) */}
          <div className="p-5 border-b border-amber-500/20 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 space-y-4 shrink-0 relative overflow-hidden">
            {/* Subtle glow background */}
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2 text-amber-400 font-black text-xs uppercase tracking-wider">
                <Menu className="w-4 h-4 text-amber-400" />
                <span>Opções & Conta</span>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white bg-slate-900/90 hover:bg-slate-800 rounded-xl border border-slate-800 transition-colors cursor-pointer"
                title="Fechar Menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Info Card inside Popup */}
            <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl flex items-center justify-between gap-3 shadow-lg relative z-10">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={currentUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                  alt={currentUser.name}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-amber-500/50 shrink-0 shadow-md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h4 className="font-black text-sm text-white truncate">{currentUser.name}</h4>
                    <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${badge.bg}`}>
                      {badge.icon}
                      <span>{badge.label}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{currentUser.email}</p>
                  <p className="text-[11px] text-sky-400 font-semibold truncate flex items-center gap-1 mt-0.5">
                    <Church className="w-3 h-3 shrink-0" />
                    <span>{currentUser.congregation}</span>
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  onClose();
                  onOpenProfileModal();
                }}
                className="p-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30 text-xs font-bold transition-colors shrink-0 cursor-pointer"
                title="Editar Perfil"
              >
                <UserIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Content inside 3 Lines Drawer */}
          <div className="p-5 space-y-5 flex-1 overflow-y-auto">

            {/* 1. Status e Renovação de Acesso */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span>Acesso Pastoral & Validação</span>
                </p>
                {isExpiringSoon && (
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 animate-pulse">
                    ⚠️ Restam {hoursRounded}h
                  </span>
                )}
              </div>
              
              <div className={`p-4 rounded-2xl border ${
                isExpiringSoon 
                  ? 'bg-amber-950/40 border-amber-600/60' 
                  : pastorCodeStatus.isValid 
                  ? 'bg-emerald-950/30 border-emerald-600/40' 
                  : 'bg-rose-950/30 border-rose-600/40'
              } space-y-3`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">Status do Seu Acesso:</span>
                  <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase border ${
                    isExpiringSoon
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold'
                      : pastorCodeStatus.isValid
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                  }`}>
                    {isExpiringSoon ? `Expira em ${hoursRounded}h` : pastorCodeStatus.isValid ? 'Acesso Liberado' : 'Acesso Pendente / Expirado'}
                  </span>
                </div>

                <button
                  onClick={() => {
                    onClose();
                    onOpenCodeModal();
                  }}
                  className="w-full py-2.5 px-3 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 shrink-0 text-slate-950" />
                  <span>Renovar, Revogar ou Inserir Código</span>
                </button>
              </div>
            </div>

            {/* 2. Mensagens e Notificações */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-sky-400" />
                  <span>Mensagens & Avisos ({notifications.length})</span>
                </p>
                {unreadNotificationsCount > 0 && (
                  <span className="bg-sky-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {unreadNotificationsCount} nova{unreadNotificationsCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                <button
                  onClick={() => setShowNotificationsList(!showNotificationsList)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="font-bold text-xs text-white">Ver Mensagens da Igreja & Avisos</h5>
                      <p className="text-[11px] text-slate-400">
                        {unreadNotificationsCount > 0 ? `${unreadNotificationsCount} mensagens não lidas` : 'Nenhum aviso urgente pendente'}
                      </p>
                    </div>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showNotificationsList ? 'rotate-180' : ''}`} />
                </button>

                {showNotificationsList && (
                  <div className="pt-2 border-t border-slate-800 space-y-2 animate-in fade-in duration-150">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-2">Nenhuma notificação gravada.</p>
                    ) : (
                      <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              onMarkNotificationAsRead(n.id);
                              onNotificationAction(n);
                            }}
                            className={`p-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                              !n.read 
                                ? 'bg-sky-950/40 border-sky-600/40 text-slate-200' 
                                : 'bg-slate-950/60 border-slate-800 text-slate-400'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-bold text-white text-[11px]">{n.title}</span>
                              {!n.read && <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0 mt-1" />}
                            </div>
                            <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">{n.message}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {unreadNotificationsCount > 0 && (
                      <button
                        onClick={onMarkAllNotificationsAsRead}
                        className="w-full py-1.5 text-[11px] font-bold text-sky-400 hover:text-sky-300 flex items-center justify-center gap-1 cursor-pointer pt-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Marcar todas como lidas</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 3. Sua Conta e Perfil */}
            <div className="space-y-2">
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-purple-400" />
                <span>Perfil e Conta</span>
              </p>
              <button
                onClick={() => {
                  onClose();
                  onOpenProfileModal();
                }}
                className="w-full p-3 rounded-2xl bg-slate-900 hover:bg-slate-800/90 border border-slate-800 text-left transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20 group-hover:bg-purple-500 group-hover:text-slate-950 transition-colors">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-white">Editar Perfil, Nome & Senha</h5>
                    <p className="text-[11px] text-slate-400">Altere seus dados pessoais e congregacionais</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
              </button>
            </div>

            {/* 4. Navegação do Site e Cursos */}
            <div className="space-y-2">
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-red-400" />
                <span>Navegação & Cursos</span>
              </p>

              {onGoToHome && (
                <button
                  onClick={() => {
                    onClose();
                    onGoToHome();
                  }}
                  className="w-full p-3 rounded-2xl bg-slate-900 hover:bg-slate-800/90 border border-slate-800 text-left transition-colors flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                      <Home className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="font-bold text-xs text-white">Página Inicial / Painel de Estudo</h5>
                      <p className="text-[11px] text-slate-400">Retornar à sua área principal do aluno</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
                </button>
              )}

              {onOpenNetflixCatalog && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenNetflixCatalog();
                  }}
                  className={`w-full p-3 rounded-2xl border text-left transition-colors flex items-center justify-between group cursor-pointer ${
                    isNetflixCatalogActive 
                      ? 'bg-sky-950/60 border-sky-500/60 text-white' 
                      : 'bg-slate-900 hover:bg-slate-800/90 border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-sky-600/20 text-sky-400 rounded-xl border border-sky-500/30">
                      <Film className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="font-bold text-xs text-white">
                        {isNetflixCatalogActive ? 'Voltar ao Painel' : 'Catálogo de Cursos'}
                      </h5>
                      <p className="text-[11px] text-slate-400">Ver vitrine completa com todos os cursos</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
                </button>
              )}
            </div>

            {/* 5. Aplicativo PWA */}
            <div className="space-y-2">
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-purple-400" />
                <span>Aplicativo Nativo</span>
              </p>
              <button
                onClick={() => {
                  onClose();
                  onOpenInstallModal();
                }}
                className="w-full p-3 rounded-2xl bg-gradient-to-r from-purple-950/60 to-indigo-950/60 hover:from-purple-900 hover:to-indigo-900 border border-purple-800/50 text-left transition-colors flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-500/20 text-purple-300 rounded-xl border border-purple-400/30">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-purple-200 flex items-center gap-1.5">
                      Baixar App no Celular ou PC (PWA)
                      <span className="bg-purple-500 text-white text-[9px] font-black px-1.5 py-0.2 rounded">Gratuito</span>
                    </h5>
                    <p className="text-[11px] text-purple-300/80">Instale na tela inicial para acesso rápido</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-purple-300" />
              </button>
            </div>

            {/* 6. Alternar Visão do Sistema (se aplicável) */}
            {onChangeRoleView && (currentUser.role === 'admin' || currentUser.role === 'pastor' || currentUser.role === 'professor') && (
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Alternar Visão do Sistema
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(currentUser.role === 'admin' || currentUser.role === 'professor') && (
                    <button
                      onClick={() => {
                        onClose();
                        onChangeRoleView('admin');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left cursor-pointer ${
                        activeRoleView === 'admin' ? 'bg-purple-600 text-white border-purple-500 shadow-md' : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      Painel Admin
                    </button>
                  )}

                  {(currentUser.role === 'admin' || currentUser.role === 'professor' || currentUser.role === 'pastor') && (
                    <button
                      onClick={() => {
                        onClose();
                        onChangeRoleView('professor');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left cursor-pointer ${
                        activeRoleView === 'professor' ? 'bg-sky-600 text-white border-sky-500 shadow-md' : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      Estúdio Professor
                    </button>
                  )}

                  {(currentUser.role === 'admin' || currentUser.role === 'pastor') && (
                    <button
                      onClick={() => {
                        onClose();
                        onChangeRoleView('pastor');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left cursor-pointer ${
                        activeRoleView === 'pastor' ? 'bg-amber-600 text-white border-amber-500 shadow-md' : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      Visão Pastor
                    </button>
                  )}

                  <button
                    onClick={() => {
                      onClose();
                      onChangeRoleView('aluno');
                    }}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left cursor-pointer ${
                      activeRoleView === 'aluno' ? 'bg-emerald-600 text-white border-emerald-500 shadow-md' : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    Visão Aluno
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 7. Encerrar Sessão / Sair do Perfil */}
          <div className="p-5 border-t border-slate-800 bg-slate-900/80 shrink-0">
            <button
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="w-full py-3 px-4 bg-slate-900 hover:bg-rose-950 text-slate-300 hover:text-rose-200 border border-slate-800 hover:border-rose-800/80 rounded-2xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg group"
            >
              <LogOut className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-rose-300 transition-colors" />
              <span>Sair da Conta / Sair do Perfil</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
