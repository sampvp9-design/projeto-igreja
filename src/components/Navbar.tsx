import React, { useState } from 'react';
import { User, UserRole, AppNotification } from '../types';
import { Piano, Shield, KeyRound, UserCheck, ChevronDown, LogOut, Church, Award, ExternalLink, Settings, User as UserIcon, AlertTriangle, Clock, Smartphone, Download, Film, BookOpen, Menu } from 'lucide-react';
import { NotificationCenter } from './NotificationCenter';
import { GlobalMenuDrawer } from './GlobalMenuDrawer';

interface NavbarProps {
  currentUser: User;
  onLogout: () => void;
  pastorCodeStatus: { isValid: boolean; expiresAt?: string };
  onOpenCodeModal: () => void;
  onOpenProfileModal: () => void;
  activeRoleView?: 'admin' | 'pastor' | 'professor' | 'aluno';
  onChangeRoleView?: (view: 'admin' | 'pastor' | 'professor' | 'aluno') => void;
  notifications?: AppNotification[];
  onMarkNotificationAsRead?: (id: string) => void;
  onMarkAllNotificationsAsRead?: () => void;
  onNotificationAction?: (notification: AppNotification) => void;
  onOpenInstallModal?: () => void;
  onOpenNetflixCatalog?: () => void;
  isNetflixCatalogActive?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onLogout,
  pastorCodeStatus,
  onOpenCodeModal,
  onOpenProfileModal,
  activeRoleView,
  onChangeRoleView,
  notifications = [],
  onMarkNotificationAsRead = () => {},
  onMarkAllNotificationsAsRead = () => {},
  onNotificationAction = () => {},
  onOpenInstallModal = () => {},
  onOpenNetflixCatalog,
  isNetflixCatalogActive = false
}) => {
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);


  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'aluno':
        return {
          label: 'Aluno',
          bg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
          icon: <UserCheck className="w-3.5 h-3.5" />
        };
      case 'pastor':
        return {
          label: 'Pastor',
          bg: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
          icon: <KeyRound className="w-3.5 h-3.5" />
        };
      case 'professor':
        return {
          label: 'Professor',
          bg: 'bg-sky-500/20 text-sky-600 border-sky-500/30',
          icon: <Shield className="w-3.5 h-3.5" />
        };
      case 'admin':
        return {
          label: 'Admin',
          bg: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
          icon: <Shield className="w-3.5 h-3.5" />
        };
    }
  };

  const badge = getRoleBadge(currentUser.role);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 text-slate-900 shadow-xs transition-colors overflow-x-clip max-w-full">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 min-w-0">
          {/* Logo & Title */}
          <div className="flex items-center gap-2 min-w-0 shrink">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-slate-900 text-base sm:text-lg tracking-tight truncate">
                  TECLADO DO ZERO
                </span>
                <span className="hidden sm:inline-block text-[11px] font-semibold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-md border border-sky-200 shrink-0">
                  EAD do Zero ao Altar
                </span>
              </div>
              <p className="text-xs text-slate-600 hidden md:flex items-center gap-1 truncate">
                <Church className="w-3 h-3 text-sky-600 shrink-0" />
                <span className="truncate">{currentUser.congregation}</span>
              </p>
            </div>
          </div>

          {/* Center: Pastor Access Code Banner for Alunos (Desktop) */}
          {currentUser.role === 'aluno' && (() => {
            const expString = pastorCodeStatus.expiresAt || currentUser.activeCodeUntil;
            const expDate = expString ? new Date(expString) : null;
            const now = new Date();
            const diffMs = expDate ? expDate.getTime() - now.getTime() : 0;
            const diffHours = expDate ? Math.max(0, diffMs / (1000 * 60 * 60)) : 0;
            const isExpiringSoon = pastorCodeStatus.isValid && diffHours > 0 && diffHours <= 24;
            const hoursRounded = Math.ceil(diffHours);

            return (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  id="btn-nav-code-status"
                  onClick={onOpenCodeModal}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-2 transition-all duration-200 shadow-xs cursor-pointer ${
                    isExpiringSoon
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold animate-pulse shadow-md'
                      : pastorCodeStatus.isValid
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200 animate-pulse'
                  }`}
                >
                  {isExpiringSoon ? (
                    <AlertTriangle className="w-4 h-4 text-slate-950 shrink-0" />
                  ) : (
                    <KeyRound className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  )}

                  {isExpiringSoon ? (
                    <span className="flex items-center gap-1">
                      <span>⚠️ <strong className="underline">Aviso de Vencimento:</strong> Restam <strong>{hoursRounded} hora{hoursRounded > 1 ? 's' : ''}</strong> de acesso!</span>
                    </span>
                  ) : pastorCodeStatus.isValid ? (
                    <span>
                      <span>Acesso à Plataforma: <strong className="text-emerald-700 font-bold">Ativo e Liberado</strong></span>
                    </span>
                  ) : (
                    <span>
                      <span>Acesso à Plataforma: <strong className="text-slate-700 font-bold">Expirado / Pendente</strong></span>
                    </span>
                  )}

                  <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-extrabold border ${
                    isExpiringSoon
                      ? 'bg-slate-950 text-amber-400 border-slate-800'
                      : pastorCodeStatus.isValid
                      ? 'bg-white/80 text-slate-700 border-slate-200'
                      : 'bg-slate-200 text-slate-700 border-slate-300'
                  }`}>
                    {isExpiringSoon ? `Expira em ${hoursRounded}h` : pastorCodeStatus.isValid ? 'OK' : 'Renovar'}
                  </span>
                </button>
              </div>
            );
          })()}

          {currentUser.role === 'admin' && onChangeRoleView && (
            <div className="hidden md:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1">
              <button
                id="btn-switch-view-admin"
                onClick={() => onChangeRoleView('admin')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeRoleView === 'admin'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Painel Geral Admin</span>
              </button>
              <button
                id="btn-switch-view-professor"
                onClick={() => onChangeRoleView('professor')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeRoleView === 'professor'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Estúdio Professor</span>
              </button>
              <button
                id="btn-switch-view-pastor"
                onClick={() => onChangeRoleView('pastor')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeRoleView === 'pastor'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Visão Pastor</span>
              </button>
              <button
                id="btn-switch-view-aluno"
                onClick={() => onChangeRoleView('aluno')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeRoleView === 'aluno'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Visão Aluno</span>
              </button>
            </div>
          )}

          {currentUser.role === 'professor' && onChangeRoleView && (
            <div className="hidden md:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1">
              <button
                id="btn-switch-view-professor"
                onClick={() => onChangeRoleView('professor')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeRoleView === 'professor'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Estúdio Professor</span>
              </button>
              <button
                id="btn-switch-view-pastor"
                onClick={() => onChangeRoleView('pastor')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeRoleView === 'pastor'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Visão Pastor</span>
              </button>
              <button
                id="btn-switch-view-aluno"
                onClick={() => onChangeRoleView('aluno')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeRoleView === 'aluno'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Visão Aluno</span>
              </button>
            </div>
          )}

          {currentUser.role === 'pastor' && onChangeRoleView && (
            <div className="hidden md:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1">
              <button
                id="btn-switch-view-pastor"
                onClick={() => onChangeRoleView('pastor')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeRoleView === 'pastor'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Painel Pastor</span>
              </button>
              <button
                id="btn-switch-view-professor"
                onClick={() => onChangeRoleView('professor')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeRoleView === 'professor'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Visão Professor</span>
              </button>
              <button
                id="btn-switch-view-aluno"
                onClick={() => onChangeRoleView('aluno')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeRoleView === 'aluno'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Visão Aluno</span>
              </button>
            </div>
          )}

          {/* Right: Profile, Notifications & Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Catalog Showcase Toggle */}
            {onOpenNetflixCatalog && (
              <button
                id="btn-nav-netflix-catalog"
                onClick={onOpenNetflixCatalog}
                className={`hidden md:flex px-3 py-1.5 font-bold text-xs rounded-xl border transition-all items-center gap-1.5 shadow-xs ${
                  isNetflixCatalogActive
                    ? 'bg-sky-600 text-white border-sky-500 shadow-md shadow-sky-900/20'
                    : 'bg-sky-50 hover:bg-sky-100 text-sky-950 border-sky-200'
                }`}
                title="Explorar Catálogo de Cursos"
              >
                <BookOpen className={`w-3.5 h-3.5 ${isNetflixCatalogActive ? 'text-white' : 'text-sky-600'}`} />
                <span>Catálogo</span>
              </button>
            )}

            {/* Install PWA App Button */}
            <button
              id="btn-install-pwa"
              onClick={onOpenInstallModal}
              className="hidden lg:flex px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-950 font-bold text-xs rounded-xl border border-purple-200 transition-all items-center gap-1.5 shadow-xs"
              title="Baixar Aplicativo no Celular ou PC"
            >
              <Smartphone className="w-3.5 h-3.5 text-purple-700" />
              <span>Baixar App</span>
            </button>

            {/* Notification Bell Center */}
            <NotificationCenter
              notifications={notifications}
              onMarkAsRead={onMarkNotificationAsRead}
              onMarkAllAsRead={onMarkAllNotificationsAsRead}
              onNotificationAction={onNotificationAction}
            />

            {/* Profile Dropdown */}
            <div className="relative shrink-0">
              <button
                id="btn-role-dropdown-toggle"
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className="flex items-center gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 bg-[#222] hover:bg-black text-slate-300 rounded-xl text-xs font-medium border border-white/10 transition-colors shrink-0 cursor-pointer"
                title="Sua conta"
              >
                <img
                  src={currentUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                  alt={currentUser.name}
                  className="w-6 h-6 sm:w-5 sm:h-5 rounded-full object-cover border border-amber-500/40 shrink-0"
                />
                <span className={`hidden sm:inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold border items-center gap-1 shrink-0 ${badge.bg}`}>
                  {badge.icon}
                  {badge.label}
                </span>
                <span className="hidden md:inline font-semibold text-slate-200 truncate max-w-[100px]">{currentUser.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {showRoleMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-[#181818] rounded-2xl shadow-2xl border border-white/10 p-3 z-50 text-xs animate-in fade-in duration-150">
                  <div className="pb-2 border-b border-white/10 space-y-1">
                    <p className="font-bold text-white text-sm">{currentUser.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{currentUser.email}</p>
                    <p className="text-[10px] font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 inline-block mt-1">
                      {currentUser.congregation}
                    </p>
                  </div>

                  {currentUser.role === 'admin' && onChangeRoleView && (
                    <div className="py-2 border-b border-white/10 space-y-1">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-1">Alternar Painéis & Visões (Admin)</p>
                      <button
                        onClick={() => {
                          setShowRoleMenu(false);
                          onChangeRoleView('admin');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-bold transition-colors ${
                          activeRoleView === 'admin' ? 'bg-purple-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <Shield className="w-4 h-4" />
                        <span>Painel Geral Admin</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowRoleMenu(false);
                          onChangeRoleView('professor');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-bold transition-colors ${
                          activeRoleView === 'professor' ? 'bg-sky-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Estúdio do Professor</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowRoleMenu(false);
                          onChangeRoleView('pastor');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-bold transition-colors ${
                          activeRoleView === 'pastor' ? 'bg-amber-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>Visão Pastor</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowRoleMenu(false);
                          onChangeRoleView('aluno');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-bold transition-colors ${
                          activeRoleView === 'aluno' ? 'bg-emerald-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>Visão Aluno</span>
                      </button>
                    </div>
                  )}

                  {currentUser.role === 'professor' && onChangeRoleView && (
                    <div className="py-2 border-b border-white/10 space-y-1">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-1">Alternar Visões do Professor</p>
                      <button
                        onClick={() => {
                          setShowRoleMenu(false);
                          onChangeRoleView('professor');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-bold transition-colors ${
                          activeRoleView === 'professor' ? 'bg-sky-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Estúdio do Professor</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowRoleMenu(false);
                          onChangeRoleView('pastor');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-bold transition-colors ${
                          activeRoleView === 'pastor' ? 'bg-amber-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>Visão Pastor</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowRoleMenu(false);
                          onChangeRoleView('aluno');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-bold transition-colors ${
                          activeRoleView === 'aluno' ? 'bg-emerald-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>Visão do Aluno</span>
                      </button>
                    </div>
                  )}

                  {currentUser.role === 'pastor' && onChangeRoleView && (
                    <div className="py-2 border-b border-white/10 space-y-1">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-1">Alternar Visões do Pastor</p>
                      <button
                        onClick={() => {
                          setShowRoleMenu(false);
                          onChangeRoleView('pastor');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-bold transition-colors ${
                          activeRoleView === 'pastor' ? 'bg-amber-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>Painel do Pastor</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowRoleMenu(false);
                          onChangeRoleView('professor');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-bold transition-colors ${
                          activeRoleView === 'professor' ? 'bg-sky-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Visão Professor</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowRoleMenu(false);
                          onChangeRoleView('aluno');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-bold transition-colors ${
                          activeRoleView === 'aluno' ? 'bg-emerald-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>Visão Aluno</span>
                      </button>
                    </div>
                  )}

                  <div className="pt-2 space-y-1">
                    <button
                      id="btn-open-profile-settings"
                      onClick={() => {
                        setShowRoleMenu(false);
                        onOpenProfileModal();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 bg-white/5 hover:bg-white/10 text-slate-300 font-bold transition-colors border border-white/5"
                    >
                      <UserIcon className="w-4 h-4 text-slate-400" />
                      <span>Editar Perfil & Senha</span>
                    </button>

                    <button
                      id="btn-user-logout"
                      onClick={() => {
                        setShowRoleMenu(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 bg-slate-900/80 hover:bg-slate-800 text-slate-300 font-bold transition-colors border border-slate-700/60"
                    >
                      <LogOut className="w-4 h-4 text-slate-400" />
                      <span>Sair da Conta</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* Global Hamburger Menu Drawer (Três Tracinhos) */}
      <GlobalMenuDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        currentUser={currentUser}
        pastorCodeStatus={pastorCodeStatus}
        onOpenCodeModal={onOpenCodeModal}
        onOpenProfileModal={onOpenProfileModal}
        onOpenInstallModal={onOpenInstallModal}
        onOpenNetflixCatalog={onOpenNetflixCatalog}
        isNetflixCatalogActive={isNetflixCatalogActive}
        activeRoleView={activeRoleView}
        onChangeRoleView={onChangeRoleView}
        onLogout={onLogout}
        notifications={notifications}
        onMarkNotificationAsRead={onMarkNotificationAsRead}
        onMarkAllNotificationsAsRead={onMarkAllNotificationsAsRead}
        onNotificationAction={onNotificationAction}
        onGoToHome={() => {
          if (isNetflixCatalogActive && onOpenNetflixCatalog) {
            onOpenNetflixCatalog();
          }
        }}
      />
    </header>
  );
};
