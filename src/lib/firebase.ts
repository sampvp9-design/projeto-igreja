import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  onSnapshot,
  getDocFromServer,
  writeBatch,
  deleteDoc
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  CourseModule,
  User,
  PastorCode,
  AppThemeConfig,
  AdConfig,
  OfferingRecord,
  AdAnalyticsStats,
  SystemBackupPayload,
  BackupRestoreMode,
  BackupProgressInfo
} from '../types';
import { INITIAL_MODULES, INITIAL_USERS, INITIAL_PASTOR_CODES, INITIAL_PASTOR_MESSAGE } from '../data/mockData';
import { DEFAULT_APP_THEMES } from '../utils/courseThemes';
import { DEFAULT_AD_CONFIG } from '../utils/adDefaults';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test Connection function
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline. Verifique a conexão com o Firebase.');
    }
  }
}

// Clean object from undefined properties recursively to prevent Firestore errors
export function cleanForFirestore<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(item => cleanForFirestore(item)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        cleaned[key] = cleanForFirestore(value);
      }
    }
    return cleaned as T;
  }
  return obj;
}

// Seed initial data if Firestore collections are empty
export async function seedInitialFirestoreData(): Promise<{ usersReset: boolean }> {
  let usersReset = false;
  try {
    // 1. Modules
    const modulesSnap = await getDocs(collection(db, 'modules'));
    if (modulesSnap.empty) {
      console.log('Semeando módulos iniciais no Firestore...');
      const batch = writeBatch(db);
      for (const mod of INITIAL_MODULES) {
        batch.set(doc(db, 'modules', mod.id), cleanForFirestore(mod));
      }
      await batch.commit();
    }

    // 2. Users (one-time reset removing all old accounts and creating single admin: admin / admin316)
    const migrationRef = doc(db, 'config', 'migrations');
    const migrationSnap = await getDoc(migrationRef);
    const alreadyResetToAdmin316 =
      migrationSnap.exists() && migrationSnap.data()?.resetUsersToAdmin316 === true;

    const newAdminUser: User = {
      id: 'usr_admin_main',
      name: 'admin',
      email: 'admin@igreja.com',
      password: 'admin316',
      role: 'admin',
      congregation: 'Coordenação Geral de Ensino',
      churchRole: 'Administrador do Sistema',
      isApproved: true,
      joinedAt: new Date().toISOString(),
    };

    const usersSnap = await getDocs(collection(db, 'users'));

    if (!alreadyResetToAdmin316) {
      console.log('Redefinindo contas do sistema para apenas o administrador padrão...');
      const existingIds = usersSnap.docs.map(d => d.id);
      if (existingIds.length > 0) {
        await deleteDocsChunked('users', existingIds);
      }
      await setDoc(doc(db, 'users', newAdminUser.id), cleanForFirestore(newAdminUser));
      await setDoc(
        migrationRef,
        {
          resetUsersToAdmin316: true,
          migratedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      usersReset = true;
    } else if (usersSnap.empty) {
      console.log('Semeando usuário administrador inicial no Firestore...');
      const batch = writeBatch(db);
      for (const usr of INITIAL_USERS) {
        batch.set(doc(db, 'users', usr.id), cleanForFirestore(usr));
      }
      await batch.commit();
    } else {
      const hasAdmin = usersSnap.docs.some(d => d.data()?.role === 'admin');
      if (!hasAdmin) {
        await setDoc(doc(db, 'users', newAdminUser.id), cleanForFirestore(newAdminUser));
      }
    }

    // 3. Pastor Codes
    const codesSnap = await getDocs(collection(db, 'pastorCodes'));
    if (codesSnap.empty) {
      console.log('Semeando códigos de pastores no Firestore...');
      const batch = writeBatch(db);
      for (const code of INITIAL_PASTOR_CODES) {
        batch.set(doc(db, 'pastorCodes', code.id), cleanForFirestore(code));
      }
      await batch.commit();
    }

    // 4. Config
    const configRef = doc(db, 'config', 'settings');
    const configSnap = await getDoc(configRef);
    if (!configSnap.exists()) {
      console.log('Semeando configurações de mensagem e temas no Firestore...');
      await setDoc(configRef, {
        pastorMessage: INITIAL_PASTOR_MESSAGE,
        studentThemeId: DEFAULT_APP_THEMES.studentThemeId,
        pastorThemeId: DEFAULT_APP_THEMES.pastorThemeId,
        adminThemeId: DEFAULT_APP_THEMES.adminThemeId,
      });
    } else {
      const data = configSnap.data();
      if (!data?.studentThemeId || !data?.pastorThemeId || !data?.adminThemeId) {
        await setDoc(configRef, {
          studentThemeId: data?.studentThemeId || DEFAULT_APP_THEMES.studentThemeId,
          pastorThemeId: data?.pastorThemeId || DEFAULT_APP_THEMES.pastorThemeId,
          adminThemeId: data?.adminThemeId || DEFAULT_APP_THEMES.adminThemeId,
        }, { merge: true });
      }
    }
  } catch (error) {
    console.error('Erro ao semear dados iniciais no Firestore:', error);
  }
  return { usersReset };
}

// Firestore Realtime Subscriptions
export function subscribeToModules(onData: (modules: CourseModule[]) => void) {
  return onSnapshot(
    collection(db, 'modules'),
    (snapshot) => {
      const list: CourseModule[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as CourseModule);
      });
      // Sort by order
      list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.GET, 'modules')
  );
}

export function subscribeToUsers(onData: (users: User[]) => void) {
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      const list: User[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as User);
      });
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.GET, 'users')
  );
}

export function subscribeToPastorCodes(onData: (codes: PastorCode[]) => void) {
  return onSnapshot(
    collection(db, 'pastorCodes'),
    (snapshot) => {
      const list: PastorCode[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as PastorCode);
      });
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.GET, 'pastorCodes')
  );
}

export function subscribeToPastorMessage(onData: (msg: string) => void) {
  return onSnapshot(
    doc(db, 'config', 'settings'),
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data && typeof data.pastorMessage === 'string') {
          onData(data.pastorMessage);
        }
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, 'config/settings')
  );
}

export async function getAppThemesFromFirestore(): Promise<AppThemeConfig | null> {
  try {
    const configRef = doc(db, 'config', 'settings');
    const docSnap = await getDoc(configRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      if (data && (data.studentThemeId || data.pastorThemeId || data.adminThemeId)) {
        return {
          studentThemeId: data.studentThemeId || DEFAULT_APP_THEMES.studentThemeId,
          pastorThemeId: data.pastorThemeId || DEFAULT_APP_THEMES.pastorThemeId,
          adminThemeId: data.adminThemeId || DEFAULT_APP_THEMES.adminThemeId,
        };
      }
    }
  } catch (error) {
    console.warn('Erro ao carregar configurações de cor do Firestore:', error);
  }
  return null;
}

export function subscribeToAppThemes(onData: (themes: AppThemeConfig) => void) {
  return onSnapshot(
    doc(db, 'config', 'settings'),
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data) {
          const themes: AppThemeConfig = {
            studentThemeId: data.studentThemeId || DEFAULT_APP_THEMES.studentThemeId,
            pastorThemeId: data.pastorThemeId || DEFAULT_APP_THEMES.pastorThemeId,
            adminThemeId: data.adminThemeId || DEFAULT_APP_THEMES.adminThemeId,
          };
          onData(themes);
        }
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, 'config/settings')
  );
}

export function subscribeToAdConfig(onData: (config: AdConfig) => void) {
  return onSnapshot(
    doc(db, 'config', 'adSettings'),
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as AdConfig;
        if (data) onData(data);
      } else {
        onData(DEFAULT_AD_CONFIG);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, 'config/adSettings')
  );
}

export async function saveAdConfigToFirestore(config: AdConfig) {
  try {
    await setDoc(doc(db, 'config', 'adSettings'), cleanForFirestore(config));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'config/adSettings');
  }
}

export function subscribeToOfferings(onData: (offerings: OfferingRecord[]) => void) {
  return onSnapshot(
    collection(db, 'offerings'),
    (snapshot) => {
      const list: OfferingRecord[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as OfferingRecord);
      });
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.GET, 'offerings')
  );
}

export async function saveOfferingToFirestore(offering: OfferingRecord) {
  try {
    await setDoc(doc(db, 'offerings', offering.id), cleanForFirestore(offering));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `offerings/${offering.id}`);
  }
}

// Firestore Writer Helpers
export async function saveModuleToFirestore(mod: CourseModule) {
  try {
    await setDoc(doc(db, 'modules', mod.id), cleanForFirestore(mod));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `modules/${mod.id}`);
  }
}

export async function saveAllModulesToFirestore(modules: CourseModule[]) {
  try {
    for (const mod of modules) {
      await setDoc(doc(db, 'modules', mod.id), cleanForFirestore(mod));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'modules');
  }
}

export async function saveUserToFirestore(user: User) {
  try {
    await setDoc(doc(db, 'users', user.id), cleanForFirestore(user));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.id}`);
  }
}

export async function saveAllUsersToFirestore(users: User[]) {
  try {
    for (const user of users) {
      await setDoc(doc(db, 'users', user.id), cleanForFirestore(user));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'users');
  }
}

export async function savePastorCodeToFirestore(code: PastorCode) {
  try {
    await setDoc(doc(db, 'pastorCodes', code.id), cleanForFirestore(code));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pastorCodes/${code.id}`);
  }
}

export async function saveAllPastorCodesToFirestore(codes: PastorCode[]) {
  try {
    for (const code of codes) {
      await setDoc(doc(db, 'pastorCodes', code.id), cleanForFirestore(code));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'pastorCodes');
  }
}

export async function savePastorMessageToFirestore(msg: string) {
  try {
    await setDoc(doc(db, 'config', 'settings'), { pastorMessage: msg }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'config/settings');
  }
}

export async function saveAppThemesToFirestore(themes: AppThemeConfig): Promise<boolean> {
  try {
    const configRef = doc(db, 'config', 'settings');
    const cleaned = cleanForFirestore({
      studentThemeId: themes.studentThemeId || DEFAULT_APP_THEMES.studentThemeId,
      pastorThemeId: themes.pastorThemeId || DEFAULT_APP_THEMES.pastorThemeId,
      adminThemeId: themes.adminThemeId || DEFAULT_APP_THEMES.adminThemeId,
    });

    await setDoc(configRef, cleaned, { merge: true });

    // Verificação de sincronização diretamente no Firestore
    const verifySnap = await getDoc(configRef);
    if (verifySnap.exists()) {
      const data = verifySnap.data();
      const isSynced =
        data.studentThemeId === themes.studentThemeId &&
        data.pastorThemeId === themes.pastorThemeId &&
        data.adminThemeId === themes.adminThemeId;

      if (!isSynced) {
        console.warn('Re-sincronizando paletas de cores no Firestore...');
        await setDoc(configRef, cleaned, { merge: true });
      }
    }
    return true;
  } catch (error) {
    console.error('Erro ao salvar paletas no Firestore:', error);
    handleFirestoreError(error, OperationType.WRITE, 'config/settings');
    return false;
  }
}

export async function deleteModuleFromFirestore(moduleId: string) {
  try {
    await deleteDoc(doc(db, 'modules', moduleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `modules/${moduleId}`);
  }
}

export async function syncModulesWithFirestore(modules: CourseModule[]) {
  try {
    const snap = await getDocs(collection(db, 'modules'));
    const currentIds = new Set(modules.map(m => m.id));
    
    const deletePromises: Promise<void>[] = [];
    snap.forEach((docSnap) => {
      if (!currentIds.has(docSnap.id)) {
        deletePromises.push(deleteDoc(doc(db, 'modules', docSnap.id)));
      }
    });
    await Promise.all(deletePromises);

    for (const mod of modules) {
      await setDoc(doc(db, 'modules', mod.id), cleanForFirestore(mod));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'modules');
  }
}

export async function deleteUserFromFirestore(userId: string) {
  try {
    await deleteDoc(doc(db, 'users', userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${userId}`);
  }
}

export function subscribeToAdStats(onData: (stats: AdAnalyticsStats) => void) {
  return onSnapshot(
    doc(db, 'config', 'adStats'),
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as AdAnalyticsStats;
        if (data) onData(data);
      } else {
        onData({
          totalImpressions: 0,
          totalClicks: 0,
          triggersTriggered: {
            lessonCount: 0,
            timeBased: 0,
            afterLogin: 0,
            afterCourseCompletion: 0,
            afterQuiz: 0,
            afterLesson: 0,
          },
          userClicks: {},
        });
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, 'config/adStats')
  );
}

export async function logAdEventInFirestore(
  eventType: 'impression' | 'click',
  triggerType?: 'lessonCount' | 'timeBased' | 'afterLogin' | 'afterCourseCompletion' | 'afterQuiz' | 'afterLesson',
  userId?: string,
  userName?: string,
  userEmail?: string
) {
  try {
    const statsRef = doc(db, 'config', 'adStats');
    const docSnap = await getDoc(statsRef);
    let stats: AdAnalyticsStats = {
      totalImpressions: 0,
      totalClicks: 0,
      triggersTriggered: {
        lessonCount: 0,
        timeBased: 0,
        afterLogin: 0,
        afterCourseCompletion: 0,
        afterQuiz: 0,
        afterLesson: 0,
      },
      userClicks: {},
    };

    if (docSnap.exists()) {
      stats = docSnap.data() as AdAnalyticsStats;
    }

    // Safely verify nested objects
    if (!stats.triggersTriggered) {
      stats.triggersTriggered = {
        lessonCount: 0,
        timeBased: 0,
        afterLogin: 0,
        afterCourseCompletion: 0,
        afterQuiz: 0,
        afterLesson: 0,
      };
    }
    // Make sure afterLesson is initialized if it wasn't present in existing document
    if (stats.triggersTriggered.afterLesson === undefined) {
      stats.triggersTriggered.afterLesson = 0;
    }
    if (!stats.userClicks) {
      stats.userClicks = {};
    }

    if (eventType === 'impression') {
      stats.totalImpressions = (stats.totalImpressions || 0) + 1;
      if (triggerType) {
        stats.triggersTriggered[triggerType] = (stats.triggersTriggered[triggerType] || 0) + 1;
      }
      if (userId) {
        if (!stats.userClicks[userId]) {
          stats.userClicks[userId] = {
            userName: userName || 'Aluno Anônimo',
            userEmail: userEmail || '',
            clicksCount: 0,
            impressionsCount: 0,
          };
        }
        stats.userClicks[userId].impressionsCount = (stats.userClicks[userId].impressionsCount || 0) + 1;
      }
    } else if (eventType === 'click') {
      stats.totalClicks = (stats.totalClicks || 0) + 1;
      if (userId) {
        if (!stats.userClicks[userId]) {
          stats.userClicks[userId] = {
            userName: userName || 'Aluno Anônimo',
            userEmail: userEmail || '',
            clicksCount: 0,
            impressionsCount: 0,
          };
        }
        stats.userClicks[userId].clicksCount = (stats.userClicks[userId].clicksCount || 0) + 1;
      }
    }

    await setDoc(statsRef, cleanForFirestore(stats));
  } catch (error) {
    console.error('Erro ao registrar estatísticas de anúncios no Firestore:', error);
  }
}

const DEFAULT_AD_STATS: AdAnalyticsStats = {
  totalImpressions: 0,
  totalClicks: 0,
  triggersTriggered: {
    lessonCount: 0,
    timeBased: 0,
    afterLogin: 0,
    afterCourseCompletion: 0,
    afterQuiz: 0,
    afterLesson: 0,
  },
  userClicks: {},
};

const BACKUP_BATCH_LIMIT = 350;

function countCourseStats(modules: CourseModule[]) {
  let subModulesCount = 0;
  let lessonsCount = 0;

  for (const mod of modules) {
    const subs = mod.subModules || [];
    subModulesCount += subs.length;
    for (const sm of subs) {
      lessonsCount += (sm.lessons || []).length;
    }
    lessonsCount += (mod.lessons || []).length;
  }

  return { subModulesCount, lessonsCount };
}

export async function createFullSystemBackup(
  exportedBy: User,
  localPreferences?: { readNotifIds?: string[] }
): Promise<SystemBackupPayload> {
  let modules: CourseModule[] = [];
  let users: User[] = [];
  let pastorCodes: PastorCode[] = [];
  let offerings: OfferingRecord[] = [];

  try {
    const snap = await getDocs(collection(db, 'modules'));
    modules = snap.docs.map(d => d.data() as CourseModule);
    modules.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'modules');
  }

  try {
    const snap = await getDocs(collection(db, 'users'));
    users = snap.docs.map(d => d.data() as User);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }

  try {
    const snap = await getDocs(collection(db, 'pastorCodes'));
    pastorCodes = snap.docs.map(d => d.data() as PastorCode);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pastorCodes');
  }

  try {
    const snap = await getDocs(collection(db, 'offerings'));
    offerings = snap.docs.map(d => d.data() as OfferingRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'offerings');
  }

  let settings = {
    pastorMessage: INITIAL_PASTOR_MESSAGE,
    studentThemeId: DEFAULT_APP_THEMES.studentThemeId,
    pastorThemeId: DEFAULT_APP_THEMES.pastorThemeId,
    adminThemeId: DEFAULT_APP_THEMES.adminThemeId,
  };

  try {
    const snap = await getDoc(doc(db, 'config', 'settings'));
    if (snap.exists()) {
      const data = snap.data();
      settings = {
        pastorMessage: typeof data.pastorMessage === 'string' ? data.pastorMessage : INITIAL_PASTOR_MESSAGE,
        studentThemeId: data.studentThemeId || DEFAULT_APP_THEMES.studentThemeId,
        pastorThemeId: data.pastorThemeId || DEFAULT_APP_THEMES.pastorThemeId,
        adminThemeId: data.adminThemeId || DEFAULT_APP_THEMES.adminThemeId,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'config/settings');
  }

  let adSettings: AdConfig = DEFAULT_AD_CONFIG;
  try {
    const snap = await getDoc(doc(db, 'config', 'adSettings'));
    if (snap.exists()) {
      adSettings = snap.data() as AdConfig;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'config/adSettings');
  }

  let adStats: AdAnalyticsStats = DEFAULT_AD_STATS;
  try {
    const snap = await getDoc(doc(db, 'config', 'adStats'));
    if (snap.exists()) {
      adStats = snap.data() as AdAnalyticsStats;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'config/adStats');
  }

  const { subModulesCount, lessonsCount } = countCourseStats(modules);

  const payload: SystemBackupPayload = {
    schemaVersion: 1,
    appName: 'Teclado do Zero - Plataforma EAD',
    databaseId: firebaseConfig.firestoreDatabaseId || '(default)',
    exportedAt: new Date().toISOString(),
    exportedBy: {
      id: exportedBy.id,
      name: exportedBy.name,
      email: exportedBy.email,
    },
    summary: {
      modulesCount: modules.length,
      subModulesCount,
      lessonsCount,
      usersCount: users.length,
      pastorCodesCount: pastorCodes.length,
      offeringsCount: offerings.length,
      adVideosCount: (adSettings.videos || []).length,
    },
    data: {
      modules: cleanForFirestore(modules),
      users: cleanForFirestore(users),
      pastorCodes: cleanForFirestore(pastorCodes),
      offerings: cleanForFirestore(offerings),
      config: cleanForFirestore({
        settings,
        adSettings,
        adStats,
      }),
      localPreferences: localPreferences ? cleanForFirestore(localPreferences) : undefined,
    },
  };

  return cleanForFirestore(payload);
}

export function downloadBackupJsonFile(payload: SystemBackupPayload, prefix = 'backup-sistema-teclado'): string {
  const timestamp = new Date(payload.exportedAt || Date.now())
    .toISOString()
    .replace(/[:.]/g, '-')
    .slice(0, 19);
  const fileName = `${prefix}_${timestamp}.json`;
  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}

export function validateSystemBackupPayload(
  raw: unknown
): { valid: true; payload: SystemBackupPayload } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'O arquivo enviado não contém um objeto JSON válido.' };
  }

  const candidate = raw as Record<string, any>;
  if (typeof candidate.schemaVersion !== 'number' || candidate.schemaVersion < 1) {
    return { valid: false, error: 'Versão de backup ausente ou incompatível. Utilize um arquivo gerado por esta plataforma.' };
  }

  if (!candidate.data || typeof candidate.data !== 'object') {
    return { valid: false, error: 'Estrutura inválida: bloco "data" não encontrado no arquivo de backup.' };
  }

  const { modules, users, pastorCodes, offerings, config } = candidate.data;

  if (!Array.isArray(modules)) {
    return { valid: false, error: 'Estrutura inválida: lista de cursos ("modules") ausente ou corrompida.' };
  }
  if (!Array.isArray(users)) {
    return { valid: false, error: 'Estrutura inválida: lista de usuários ("users") ausente ou corrompida.' };
  }
  if (!Array.isArray(pastorCodes)) {
    return { valid: false, error: 'Estrutura inválida: lista de códigos pastorais ("pastorCodes") ausente ou corrompida.' };
  }
  if (!Array.isArray(offerings)) {
    return { valid: false, error: 'Estrutura inválida: lista de ofertas ("offerings") ausente ou corrompida.' };
  }

  for (const [label, list] of [
    ['cursos', modules],
    ['usuários', users],
    ['códigos pastorais', pastorCodes],
    ['ofertas', offerings],
  ] as const) {
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id.trim()) {
        return {
          valid: false,
          error: `Registro inválido na lista de ${label} (item #${i + 1} sem identificador "id").`,
        };
      }
    }
  }

  if (!config || typeof config !== 'object') {
    return { valid: false, error: 'Estrutura inválida: bloco de configurações ("config") não encontrado.' };
  }

  const normalizedSettings = {
    pastorMessage:
      typeof config.settings?.pastorMessage === 'string'
        ? config.settings.pastorMessage
        : INITIAL_PASTOR_MESSAGE,
    studentThemeId: config.settings?.studentThemeId || DEFAULT_APP_THEMES.studentThemeId,
    pastorThemeId: config.settings?.pastorThemeId || DEFAULT_APP_THEMES.pastorThemeId,
    adminThemeId: config.settings?.adminThemeId || DEFAULT_APP_THEMES.adminThemeId,
  };

  const normalizedAdSettings: AdConfig = config.adSettings && typeof config.adSettings === 'object'
    ? config.adSettings
    : DEFAULT_AD_CONFIG;

  const normalizedAdStats: AdAnalyticsStats = config.adStats && typeof config.adStats === 'object'
    ? config.adStats
    : DEFAULT_AD_STATS;

  const { subModulesCount, lessonsCount } = countCourseStats(modules as CourseModule[]);

  const normalizedPayload: SystemBackupPayload = {
    schemaVersion: candidate.schemaVersion,
    appName: typeof candidate.appName === 'string' ? candidate.appName : 'Teclado do Zero - Plataforma EAD',
    databaseId: typeof candidate.databaseId === 'string' ? candidate.databaseId : '',
    exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : new Date().toISOString(),
    exportedBy: candidate.exportedBy && typeof candidate.exportedBy === 'object'
      ? {
          id: String(candidate.exportedBy.id || ''),
          name: String(candidate.exportedBy.name || 'Administrador'),
          email: String(candidate.exportedBy.email || ''),
        }
      : { id: '', name: 'Administrador', email: '' },
    summary: {
      modulesCount: modules.length,
      subModulesCount,
      lessonsCount,
      usersCount: users.length,
      pastorCodesCount: pastorCodes.length,
      offeringsCount: offerings.length,
      adVideosCount: Array.isArray(normalizedAdSettings.videos) ? normalizedAdSettings.videos.length : 0,
    },
    data: {
      modules: modules as CourseModule[],
      users: users as User[],
      pastorCodes: pastorCodes as PastorCode[],
      offerings: offerings as OfferingRecord[],
      config: {
        settings: normalizedSettings,
        adSettings: normalizedAdSettings,
        adStats: normalizedAdStats,
      },
      localPreferences: candidate.data.localPreferences && typeof candidate.data.localPreferences === 'object'
        ? candidate.data.localPreferences
        : undefined,
    },
  };

  return { valid: true, payload: normalizedPayload };
}

async function deleteDocsChunked(collectionName: string, idsToDelete: string[]) {
  for (let i = 0; i < idsToDelete.length; i += BACKUP_BATCH_LIMIT) {
    const chunk = idsToDelete.slice(i, i + BACKUP_BATCH_LIMIT);
    try {
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, collectionName, id));
      }
      await batch.commit();
    } catch {
      for (const id of chunk) {
        try {
          await deleteDoc(doc(db, collectionName, id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
        }
      }
    }
  }
}

async function writeDocsChunked<T extends { id: string }>(
  collectionName: string,
  items: T[],
  merge = false
) {
  for (let i = 0; i < items.length; i += BACKUP_BATCH_LIMIT) {
    const chunk = items.slice(i, i + BACKUP_BATCH_LIMIT);
    try {
      const batch = writeBatch(db);
      for (const item of chunk) {
        const cleaned = cleanForFirestore(item);
        batch.set(doc(db, collectionName, item.id), cleaned, merge ? { merge: true } : {});
      }
      await batch.commit();
    } catch {
      // Fallback to sequential writes if combined batch payload size is large (e.g. embedded PDFs/images)
      for (const item of chunk) {
        try {
          const cleaned = cleanForFirestore(item);
          await setDoc(doc(db, collectionName, item.id), cleaned, merge ? { merge: true } : {});
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${item.id}`);
        }
      }
    }
  }
}

export interface RestoreBackupResult {
  safetyFileName: string;
  modules: CourseModule[];
  users: User[];
  pastorCodes: PastorCode[];
  offerings: OfferingRecord[];
  pastorMessage: string;
  appThemes: AppThemeConfig;
  adConfig: AdConfig;
  localPreferences?: { readNotifIds?: string[] };
  restoredCounts: {
    modules: number;
    users: number;
    pastorCodes: number;
    offerings: number;
    configs: number;
  };
}

export async function restoreFullSystemBackup(
  payload: SystemBackupPayload,
  options: {
    mode: BackupRestoreMode;
    currentAdminUser: User;
    localPreferences?: { readNotifIds?: string[] };
    onProgress?: (info: BackupProgressInfo) => void;
  }
): Promise<RestoreBackupResult> {
  const { mode, currentAdminUser, localPreferences, onProgress } = options;

  const report = (stage: BackupProgressInfo['stage'], message: string, progressPercent: number) => {
    onProgress?.({ stage, message, progressPercent });
  };

  // 1. Automatic pre-restore safety backup download
  report('safety_backup', 'Gerando e baixando backup de segurança dos dados atuais...', 10);
  const currentSnapshot = await createFullSystemBackup(currentAdminUser, localPreferences);
  const safetyFileName = downloadBackupJsonFile(currentSnapshot, 'backup-seguranca-pre-restauro');

  // Preserve currently authenticated admin user so session & privileges remain active
  const incomingUsers = [...payload.data.users];
  const existingAdminIdx = incomingUsers.findIndex(
    u => u.id === currentAdminUser.id || (u.email && currentAdminUser.email && u.email.toLowerCase() === currentAdminUser.email.toLowerCase())
  );

  if (existingAdminIdx >= 0) {
    incomingUsers[existingAdminIdx] = {
      ...incomingUsers[existingAdminIdx],
      id: currentAdminUser.id,
      role: currentAdminUser.role,
      isApproved: true,
    };
  } else {
    incomingUsers.push({
      ...currentAdminUser,
      isApproved: true,
    });
  }

  // 2. If full replacement mode, remove documents not present in the backup
  if (mode === 'replace') {
    report('clearing', 'Limpando registros extras para restauração completa...', 25);

    const targetModuleIds = new Set(payload.data.modules.map(m => m.id));
    const targetUserIds = new Set(incomingUsers.map(u => u.id));
    const targetCodeIds = new Set(payload.data.pastorCodes.map(c => c.id));
    const targetOfferingIds = new Set(payload.data.offerings.map(o => o.id));

    try {
      const [modSnap, usrSnap, codeSnap, offSnap] = await Promise.all([
        getDocs(collection(db, 'modules')),
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'pastorCodes')),
        getDocs(collection(db, 'offerings')),
      ]);

      await Promise.all([
        deleteDocsChunked('modules', modSnap.docs.map(d => d.id).filter(id => !targetModuleIds.has(id))),
        deleteDocsChunked('users', usrSnap.docs.map(d => d.id).filter(id => !targetUserIds.has(id))),
        deleteDocsChunked('pastorCodes', codeSnap.docs.map(d => d.id).filter(id => !targetCodeIds.has(id))),
        deleteDocsChunked('offerings', offSnap.docs.map(d => d.id).filter(id => !targetOfferingIds.has(id))),
      ]);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'backup-replace-cleanup');
    }
  }

  // 3. Write collections in chunked batches
  report('writing_modules', `Restaurando ${payload.data.modules.length} curso(s) e suas aulas...`, 40);
  await writeDocsChunked('modules', payload.data.modules, mode === 'merge');

  report('writing_users', `Restaurando ${incomingUsers.length} usuário(s) e progressos...`, 56);
  await writeDocsChunked('users', incomingUsers, mode === 'merge');

  report('writing_codes', `Restaurando ${payload.data.pastorCodes.length} código(s) de acesso...`, 70);
  await writeDocsChunked('pastorCodes', payload.data.pastorCodes, mode === 'merge');

  report('writing_offerings', `Restaurando ${payload.data.offerings.length} registro(s) de oferta...`, 82);
  await writeDocsChunked('offerings', payload.data.offerings, mode === 'merge');

  // 4. Write config documents
  report('writing_config', 'Restaurando configurações globais, anúncios e estatísticas...', 90);
  const { settings, adSettings, adStats } = payload.data.config;
  try {
    await setDoc(doc(db, 'config', 'settings'), cleanForFirestore(settings), mode === 'merge' ? { merge: true } : {});
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'config/settings');
  }
  try {
    await setDoc(doc(db, 'config', 'adSettings'), cleanForFirestore(adSettings), mode === 'merge' ? { merge: true } : {});
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'config/adSettings');
  }
  try {
    await setDoc(doc(db, 'config', 'adStats'), cleanForFirestore(adStats), mode === 'merge' ? { merge: true } : {});
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'config/adStats');
  }

  // 5. Read back authoritative state after restore (important for merge mode!)
  report('syncing', 'Sincronizando estado final da plataforma...', 96);
  const finalSnapshot = await createFullSystemBackup(
    currentAdminUser,
    payload.data.localPreferences || localPreferences
  );

  const restoredAppThemes: AppThemeConfig = {
    studentThemeId: finalSnapshot.data.config.settings.studentThemeId,
    pastorThemeId: finalSnapshot.data.config.settings.pastorThemeId,
    adminThemeId: finalSnapshot.data.config.settings.adminThemeId,
  };

  // Sync localStorage cache safely
  try {
    localStorage.setItem('ead_teclado_modules', JSON.stringify(finalSnapshot.data.modules));
    localStorage.setItem('ead_teclado_users', JSON.stringify(finalSnapshot.data.users));
    localStorage.setItem('ead_teclado_codes', JSON.stringify(finalSnapshot.data.pastorCodes));
    localStorage.setItem('ead_teclado_pastor_msg', finalSnapshot.data.config.settings.pastorMessage);
    localStorage.setItem('ead_teclado_app_themes', JSON.stringify(restoredAppThemes));
    localStorage.setItem('ead_teclado_current_userid', currentAdminUser.id);
    if (payload.data.localPreferences?.readNotifIds) {
      localStorage.setItem('ead_teclado_read_notifs', JSON.stringify(payload.data.localPreferences.readNotifIds));
    }
  } catch (e) {
    console.warn('Aviso ao sincronizar cache local pós-restauração:', e);
  }

  report('done', 'Restauração concluída com sucesso!', 100);

  return {
    safetyFileName,
    modules: finalSnapshot.data.modules,
    users: finalSnapshot.data.users,
    pastorCodes: finalSnapshot.data.pastorCodes,
    offerings: finalSnapshot.data.offerings,
    pastorMessage: finalSnapshot.data.config.settings.pastorMessage,
    appThemes: restoredAppThemes,
    adConfig: finalSnapshot.data.config.adSettings,
    localPreferences: payload.data.localPreferences,
    restoredCounts: {
      modules: payload.data.modules.length,
      users: incomingUsers.length,
      pastorCodes: payload.data.pastorCodes.length,
      offerings: payload.data.offerings.length,
      configs: 3,
    },
  };
}



