import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { UserCheck, KeyRound, Lock, Mail, Church, Camera, Check, X, Shield, AlertCircle, Phone, Smartphone, Download, BookOpen, Sparkles } from 'lucide-react';
import { PhotoUploader, PhotoPreset } from './PhotoUploader';

interface ProfileModalProps {
  currentUser: User;
  isOpen: boolean;
  onClose: () => void;
  onSaveProfile: (updatedData: Partial<User>) => void;
  onOpenInstallModal?: () => void;
}

const AVATAR_PRESETS: PhotoPreset[] = [
  { url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80', label: 'Foto 1' },
  { url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80', label: 'Foto 2' },
  { url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&auto=format&fit=crop&q=80', label: 'Foto 3' },
  { url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80', label: 'Foto 4' },
  { url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80', label: 'Foto 5' },
  { url: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=300&auto=format&fit=crop&q=80', label: 'Foto 6' }
];

const ROLE_LABEL_MAP: Record<UserRole, string> = {
  aluno: 'Aluno de Música',
  pastor: 'Pastor / Líder Local',
  professor: 'Professor de Música',
  admin: 'Administrador do Sistema'
};

export const ProfileModal: React.FC<ProfileModalProps> = ({
  currentUser,
  isOpen,
  onClose,
  onSaveProfile,
  onOpenInstallModal = () => {}
}) => {
  const [name, setName] = useState(currentUser.name || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [role, setRole] = useState<UserRole>(currentUser.role || 'aluno');
  const [congregation, setCongregation] = useState(currentUser.congregation || '');
  const [churchRole, setChurchRole] = useState(currentUser.churchRole || ROLE_LABEL_MAP[currentUser.role || 'aluno']);
  const [avatar, setAvatar] = useState(currentUser.avatar || AVATAR_PRESETS[0].url);
  
  // Password change state
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setEmail(currentUser.email || '');
      setPhone(currentUser.phone || '');
      setRole(currentUser.role || 'aluno');
      setCongregation(currentUser.congregation || '');
      setChurchRole(currentUser.churchRole || ROLE_LABEL_MAP[currentUser.role || 'aluno']);
      setAvatar(currentUser.avatar || AVATAR_PRESETS[0].url);
    }
  }, [currentUser, isOpen]);

  if (!isOpen) return null;

  const handleRoleSelect = (selectedRole: UserRole) => {
    setRole(selectedRole);
    // Automatically fill churchRole so the user doesn't have to select or type it twice!
    setChurchRole(ROLE_LABEL_MAP[selectedRole] || selectedRole);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    // If changing password, validate
    if (newPassword || confirmPassword) {
      if (currentUser.password && currentPasswordInput !== currentUser.password) {
        setMessage({ type: 'error', text: 'Senha atual incorreta.' });
        return;
      }
      if (newPassword.length < 4) {
        setMessage({ type: 'error', text: 'A nova senha deve ter pelo menos 4 caracteres.' });
        return;
      }
      if (newPassword !== confirmPassword) {
        setMessage({ type: 'error', text: 'A confirmação da nova senha não confere.' });
        return;
      }
    }

    const updatedData: Partial<User> = {
      name,
      email,
      phone,
      role,
      congregation,
      churchRole: churchRole.trim() || ROLE_LABEL_MAP[role],
      avatar
    };

    if (newPassword) {
      updatedData.password = newPassword;
    }

    onSaveProfile(updatedData);
    setMessage({ type: 'success', text: 'Perfil atualizado com sucesso!' });
    
    // Clear password fields
    setCurrentPasswordInput('');
    setNewPassword('');
    setConfirmPassword('');

    setTimeout(() => {
      onClose();
      setMessage(null);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 bg-slate-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-sky-500/20 text-sky-400 rounded-xl border border-sky-500/30">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg">Editar Meu Perfil</h3>
              <p className="text-xs text-slate-400">Atualize seus dados cadastrais e senha de acesso</p>
            </div>
          </div>
          <button
            id="btn-close-profile-modal"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-5 flex-1">
          {message && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in ${
                message.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-slate-100 text-slate-800 border border-slate-200'
              }`}
            >
              {message.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-slate-600 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {/* Avatar Photo Upload Section */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <PhotoUploader
              value={avatar}
              onChange={(newAvatarUrl) => setAvatar(newAvatarUrl)}
              onRemove={() => setAvatar(AVATAR_PRESETS[0].url)}
              label="Foto de Perfil"
              description="Tire uma foto com a câmera do celular ou escolha da sua galeria."
              aspectRatio="avatar"
              presets={AVATAR_PRESETS}
              helperBadge="câmera e galeria"
            />
          </div>

          {/* PWA App Download Banner inside Profile Popup */}
          <div className="p-4 bg-gradient-to-r from-purple-900 to-indigo-900 text-white rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-purple-300 text-[11px] font-extrabold uppercase">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Aplicativo Nativo (PWA)</span>
              </div>
              <h5 className="font-black text-sm">Baixar App no Celular ou PC</h5>
              <p className="text-[11px] text-purple-200">Acesse suas aulas offline e direto da tela inicial.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInstallModal();
              }}
              className="w-full sm:w-auto px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow transition-all shrink-0 flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Baixar App</span>
            </button>
          </div>

          {/* Personal Info */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
              Informações Pessoais
            </h4>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Completo</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" /> Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Phone className="w-3 h-3 text-sky-600" /> Telefone / WhatsApp <span className="text-sky-700 font-bold">* (Obrigatório)</span>
                </label>
                <input
                  type="tel"
                  required
                  placeholder="(11) 99999-9999"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            {/* Unified System Role Selection */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-sky-600" />
                  <span>Função no Sistema</span>
                </label>
                <span className="text-[10px] text-slate-500 font-medium">Selecione para definir seu nível de acesso</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleRoleSelect('aluno')}
                  className={`p-2.5 rounded-xl border text-left transition-all flex flex-col gap-1 cursor-pointer ${
                    role === 'aluno'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-500/20 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <UserCheck className={`w-4 h-4 ${role === 'aluno' ? 'text-emerald-600' : 'text-slate-400'}`} />
                    {role === 'aluno' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  <span className="text-xs font-extrabold">Aluno</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRoleSelect('pastor')}
                  className={`p-2.5 rounded-xl border text-left transition-all flex flex-col gap-1 cursor-pointer ${
                    role === 'pastor'
                      ? 'bg-amber-50 border-amber-500 text-amber-950 ring-2 ring-amber-500/20 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <KeyRound className={`w-4 h-4 ${role === 'pastor' ? 'text-amber-600' : 'text-slate-400'}`} />
                    {role === 'pastor' && <Check className="w-3.5 h-3.5 text-amber-600" />}
                  </div>
                  <span className="text-xs font-extrabold">Pastor</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRoleSelect('professor')}
                  className={`p-2.5 rounded-xl border text-left transition-all flex flex-col gap-1 cursor-pointer ${
                    role === 'professor'
                      ? 'bg-sky-50 border-sky-500 text-sky-950 ring-2 ring-sky-500/20 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <BookOpen className={`w-4 h-4 ${role === 'professor' ? 'text-sky-600' : 'text-slate-400'}`} />
                    {role === 'professor' && <Check className="w-3.5 h-3.5 text-sky-600" />}
                  </div>
                  <span className="text-xs font-extrabold">Professor</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRoleSelect('admin')}
                  className={`p-2.5 rounded-xl border text-left transition-all flex flex-col gap-1 cursor-pointer ${
                    role === 'admin'
                      ? 'bg-purple-50 border-purple-500 text-purple-950 ring-2 ring-purple-500/20 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Shield className={`w-4 h-4 ${role === 'admin' ? 'text-purple-600' : 'text-slate-400'}`} />
                    {role === 'admin' && <Check className="w-3.5 h-3.5 text-purple-600" />}
                  </div>
                  <span className="text-xs font-extrabold">Admin</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Church className="w-3 h-3 text-slate-400" /> Congregação / Igreja
                </label>
                <input
                  type="text"
                  required
                  value={congregation}
                  onChange={(e) => setCongregation(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cargo/Função na Igreja (Sincronizado)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Professor de Música, Pastor, Músico"
                  value={churchRole}
                  onChange={(e) => setChurchRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Password Change Section */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
            <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-sky-600" /> Alterar Senha de Acesso
            </h4>
            <p className="text-[11px] text-slate-500">
              Preencha os campos abaixo apenas se desejar trocar sua senha.
            </p>

            {currentUser.password && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Senha Atual</label>
                <input
                  type="password"
                  value={currentPasswordInput}
                  onChange={(e) => setCurrentPasswordInput(e.target.value)}
                  placeholder="Digite sua senha atual"
                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nova Senha</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nova senha"
                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirmar Nova Senha</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              id="btn-cancel-profile-edit"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              id="btn-save-profile-changes"
              className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs rounded-xl shadow-md transition-all active:scale-95"
            >
              Salvar Alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
