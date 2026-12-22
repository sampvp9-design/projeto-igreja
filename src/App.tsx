/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, CourseModule, PastorCode, UserRole, StudentLessonProgress, AppNotification, AppThemeConfig, AdConfig, OfferingRecord } from './types';
import { INITIAL_USERS, INITIAL_MODULES, INITIAL_PASTOR_CODES } from './data/mockData';
import { DEFAULT_APP_THEMES } from './utils/courseThemes';
import { DEFAULT_AD_CONFIG } from './utils/adDefaults';
import { getPublishedLessons, isLessonCompleted } from './utils/lessonStatus';
import { Navbar } from './components/Navbar';
import { StudentDashboard } from './components/StudentDashboard';
import { PastorDashboard } from './components/PastorDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { AuthScreen } from './components/AuthScreen';
import { LandingPage } from './components/LandingPage';
import { NetflixCourseCatalog } from './components/NetflixCourseCatalog';
import { PastorCodeModal } from './components/PastorCodeModal';
import { ProfileModal } from './components/ProfileModal';
import { PhoneRequiredModal } from './components/PhoneRequiredModal';
import { PwaInstallModal } from './components/PwaInstallModal';
import { AlertTriangle, Clock, KeyRound, X } from 'lucide-react';
import {
  testConnection,
  seedInitialFirestoreData,
  subscribeToModules,
  subscribeToUsers,
  subscribeToPastorCodes,
  subscribeToPastorMessage,
  subscribeToAppThemes,
  subscribeToAdConfig,
  saveAdConfigToFirestore,
  subscribeToOfferings,
  saveOfferingToFirestore,
  getAppThemesFromFirestore,
  saveUserToFirestore,
  saveAllUsersToFirestore,
  saveAllModulesToFirestore,
  savePastorCodeToFirestore,
  saveAllPastorCodesToFirestore,
  savePastorMessageToFirestore,
  saveAppThemesToFirestore,
  deleteUserFromFirestore,
  syncModulesWithFirestore,
  deleteModuleFromFirestore,
  RestoreBackupResult
} from './lib/firebase';

export default function App() {
  // Ensure local user cache is cleared once for the single-admin reset
  const [hasLoadedUsersFromFirestore, setHasLoadedUsersFromFirestore] = useState(false);

  // Load initial state with localStorage persistence as fallback while Firestore loads
  const [users, setUsers] = useState<User[]>(() => {
    try {
      if (localStorage.getItem('ead_teclado_users_reset_v1') !== 'done') {
        localStorage.removeItem('ead_teclado_current_userid');
        localStorage.setItem('ead_teclado_users', JSON.stringify(INITIAL_USERS));
        localStorage.setItem('ead_teclado_users_reset_v1', 'done');
        return INITIAL_USERS;
      }
      const saved = localStorage.getItem('ead_teclado_users');
      if (saved && saved !== 'undefined' && saved !== 'null') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Erro ao carregar usuários do cache local:', e);
    }
    return INITIAL_USERS;
  });

  const [modules, setModules] = useState<CourseModule[]>(() => {
    try {
      const saved = localStorage.getItem('ead_teclado_modules');
      if (saved && saved !== 'undefined' && saved !== 'null') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Erro ao carregar módulos do cache local:', e);
    }
    return INITIAL_MODULES;
  });

  const [pastorCodes, setPastorCodes] = useState<PastorCode[]>(() => {
    try {
      const saved = localStorage.getItem('ead_teclado_codes');
      if (saved && saved !== 'undefined' && saved !== 'null') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Erro ao carregar códigos do cache local:', e);
    }
    return INITIAL_PASTOR_CODES;
  });

  const [adConfig, setAdConfig] = useState<AdConfig>(DEFAULT_AD_CONFIG);
  const [offerings, setOfferings] = useState<OfferingRecord[]>([]);

  const [pastorMessage, setPastorMessage] = useState<string>(() => {
    try {
      return localStorage.getItem('ead_teclado_pastor_msg') ||
        "Paz do Senhor, alunos! Que Deus abençoe seus estudos no teclado para honra e glória d'Ele no louvor de nossa igreja.";
    } catch (e) {
      return "Paz do Senhor, alunos! Que Deus abençoe seus estudos no teclado para honra e glória d'Ele no louvor de nossa igreja.";
    }
  });

  const [appThemes, setAppThemes] = useState<AppThemeConfig>(() => {
    try {
      const saved = localStorage.getItem('ead_teclado_app_themes');
      if (saved && saved !== 'undefined' && saved !== 'null') {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.studentThemeId) return parsed;
      }
    } catch (e) {}
    return DEFAULT_APP_THEMES;
  });

  // Notification read IDs persistence
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ead_teclado_read_notifs');
      if (saved && saved !== 'undefined' && saved !== 'null') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Erro ao carregar notificações lidas:', e);
    }
    return [];
  });

  const [dismissedExpiringBanner, setDismissedExpiringBanner] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('ead_teclado_read_notifs', JSON.stringify(readNotifIds));
    } catch (e) {}
  }, [readNotifIds]);

  // Logged in user
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const savedUserId = localStorage.getItem('ead_teclado_current_userid');
      if (savedUserId) {
        const found = (users || []).find(u => u?.id === savedUserId);
        if (found) return found;
      }
    } catch (e) {}
    return null; // Do not auto-login anyone by default
  });

  const [authViewMode, setAuthViewMode] = useState<'landing' | 'auth'>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('register');
  const [showNetflixCatalog, setShowNetflixCatalog] = useState(false);
  const [targetCourseId, setTargetCourseId] = useState<string | undefined>(undefined);
  const [targetLessonId, setTargetLessonId] = useState<string | undefined>(undefined);

  const [activeRoleView, setActiveRoleView] = useState<'admin' | 'pastor' | 'professor' | 'aluno'>('aluno');


  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === 'admin') setActiveRoleView('admin');
      else if (currentUser.role === 'professor') setActiveRoleView('professor');
      else if (currentUser.role === 'pastor') setActiveRoleView('pastor');
      else setActiveRoleView('aluno');
    }
  }, [currentUser?.id, currentUser?.role]);

  const handleChangeRoleView = (view: 'admin' | 'pastor' | 'professor' | 'aluno') => {
    if (currentUser?.role === 'admin' || currentUser?.role === 'professor') {
      setActiveRoleView(view);
    } else if (currentUser?.role === 'pastor') {
      if (view === 'pastor' || view === 'aluno') {
        setActiveRoleView(view);
      }
    } else {
      setActiveRoleView('aluno');
    }
  };

  const handleLoginUser = (user: User) => {
    const nowISO = new Date().toISOString();
    const newSession = {
      id: Math.random().toString(36).substring(2, 9),
      loginAt: nowISO,
      durationMinutes: 15
    };
    const updatedHistory = [newSession, ...(user.accessHistory || [])].slice(0, 20);
    const updatedUser: User = {
      ...user,
      lastLoginAt: nowISO,
      accessHistory: updatedHistory
    };
    setCurrentUser(updatedUser);
    setUsers(prev => {
      const updated = prev.map(u => u.id === user.id ? updatedUser : u);
      saveUserToFirestore(updatedUser);
      saveAllUsersToFirestore(updated);
      return updated;
    });
    try {
      localStorage.setItem('ead_teclado_current_userid', user.id);
    } catch (e) {}
  };

  const handleLogoutUser = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('ead_teclado_current_userid');
    } catch (e) {}
    setAuthViewMode('landing');
  };

  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  // Initialize Firebase connection, seed initial data if empty, and subscribe to real-time changes
  useEffect(() => {
    testConnection();

    // Fallback: busca diretamente do Firestore caso o cache do localStorage esteja corrompido ou desatualizado
    getAppThemesFromFirestore().then((remoteThemes) => {
      if (remoteThemes) {
        setAppThemes(remoteThemes);
        try {
          localStorage.setItem('ead_teclado_app_themes', JSON.stringify(remoteThemes));
        } catch (e) {}
      }
    });

    seedInitialFirestoreData().then(({ usersReset }) => {
      if (usersReset) {
        setCurrentUser(null);
        try {
          localStorage.removeItem('ead_teclado_current_userid');
        } catch (e) {}
      }

      // Subscriptions
      const unsubModules = subscribeToModules((data) => {
        if (data && data.length > 0) {
          setModules(data);
        }
      });

      const unsubUsers = subscribeToUsers((data) => {
        if (data && data.length > 0) {
          setUsers(data);
          setHasLoadedUsersFromFirestore(true);
        }
      });

      const unsubCodes = subscribeToPastorCodes((data) => {
        if (data) {
          setPastorCodes(data);
        }
      });

      const unsubMsg = subscribeToPastorMessage((msg) => {
        if (msg) {
          setPastorMessage(msg);
        }
      });

      const unsubThemes = subscribeToAppThemes((themes) => {
        if (themes) {
          setAppThemes(themes);
          try {
            localStorage.setItem('ead_teclado_app_themes', JSON.stringify(themes));
          } catch (e) {}
        }
      });

      const unsubAds = subscribeToAdConfig((config) => {
        if (config) setAdConfig(config);
      });

      const unsubOfferings = subscribeToOfferings((offeringList) => {
        if (offeringList) setOfferings(offeringList);
      });

      return () => {
        unsubModules();
        unsubUsers();
        unsubCodes();
        unsubMsg();
        unsubThemes();
        unsubAds();
        unsubOfferings();
      };
    });
  }, []);

  const handleUpdateAppThemes = async (newThemes: AppThemeConfig, applyToAllModules: boolean = true) => {
    setAppThemes(newThemes);
    try {
      localStorage.setItem('ead_teclado_app_themes', JSON.stringify(newThemes));
    } catch (e) {}

    await saveAppThemesToFirestore(newThemes);

    if (applyToAllModules && modules && modules.length > 0) {
      const updatedModules = modules.map(m => ({
        ...m,
        colorPaletteId: newThemes.studentThemeId
      }));
      setModules(updatedModules);
      try {
        localStorage.setItem('ead_teclado_modules', JSON.stringify(updatedModules));
      } catch (e) {}
      await saveAllModulesToFirestore(updatedModules);
    }
  };

  // Sync current user when users list updates from Firestore
  useEffect(() => {
    if (currentUser) {
      const updated = users.find(u => u.id === currentUser.id);
      if (updated) {
        setCurrentUser(updated);
      } else if (hasLoadedUsersFromFirestore) {
        setCurrentUser(null);
      }
    }
  }, [users, hasLoadedUsersFromFirestore]);

  // Sync to localStorage as offline safety
  useEffect(() => {
    try {
      localStorage.setItem('ead_teclado_users', JSON.stringify(users));
    } catch (e) {
      console.warn('Não foi possível salvar usuários no localStorage:', e);
    }
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem('ead_teclado_modules', JSON.stringify(modules));
    } catch (e) {
      console.warn('Não foi possível salvar módulos no localStorage:', e);
    }
  }, [modules]);

  useEffect(() => {
    try {
      localStorage.setItem('ead_teclado_codes', JSON.stringify(pastorCodes));
    } catch (e) {
      console.warn('Não foi possível salvar códigos no localStorage:', e);
    }
  }, [pastorCodes]);

  useEffect(() => {
    try {
      localStorage.setItem('ead_teclado_pastor_msg', pastorMessage);
    } catch (e) {
      console.warn('Não foi possível salvar mensagem do pastor no localStorage:', e);
    }
  }, [pastorMessage]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('ead_teclado_current_userid', currentUser.id);
      } else {
        localStorage.removeItem('ead_teclado_current_userid');
      }
    } catch (e) {
      console.warn('Não foi possível salvar usuário atual no localStorage:', e);
    }
  }, [currentUser]);

  // Handle Switch Role Demo
  const handleSwitchRole = (role: UserRole) => {
    const targetUser = users.find(u => u.role === role) || users[0];
    setCurrentUser(targetUser);
  };

  // Check if current student's platform access is valid (Approved)
  const checkPastorCodeStatus = () => {
    if (!currentUser) return { isValid: false };
    if (currentUser.role !== 'aluno') return { isValid: true };

    const isApproved = currentUser.isApproved === true || Boolean(currentUser.activeCodeUntil && new Date(currentUser.activeCodeUntil) > new Date());
    return {
      isValid: isApproved,
      expiresAt: currentUser.activeCodeUntil
    };
  };

  const pastorCodeStatus = checkPastorCodeStatus();
  const affiliatedPastor = currentUser?.affiliatedPastorId
    ? users.find(u => u.id === currentUser.affiliatedPastorId && u.role === 'pastor')
    : null;
  const studentPastorMessage = affiliatedPastor?.pastorMessage || null;

  // Build notifications list dynamically for the current user
  const notifications = React.useMemo<AppNotification[]>(() => {
    if (!currentUser) return [];
    const list: AppNotification[] = [];

    const expString = pastorCodeStatus.expiresAt || currentUser.activeCodeUntil;
    const expDate = expString ? new Date(expString) : null;
    const now = new Date();
    const diffMs = expDate ? expDate.getTime() - now.getTime() : 0;
    const diffHours = expDate ? Math.max(0, diffMs / (1000 * 60 * 60)) : 0;
    const hoursRounded = Math.ceil(diffHours);

    if (currentUser.role === 'aluno' || activeRoleView === 'aluno') {
      // 0. Check 100% completion for certificate notification
      const allLessons = (modules || []).flatMap(m => [
        ...(m?.lessons || []),
        ...((m?.subModules || []).flatMap(sm => sm?.lessons || []))
      ]);
      const publishedLessons = getPublishedLessons(allLessons);
      const userProgress = currentUser?.progress || {};
      const completedCount = publishedLessons.filter(l => l?.id && isLessonCompleted(l, userProgress[l.id])).length;
      if (publishedLessons.length > 0 && completedCount === publishedLessons.length) {
        list.push({
          id: 'notif-certificate-unlocked',
          title: '🏆 PARABÉNS! Certificado de Conclusão Liberado',
          message: 'Você atingiu 100% de progresso em todas as aulas do curso Teclado do Zero. Seu certificado oficial está pronto para visualização e download em PDF!',
          type: 'announcement',
          createdAt: 'Agora',
          read: readNotifIds.includes('notif-certificate-unlocked'),
          actionLabel: 'Ver Certificado PDF'
        });
      }

      // 1. Access expiration notification
      if (pastorCodeStatus.isValid && diffHours > 0 && diffHours <= 24) {
        list.push({
          id: 'notif-expiring-24h',
          title: '⚠️ AVISO: Seu Acesso Expira em Breve!',
          message: `Restam apenas ${hoursRounded} hora(s) de acesso liberado no seu cadastro. Fale com seu pastor local para renovar a autorização.`,
          type: 'access_expiration',
          createdAt: 'Agora',
          read: readNotifIds.includes('notif-expiring-24h'),
          actionLabel: 'Falar com o Pastor / Renovar',
          actionType: 'open_code_modal'
        });
      } else if (!pastorCodeStatus.isValid || (expDate && diffHours <= 0)) {
        list.push({
          id: 'notif-expired-code',
          title: '🚫 Liberação Expirada ou Pendente',
          message: 'Seu código de liberação expirou. Insira uma nova chave de acesso fornecida pelo seu pastor para continuar assistindo às aulas.',
          type: 'access_expiration',
          createdAt: 'Hoje',
          read: readNotifIds.includes('notif-expired-code'),
          actionLabel: 'Inserir Chave do Pastor',
          actionType: 'open_code_modal'
        });
      }


      // 3. Pastor announcement notification
      const msg = studentPastorMessage || pastorMessage;
      if (msg) {
        list.push({
          id: 'notif-pastor-announcement',
          title: '📜 Mensagem da Liderança Pastoral',
          message: msg,
          type: 'announcement',
          createdAt: 'Hoje',
          read: readNotifIds.includes('notif-pastor-announcement'),
          actionLabel: 'Entendido'
        });
      }
    }

    return list;
  }, [currentUser, activeRoleView, pastorCodeStatus, modules, studentPastorMessage, pastorMessage, readNotifIds]);

  // Validate Pastor Code
  const handleValidatePastorCode = async (code: string): Promise<{ success: boolean; message: string; pastorName?: string }> => {
    if (!currentUser) return { success: false, message: "Usuário não autenticado." };

    const cleanCode = code.trim().toUpperCase();
    const foundCode = pastorCodes.find(
      c => c.code.toUpperCase() === cleanCode && c.status === 'active' && new Date(c.expiresAt) > new Date()
    );

    if (!foundCode) {
      return {
        success: false,
        message: "Código inválido, expirado ou revogado pelo pastor. Solicite o novo código de liberação ao pastor."
      };
    }

    if (foundCode.maxUses && foundCode.maxUses > 0 && foundCode.usagesCount >= foundCode.maxUses) {
      return {
        success: false,
        message: `Este código já atingiu o limite máximo de ${foundCode.maxUses} aluno(s) definido pelo pastor.`
      };
    }

    // Determine unlocked courses
    const targetCourses = foundCode.targetCourseIds || ['all'];
    const currentUnlocked = currentUser.unlockedCourseIds || [];
    const mergedUnlocked = Array.from(new Set([...currentUnlocked, ...targetCourses]));

    // Extend user's activeCodeUntil and unlocked courses
    const updatedUsers = users.map(u => {
      if (u.id === currentUser.id) {
        return { 
          ...u, 
          activeCodeUntil: foundCode.expiresAt,
          isApproved: true,
          unlockedCourseIds: mergedUnlocked,
          affiliatedPastorId: u.affiliatedPastorId || foundCode.createdBy
        };
      }
      return u;
    });

    const updatedCodes = pastorCodes.map(c => {
      if (c.id === foundCode.id) {
        return { ...c, usagesCount: c.usagesCount + 1 };
      }
      return c;
    });

    setUsers(updatedUsers);
    setPastorCodes(updatedCodes);
    saveAllUsersToFirestore(updatedUsers);
    saveAllPastorCodesToFirestore(updatedCodes);

    // Update current user
    const updatedCurrent = updatedUsers.find(u => u.id === currentUser.id) || null;
    if (updatedCurrent) setCurrentUser(updatedCurrent);

    const isSpecificCourse = foundCode.targetCourseNames && 
      foundCode.targetCourseNames.length > 0 && 
      !foundCode.targetCourseNames.includes('Todos os Cursos Liberados');

    return {
      success: true,
      message: isSpecificCourse
        ? `Código validado com sucesso! O curso "${foundCode.targetCourseNames?.join(', ')}" foi liberado para você.`
        : "Código de Acesso validado com sucesso! Acesso aos materiais e próximas aulas LIBERADO.",
      pastorName: foundCode.createdByName
    };
  };

  // Generate Pastor Code
  const handleGeneratePastorCode = async (
    customCode: string, 
    durationHours: number, 
    note: string, 
    maxUses?: number,
    targetCourseIds?: string[],
    targetCourseNames?: string[],
    professorName?: string,
    professorId?: string
  ) => {
    const generatedCode = customCode && customCode.trim()
      ? customCode.trim().toUpperCase()
      : `ACESSO-${Math.floor(1000 + Math.random() * 9000)}`;

    const expiresAt = new Date(Date.now() + (durationHours || 12) * 60 * 60 * 1000).toISOString();

    const newCodeObj: PastorCode = {
      id: `code_${Date.now()}`,
      code: generatedCode,
      createdBy: currentUser?.id || 'usr_pastor1',
      createdByName: currentUser?.name || 'Pastor João Carlos',
      createdAt: new Date().toISOString(),
      expiresAt,
      durationHours: durationHours || 12,
      durationLabel: durationHours >= 24 ? `${Math.round(durationHours / 24)} Dia(s)` : `${durationHours} Hora(s)`,
      status: 'active',
      usagesCount: 0,
      maxUses: maxUses && maxUses > 0 ? maxUses : 0,
      note: note || 'Liberação de Acesso à Plataforma',
      targetCourseIds: targetCourseIds || ['all'],
      targetCourseNames: targetCourseNames || ['Todos os Cursos Liberados'],
      professorName,
      professorId
    };

    setPastorCodes(prev => [newCodeObj, ...prev]);
    savePastorCodeToFirestore(newCodeObj);
  };

  // Toggle Pastor Course Authorization from Teacher Studio
  const handleTogglePastorCourseAuthorization = async (pastorId: string, courseId: string | 'all') => {
    const isGlobalAdmin = currentUser?.role === 'admin';
    const myCourses = modules.filter(m => 
      isGlobalAdmin || 
      m.professorId === currentUser?.id || 
      m.professorName === currentUser?.name || 
      (currentUser?.id === 'prof_1' && m.id === 'course_teclado') ||
      (!m.professorId && currentUser?.role === 'professor')
    );

    const updatedModules = modules.map(m => {
      const isMine = myCourses.some(my => my.id === m.id);
      if (!isMine) return m;

      if (courseId === 'all' || courseId === m.id) {
        const currentList = m.authorizedPastorIds || [];
        const hasAuth = currentList.includes(pastorId);
        const newList = hasAuth
          ? currentList.filter(id => id !== pastorId)
          : [...currentList, pastorId];
        return { ...m, authorizedPastorIds: newList };
      }
      return m;
    });

    setModules(updatedModules);
    await saveAllModulesToFirestore(updatedModules);
  };

  // Revoke Pastor Code
  const handleRevokePastorCode = async (codeId: string) => {
    setPastorCodes(prev => {
      const updated = prev.map(c => c.id === codeId ? { ...c, status: 'revoked' as const } : c);
      saveAllPastorCodesToFirestore(updated);
      return updated;
    });
  };

  // Save Pastoral Word per pastor
  const handleSavePastorMessage = async (message: string) => {
    if (!currentUser || currentUser.role !== 'pastor') {
      setPastorMessage(message);
      savePastorMessageToFirestore(message);
      return;
    }
    const updatedUser: User = { ...currentUser, pastorMessage: message };
    setCurrentUser(updatedUser);
    setUsers(prev => {
      const updated = prev.map(u => u.id === updatedUser.id ? updatedUser : u);
      saveUserToFirestore(updatedUser);
      saveAllUsersToFirestore(updated);
      return updated;
    });
  };

  // Register new user (default role: aluno)
  const handleRegisterUser = (name: string, password: string, congregation?: string, phone?: string) => {
    const newUser: User = {
      id: `usr_${Date.now()}`,
      name,
      email: `${name.toLowerCase().trim().replace(/\s+/g, '.')}@igreja.com`,
      phone: phone || '',
      password,
      role: 'aluno', // Default role is 'aluno'
      congregation: congregation || 'Sede Principal',
      isApproved: false, // Pending platform approval
      joinedAt: new Date().toISOString(),
      avatar: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150`,
      churchRole: 'Aluno Registrado',
      progress: {}
    };

    setUsers(prev => {
      const updated = [newUser, ...prev];
      saveUserToFirestore(newUser);
      saveAllUsersToFirestore(updated);
      return updated;
    });
    handleLoginUser(newUser);
  };

  // Directly Approve Student to the Platform
  const handleApproveStudentDirectly = (studentId: string, durationHours?: number) => {
    const hours = durationHours || 24 * 365;
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    setUsers(prev => {
      const updated = prev.map(u => u.id === studentId ? { ...u, isApproved: true, activeCodeUntil: expiresAt } : u);
      saveAllUsersToFirestore(updated);
      return updated;
    });
    if (currentUser?.id === studentId) {
      setCurrentUser(prev => prev ? { ...prev, isApproved: true, activeCodeUntil: expiresAt } : null);
    }
  };

  // Revoke Student Active Access Code
  const handleRevokeUserAccess = (studentId: string) => {
    setUsers(prev => {
      const updated = prev.map(u => u.id === studentId ? { ...u, isApproved: false, activeCodeUntil: undefined } : u);
      saveAllUsersToFirestore(updated);
      return updated;
    });
    if (currentUser?.id === studentId) {
      setCurrentUser(prev => prev ? { ...prev, isApproved: false, activeCodeUntil: undefined } : null);
    }
  };

  // Delete User Account
  const handleDeleteUser = (userId: string) => {
    setUsers(prev => prev.filter(u => u.id !== userId));
    deleteUserFromFirestore(userId);
    if (currentUser?.id === userId) {
      setCurrentUser(null);
    }
  };

  // Update Student Lesson Progress
  const handleUpdateProgress = (lessonId: string, progressUpdate: Partial<StudentLessonProgress>) => {
    if (!currentUser) return;

    const currentProgress = currentUser.progress || {};
    const existing = currentProgress[lessonId] || { watchedVideo: false, quizPassed: false, quizScore: 0, attempts: 0 };

    const newLessonProg: StudentLessonProgress = {
      ...existing,
      ...progressUpdate
    };

    const updatedUser: User = {
      ...currentUser,
      progress: {
        ...currentProgress,
        [lessonId]: newLessonProg
      }
    };

    setCurrentUser(updatedUser);
    setUsers(prev => {
      const updated = prev.map(u => u.id === currentUser.id ? updatedUser : u);
      saveUserToFirestore(updatedUser);
      return updated;
    });
  };

  // Update Profile & Password
  const handleUpdateProfile = (updatedData: Partial<User>) => {
    if (!currentUser) return;

    const updatedUser: User = {
      ...currentUser,
      ...updatedData
    };

    setCurrentUser(updatedUser);
    setUsers(prev => {
      const updated = prev.map(u => u.id === currentUser.id ? updatedUser : u);
      saveUserToFirestore(updatedUser);
      saveAllUsersToFirestore(updated);
      return updated;
    });
  };

  // Update mandatory phone number
  const handleSavePhone = (phone: string) => {
    if (!currentUser) return;

    const updatedUser: User = {
      ...currentUser,
      phone
    };

    setCurrentUser(updatedUser);
    setUsers(prev => {
      const updated = prev.map(u => u.id === currentUser.id ? updatedUser : u);
      saveUserToFirestore(updatedUser);
      saveAllUsersToFirestore(updated);
      return updated;
    });
  };

  // Admin update any user's data & password
  const handleUpdateUserByAdmin = (userId: string, updatedData: Partial<User>) => {
    setUsers(prev => {
      const updated = prev.map(u => {
        if (u.id === userId) {
          const newUserObj = { ...u, ...updatedData };
          saveUserToFirestore(newUserObj);
          return newUserObj;
        }
        return u;
      });
      saveAllUsersToFirestore(updated);
      return updated;
    });

    if (currentUser?.id === userId) {
      setCurrentUser(prev => prev ? { ...prev, ...updatedData } : null);
    }
  };

  // Change User Role (Admin function)
  const handleChangeUserRole = (userId: string, newRole: UserRole) => {
    setUsers(prev => {
      const updated = prev.map(u => u.id === userId ? { ...u, role: newRole } : u);
      saveAllUsersToFirestore(updated);
      return updated;
    });
  };

  // Handle Modules Update (Admin function)
  const handleUpdateModules = (newModules: CourseModule[]) => {
    setModules(newModules);
    try {
      localStorage.setItem('ead_teclado_modules', JSON.stringify(newModules));
    } catch (e) {}
    syncModulesWithFirestore(newModules);
  };

  // Handle Toggle Student Affiliation
  const handleToggleStudentAffiliation = (studentId: string) => {
    if (!currentUser || currentUser.role !== 'pastor') return;
    setUsers(prev => {
      const updated = prev.map(u => {
        if (u.id === studentId) {
          const isCurrentlyAffiliated = u.affiliatedPastorId === currentUser.id;
          return {
            ...u,
            affiliatedPastorId: isCurrentlyAffiliated ? undefined : currentUser.id
          };
        }
        return u;
      });
      saveAllUsersToFirestore(updated);
      return updated;
    });
  };

  // Ad and Offering Handlers
  const handleSaveAdConfig = async (newConfig: AdConfig) => {
    setAdConfig(newConfig);
    await saveAdConfigToFirestore(newConfig);
  };

  const handleSubmitOffering = async (amountReais: number, note: string) => {
    if (!currentUser) return;
    const record: OfferingRecord = {
      id: 'offering_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentEmail: currentUser.email,
      congregation: currentUser.congregation || 'Sede',
      amountReais,
      adFreeDaysGranted: Math.floor((amountReais * 100) / (adConfig.centsPerAdFreeDay || 10)),
      offeredAt: new Date().toISOString(),
      status: 'pending',
      note
    };
    await saveOfferingToFirestore(record);
  };

  const handleApproveOffering = async (offeringId: string) => {
    const off = offerings.find(o => o.id === offeringId);
    if (!off) return;

    const centsPerDay = adConfig.centsPerAdFreeDay || 10;
    const reaisPerDay = centsPerDay / 100;
    const daysGranted = Math.max(1, Math.floor(off.amountReais / reaisPerDay));

    const studentUser = users.find(u => u.id === off.studentId);
    let newAdFreeUntilISO = new Date().toISOString();

    if (studentUser) {
      const currentAdFreeUntil = studentUser.adFreeUntil ? new Date(studentUser.adFreeUntil) : new Date();
      const baseDate = currentAdFreeUntil > new Date() ? currentAdFreeUntil : new Date();
      baseDate.setDate(baseDate.getDate() + daysGranted);
      newAdFreeUntilISO = baseDate.toISOString();

      const updatedUser: User = {
        ...studentUser,
        adFreeUntil: newAdFreeUntilISO,
        totalOfferedReais: (studentUser.totalOfferedReais || 0) + off.amountReais,
        notifications: [
          {
            id: 'notif_' + Date.now(),
            title: 'Oferta Aprovada! Isenção de Anúncios Ativada',
            message: `Sua oferta de R$ ${off.amountReais.toFixed(2)} foi aprovada! Você ganhou ${daysGranted} dia(s) sem anúncios.`,
            type: 'system',
            createdAt: new Date().toISOString(),
            read: false
          },
          ...(studentUser.notifications || [])
        ]
      };
      await saveUserToFirestore(updatedUser);
    }

    const updatedOffering: OfferingRecord = {
      ...off,
      status: 'approved',
      adFreeDaysGranted: daysGranted,
      approvedAt: new Date().toISOString()
    };
    await saveOfferingToFirestore(updatedOffering);
  };

  const handleRejectOffering = async (offeringId: string) => {
    const off = offerings.find(o => o.id === offeringId);
    if (!off) return;
    const updatedOffering: OfferingRecord = {
      ...off,
      status: 'rejected'
    };
    await saveOfferingToFirestore(updatedOffering);
  };

  const handleAddManualOffering = async (studentId: string, amountReais: number, note: string) => {
    const student = users.find(u => u.id === studentId);
    if (!student) return;

    const centsPerDay = adConfig.centsPerAdFreeDay || 10;
    const reaisPerDay = centsPerDay / 100;
    const daysGranted = Math.max(1, Math.floor(amountReais / reaisPerDay));

    const record: OfferingRecord = {
      id: 'offering_manual_' + Date.now(),
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      congregation: student.congregation || 'Sede',
      amountReais,
      adFreeDaysGranted: daysGranted,
      offeredAt: new Date().toISOString(),
      status: 'approved',
      approvedAt: new Date().toISOString(),
      note: note || 'Lançamento manual pelo administrador'
    };
    await saveOfferingToFirestore(record);

    const currentAdFreeUntil = student.adFreeUntil ? new Date(student.adFreeUntil) : new Date();
    const baseDate = currentAdFreeUntil > new Date() ? currentAdFreeUntil : new Date();
    baseDate.setDate(baseDate.getDate() + daysGranted);

    const updatedUser: User = {
      ...student,
      adFreeUntil: baseDate.toISOString(),
      totalOfferedReais: (student.totalOfferedReais || 0) + amountReais,
      notifications: [
        {
          id: 'notif_' + Date.now(),
          title: 'Isenção de Anúncios Concedida',
          message: `Você recebeu ${daysGranted} dia(s) de isenção de anúncios lançados pelo administrador.`,
          type: 'system',
          createdAt: new Date().toISOString(),
          read: false
        },
        ...(student.notifications || [])
      ]
    };
    await saveUserToFirestore(updatedUser);
  };

  // Unauthenticated Landing Page & Auth Screen (Netflix Course Experience)
  if (!currentUser) {
    if (authViewMode === 'landing') {
      return (
        <LandingPage
          modules={modules}
          currentUser={currentUser}
          onGoToAuth={(mode) => {
            if (mode) setAuthInitialMode(mode);
            setAuthViewMode('auth');
          }}
          onEnterCourse={(targetModuleId, targetLessonId) => {
            setTargetCourseId(targetModuleId);
            setTargetLessonId(targetLessonId);
            setAuthInitialMode('login');
            setAuthViewMode('auth');
          }}
        />
      );
    }
    return (
      <AuthScreen
        users={users}
        initialMode={authInitialMode}
        onSelectUser={handleLoginUser}
        onRegisterUser={handleRegisterUser}
        onBackToLanding={() => setAuthViewMode('landing')}
      />
    );
  }



  const handleMarkNotificationAsRead = (id: string) => {
    setReadNotifIds(prev => prev.includes(id) ? prev : [...prev, id]);
  };

  const handleMarkAllNotificationsAsRead = () => {
    const allIds = notifications.map(n => n.id);
    setReadNotifIds(allIds);
  };

  const handleNotificationAction = (notif: AppNotification) => {
    if (notif.actionType === 'open_code_modal') {
      setIsCodeModalOpen(true);
    }
  };

  // Expiration warning calculation for header banner
  const expString = pastorCodeStatus.expiresAt || currentUser.activeCodeUntil;
  const expDate = expString ? new Date(expString) : null;
  const now = new Date();
  const diffHours = expDate ? Math.max(0, (expDate.getTime() - now.getTime()) / (1000 * 60 * 60)) : 0;
  const isExpiringSoon = currentUser.role === 'aluno' && pastorCodeStatus.isValid && diffHours > 0 && diffHours <= 24;
  const hoursRounded = Math.ceil(diffHours);

  return (
    <div className="min-h-screen bg-sky-50/50 text-slate-900 font-sans flex flex-col overflow-x-hidden w-full transition-colors">
      {/* Top Navigation - Hidden when Netflix Catalog is active to avoid double headers */}
      {!showNetflixCatalog && (
        <Navbar
          currentUser={currentUser}
          onLogout={handleLogoutUser}
          pastorCodeStatus={pastorCodeStatus}
          onOpenCodeModal={() => setIsCodeModalOpen(true)}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
          activeRoleView={activeRoleView}
          onChangeRoleView={(view) => {
            setShowNetflixCatalog(false);
            handleChangeRoleView(view);
          }}
          notifications={notifications}
          onMarkNotificationAsRead={handleMarkNotificationAsRead}
          onMarkAllNotificationsAsRead={handleMarkAllNotificationsAsRead}
          onNotificationAction={handleNotificationAction}
          onOpenInstallModal={() => setIsInstallModalOpen(true)}
          onOpenNetflixCatalog={() => setShowNetflixCatalog(!showNetflixCatalog)}
          isNetflixCatalogActive={showNetflixCatalog}
        />
      )}

      {/* Expiration Urgent Alert Banner */}
      {isExpiringSoon && !dismissedExpiringBanner && !showNetflixCatalog && (
        <div className="bg-sky-600 text-white px-4 py-3 shadow-md relative animate-in slide-in-from-top duration-300">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm font-bold">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-white text-sky-600 rounded-lg shadow-2xs shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <span><strong className="underline">ATENÇÃO ALUNO:</strong> Seu acesso expira em menos de <strong>{hoursRounded} hora(s)</strong>!</span>
                <span className="hidden md:inline text-sky-100 text-xs ml-1 font-semibold">
                  Entre em contato com o seu pastor para solicitar uma nova chave de renovação.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                id="btn-banner-talk-pastor"
                onClick={() => setIsCodeModalOpen(true)}
                className="px-3.5 py-1.5 bg-white hover:bg-sky-50 text-sky-700 text-xs font-black rounded-xl shadow-xs transition-transform active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Inserir Chave / Falar com Pastor</span>
              </button>
              <button
                onClick={() => setDismissedExpiringBanner(true)}
                className="p-1 text-sky-100 hover:text-white rounded-lg hover:bg-sky-500/40 transition-colors cursor-pointer"
                title="Fechar aviso temporariamente"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className={`flex-1 w-full ${showNetflixCatalog ? 'p-0 max-w-none bg-slate-50' : activeRoleView === 'aluno' ? 'max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 pt-2 sm:pt-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6'}`}>
        {showNetflixCatalog ? (
          <NetflixCourseCatalog
            modules={modules}
            currentUser={currentUser}
            pastorCodeStatus={pastorCodeStatus}
            onOpenCodeModal={() => setIsCodeModalOpen(true)}
            onOpenProfileModal={() => setIsProfileModalOpen(true)}
            onOpenInstallModal={() => setIsInstallModalOpen(true)}
            onGoToAuth={() => {}}
            onEnterCourse={(targetModuleId, targetLessonId) => {
              setShowNetflixCatalog(false);
              setTargetCourseId(targetModuleId);
              setTargetLessonId(targetLessonId);
              if (targetModuleId || targetLessonId) {
                setActiveRoleView('aluno');
              }
            }}
            onLogout={handleLogoutUser}
            activeRoleView={activeRoleView}
            onChangeRoleView={(view) => {
              setShowNetflixCatalog(false);
              handleChangeRoleView(view);
            }}
            onExitCatalog={() => setShowNetflixCatalog(false)}
            notifications={notifications}
            onMarkNotificationAsRead={handleMarkNotificationAsRead}
            onMarkAllNotificationsAsRead={handleMarkAllNotificationsAsRead}
            onNotificationAction={handleNotificationAction}
          />
        ) : (
          <>
            {activeRoleView === 'aluno' && (
              <StudentDashboard
                currentUser={currentUser}
                modules={modules}
                targetCourseId={targetCourseId}
                targetLessonId={targetLessonId}
                pastorCodeStatus={pastorCodeStatus}
                pastorMessage={studentPastorMessage || undefined}
                appThemes={appThemes}
                adConfig={adConfig}
                onOpenCodeModal={() => setIsCodeModalOpen(true)}
                onValidatePastorCode={handleValidatePastorCode}
                onUpdateProgress={handleUpdateProgress}
                onSubmitOffering={handleSubmitOffering}
              />
            )}

            {activeRoleView === 'pastor' && (
              <PastorDashboard
                pastorUser={currentUser}
                pastorCodes={pastorCodes}
                students={users.filter(u => u.role === 'aluno')}
                pastorMessage={currentUser.pastorMessage || pastorMessage}
                modules={modules}
                appThemes={appThemes}
                onGenerateCode={handleGeneratePastorCode}
                onRevokeCode={handleRevokePastorCode}
                onSavePastorMessage={handleSavePastorMessage}
                onApproveStudentDirectly={handleApproveStudentDirectly}
                onRevokeUserAccess={handleRevokeUserAccess}
                onToggleAffiliation={handleToggleStudentAffiliation}
                onUpdateAppThemes={handleUpdateAppThemes}
              />
            )}

            {activeRoleView === 'professor' && (
              <TeacherDashboard
                currentUser={currentUser}
                modules={modules}
                users={users}
                pastorCodes={pastorCodes}
                onUpdateModules={handleUpdateModules}
                onTogglePastorAuthorization={handleTogglePastorCourseAuthorization}
              />
            )}

            {activeRoleView === 'admin' && (currentUser.role === 'admin' || currentUser.role === 'professor') && (
              <AdminDashboard
                adminUser={currentUser}
                users={users}
                modules={modules}
                pastorCodes={pastorCodes}
                appThemes={appThemes}
                adConfig={adConfig}
                offerings={offerings}
                onUpdateAppThemes={handleUpdateAppThemes}
                onUpdateModules={handleUpdateModules}
                onChangeUserRole={handleChangeUserRole}
                onApproveStudentDirectly={handleApproveStudentDirectly}
                onRevokeUserAccess={handleRevokeUserAccess}
                onDeleteUser={handleDeleteUser}
                onUpdateUserByAdmin={handleUpdateUserByAdmin}
                onSaveAdConfig={handleSaveAdConfig}
                onApproveOffering={handleApproveOffering}
                onRejectOffering={handleRejectOffering}
                onAddManualOffering={handleAddManualOffering}
                onBackupRestored={(result: RestoreBackupResult) => {
                  setModules(result.modules);
                  setUsers(result.users);
                  setPastorCodes(result.pastorCodes);
                  setOfferings(result.offerings);
                  setPastorMessage(result.pastorMessage);
                  setAppThemes(result.appThemes);
                  setAdConfig(result.adConfig);
                  if (result.localPreferences?.readNotifIds) {
                    setReadNotifIds(result.localPreferences.readNotifIds);
                  }
                  const refreshedAdmin = result.users.find(u => u.id === currentUser.id);
                  if (refreshedAdmin) {
                    setCurrentUser(refreshedAdmin);
                  }
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Pastor Code Input Modal for Students */}
      <PastorCodeModal
        isOpen={isCodeModalOpen}
        onClose={() => setIsCodeModalOpen(false)}
        onValidateCode={handleValidatePastorCode}
        currentStatus={pastorCodeStatus}
      />

      {/* User Profile & Password Modal */}
      <ProfileModal
        currentUser={currentUser}
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onSaveProfile={handleUpdateProfile}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
      />

      {/* Mandatory Phone Number Modal for Non-Admin Users */}
      <PhoneRequiredModal
        currentUser={currentUser}
        isOpen={Boolean(currentUser && currentUser.role !== 'admin' && (!currentUser.phone || !currentUser.phone.trim()))}
        onSavePhone={handleSavePhone}
      />

      {/* PWA Install Modal */}
      <PwaInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        deferredPrompt={deferredPrompt}
        onClearPrompt={() => setDeferredPrompt(null)}
      />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 TECLADO DO ZERO - Plataforma EAD. Capacitando o ministério de louvor.</p>
          <div className="flex items-center gap-4">
            <button
              id="btn-footer-logout"
              onClick={handleLogoutUser}
              className="text-slate-600 hover:text-slate-900 font-semibold"
            >
              Trocar de Conta / Sair
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
