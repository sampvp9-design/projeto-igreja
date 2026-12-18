import React, { useState, useRef, useMemo } from 'react';
import {
  User,
  CourseModule,
  PastorCode,
  OfferingRecord,
  AdConfig,
  SystemBackupPayload,
  BackupRestoreMode,
  BackupProgressInfo
} from '../types';
import {
  createFullSystemBackup,
  downloadBackupJsonFile,
  validateSystemBackupPayload,
  restoreFullSystemBackup,
  RestoreBackupResult
} from '../lib/firebase';
import {
  Download,
  Upload,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  FileJson,
  RefreshCw,
  Trash2,
  Layers,
  Database
} from 'lucide-react';

interface AdminBackupSectionProps {
  adminUser: User;
  users: User[];
  modules: CourseModule[];
  pastorCodes: PastorCode[];
  offerings: OfferingRecord[];
  adConfig?: AdConfig;
  onBackupRestored?: (result: RestoreBackupResult) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const AdminBackupSection: React.FC<AdminBackupSectionProps> = ({
  adminUser,
  users,
  modules,
  pastorCodes,
  offerings,
  adConfig,
  onBackupRestored,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastExportInfo, setLastExportInfo] = useState<{
    fileName: string;
    exportedAt: string;
    sizeBytes: number;
  } | null>(null);

  // Restore upload & preview state
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [selectedFileSize, setSelectedFileSize] = useState<number>(0);
  const [parsedBackup, setParsedBackup] = useState<SystemBackupPayload | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [restoreMode, setRestoreMode] = useState<BackupRestoreMode>('replace');
  const [isDragging, setIsDragging] = useState(false);

  // Confirmation & execution state
  const [isAwaitingFinalConfirm, setIsAwaitingFinalConfirm] = useState(false);
  const [confirmAcknowledged, setConfirmAcknowledged] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [progressInfo, setProgressInfo] = useState<BackupProgressInfo | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreResult, setRestoreResult] = useState<RestoreBackupResult | null>(null);

  const liveCounts = useMemo(() => {
    let lessonsCount = 0;
    let subModulesCount = 0;
    for (const m of modules) {
      const subs = m.subModules || [];
      subModulesCount += subs.length;
      for (const sm of subs) {
        lessonsCount += (sm.lessons || []).length;
      }
      lessonsCount += (m.lessons || []).length;
    }
    return {
      modules: modules.length,
      subModules: subModulesCount,
      lessons: lessonsCount,
      users: users.length,
      pastorCodes: pastorCodes.length,
      offerings: offerings.length,
      adVideos: adConfig?.videos?.length || 0,
    };
  }, [modules, users, pastorCodes, offerings, adConfig]);

  const getLocalPrefsForBackup = () => {
    try {
      const raw = localStorage.getItem('ead_teclado_read_notifs');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return { readNotifIds: parsed };
      }
    } catch {
      // ignore local storage parse errors
    }
    return undefined;
  };

  const handleExportFullBackup = async () => {
    setIsExporting(true);
    setExportError(null);
    try {
      const payload = await createFullSystemBackup(adminUser, getLocalPrefsForBackup());
      const fileName = downloadBackupJsonFile(payload);
      const sizeBytes = new Blob([JSON.stringify(payload, null, 2)]).size;
      setLastExportInfo({
        fileName,
        exportedAt: payload.exportedAt,
        sizeBytes,
      });
    } catch (err) {
      console.error('Erro ao gerar backup completo:', err);
      setExportError(
        err instanceof Error
          ? 'Não foi possível ler todos os dados do servidor para gerar o backup. Tente novamente.'
          : 'Erro inesperado ao exportar backup.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const processUploadedFile = (file: File) => {
    setUploadError(null);
    setRestoreError(null);
    setRestoreResult(null);
    setIsAwaitingFinalConfirm(false);
    setConfirmAcknowledged(false);

    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      setUploadError('Formato inválido. Selecione um arquivo de backup com extensão .json.');
      setParsedBackup(null);
      setSelectedFileName(null);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result;
        if (typeof text !== 'string') {
          setUploadError('Não foi possível ler o conteúdo do arquivo.');
          return;
        }
        const jsonRaw = JSON.parse(text);
        const validation = validateSystemBackupPayload(jsonRaw);
        if (!validation.valid && 'error' in validation) {
          setUploadError(validation.error);
          setParsedBackup(null);
          setSelectedFileName(null);
          return;
        }
        if ('payload' in validation) {
          setParsedBackup(validation.payload);
          setSelectedFileName(file.name);
          setSelectedFileSize(file.size);
        }
      } catch {
        setUploadError('Arquivo JSON malformado ou corrompido. Verifique se o arquivo não foi editado manualmente.');
        setParsedBackup(null);
        setSelectedFileName(null);
      }
    };
    reader.onerror = () => {
      setUploadError('Erro ao ler o arquivo selecionado do seu dispositivo.');
      setParsedBackup(null);
      setSelectedFileName(null);
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
  };

  const handleClearSelectedFile = () => {
    setParsedBackup(null);
    setSelectedFileName(null);
    setSelectedFileSize(0);
    setUploadError(null);
    setRestoreError(null);
    setIsAwaitingFinalConfirm(false);
    setConfirmAcknowledged(false);
  };

  const handleExecuteRestore = async () => {
    if (!parsedBackup || !confirmAcknowledged || isRestoring) return;

    setIsRestoring(true);
    setRestoreError(null);
    setRestoreResult(null);
    setProgressInfo({
      stage: 'reading',
      message: 'Preparando restauração do sistema...',
      progressPercent: 5,
    });

    try {
      const result = await restoreFullSystemBackup(parsedBackup, {
        mode: restoreMode,
        currentAdminUser: adminUser,
        localPreferences: getLocalPrefsForBackup(),
        onProgress: (info) => setProgressInfo(info),
      });

      setRestoreResult(result);
      setIsAwaitingFinalConfirm(false);
      setConfirmAcknowledged(false);
      onBackupRestored?.(result);
    } catch (err) {
      console.error('Erro ao restaurar backup:', err);
      setProgressInfo({
        stage: 'error',
        message: 'Falha durante a restauração dos dados.',
        progressPercent: 0,
      });
      setRestoreError(
        'Ocorreu um erro ao gravar os dados restaurados no banco. O backup de segurança foi baixado antes da tentativa.'
      );
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Header & Live System Inventory */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-sky-600 shrink-0" />
              <span>Backup Completo & Restauração do Sistema</span>
            </h3>
            <p className="text-xs text-slate-500">
              Salve uma cópia integral de todos os cursos, aulas, atividades, usuários, códigos, ofertas e configurações em arquivo JSON para restaurar quando precisar.
            </p>
          </div>
          <div className="text-xs text-slate-500 font-medium whitespace-nowrap shrink-0">
            Banco ativo · Sincronizado
          </div>
        </div>

        {/* Live Counts Table Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-medium text-slate-500">Cursos</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{liveCounts.modules}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-medium text-slate-500">Módulos</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{liveCounts.subModules}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-medium text-slate-500">Aulas</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{liveCounts.lessons}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-medium text-slate-500">Usuários</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{liveCounts.users}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-medium text-slate-500">Códigos</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{liveCounts.pastorCodes}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-medium text-slate-500">Ofertas</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{liveCounts.offerings}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-medium text-slate-500">Anúncios</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{liveCounts.adVideos}</div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Action Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* LEFT COLUMN: EXPORT BACKUP */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Download className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Exportar Backup Completo</span>
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Gera um arquivo JSON único direto do banco de dados contendo literalmente todos os registros da plataforma.
            </p>
          </div>

          <div className="border-t border-b border-slate-100 py-4 space-y-2 text-xs text-slate-600">
            <div className="font-semibold text-slate-800">O que está incluído no arquivo:</div>
            <ul className="space-y-1.5 text-slate-600">
              <li>• Cursos, submódulos, videoaulas, apostilas em PDF, quizzes e atividades no teclado virtual</li>
              <li>• Todos os alunos, professores, pastores e administradores com senhas, progressos e histórico de acesso</li>
              <li>• Códigos pastorais, limites de uso, aprovações de acesso e registros de ofertas</li>
              <li>• Configurações globais, mensagem pastoral, regras de anúncios, chave PIX e métricas</li>
            </ul>
          </div>

          {exportError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{exportError}</span>
            </div>
          )}

          {lastExportInfo && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Backup baixado com sucesso</span>
              </div>
              <div className="text-emerald-800 font-mono text-[11px] break-all">{lastExportInfo.fileName}</div>
              <div className="text-emerald-700 text-[11px] tabular-nums">
                {formatDateTime(lastExportInfo.exportedAt)} · Tamanho: {formatBytes(lastExportInfo.sizeBytes)}
              </div>
            </div>
          )}

          <button
            id="btn-export-full-backup"
            type="button"
            onClick={handleExportFullBackup}
            disabled={isExporting || isRestoring}
            className="w-full px-5 py-3 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            {isExporting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                <span>Coletando dados do sistema...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 shrink-0" />
                <span>Baixar Backup Completo (.json)</span>
              </>
            )}
          </button>
        </div>

        {/* RIGHT COLUMN: RESTORE BACKUP */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Restaurar Sistema de um Arquivo</span>
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Envie um arquivo de backup JSON gerado pela plataforma para revisar os dados e escolher o modo de restauração.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          {!parsedBackup ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer space-y-2 ${
                isDragging
                  ? 'border-sky-500 bg-sky-50'
                  : 'border-slate-300 bg-slate-50/70 hover:border-sky-400 hover:bg-sky-50/40'
              }`}
            >
              <FileJson className="w-9 h-9 text-sky-600 mx-auto" />
              <div className="text-xs sm:text-sm font-bold text-slate-800">
                Clique para selecionar ou arraste o arquivo .json aqui
              </div>
              <p className="text-[11px] text-slate-500">
                Nenhuma alteração será feita até você revisar o resumo e confirmar.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Loaded File Metadata */}
              <div className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                    <FileJson className="w-4 h-4 text-sky-600 shrink-0" />
                    <span className="truncate">{selectedFileName}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    Exportado em {formatDateTime(parsedBackup.exportedAt)} · {formatBytes(selectedFileSize)} · Por {parsedBackup.exportedBy.name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearSelectedFile}
                  disabled={isRestoring}
                  title="Remover arquivo selecionado"
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-white transition-colors shrink-0 cursor-pointer disabled:opacity-40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Comparison Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-left font-semibold px-3 py-2">Categoria</th>
                      <th className="text-right font-semibold px-3 py-2">No Backup</th>
                      <th className="text-right font-semibold px-3 py-2">Atual no Sistema</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="px-3 py-2 font-medium">Cursos / Módulos / Aulas</td>
                      <td className="px-3 py-2 text-right tabular-nums font-bold text-slate-900">
                        {parsedBackup.summary.modulesCount} / {parsedBackup.summary.subModulesCount} / {parsedBackup.summary.lessonsCount}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-500">
                        {liveCounts.modules} / {liveCounts.subModules} / {liveCounts.lessons}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-medium">Usuários e Progressos</td>
                      <td className="px-3 py-2 text-right tabular-nums font-bold text-slate-900">{parsedBackup.summary.usersCount}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-500">{liveCounts.users}</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-medium">Códigos Pastorais</td>
                      <td className="px-3 py-2 text-right tabular-nums font-bold text-slate-900">{parsedBackup.summary.pastorCodesCount}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-500">{liveCounts.pastorCodes}</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-medium">Registros de Ofertas</td>
                      <td className="px-3 py-2 text-right tabular-nums font-bold text-slate-900">{parsedBackup.summary.offeringsCount}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-500">{liveCounts.offerings}</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-medium">Vídeos de Anúncio & Configs</td>
                      <td className="px-3 py-2 text-right tabular-nums font-bold text-slate-900">{parsedBackup.summary.adVideosCount} anúncios</td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-500">{liveCounts.adVideos} anúncios</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Restore Mode Selector */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800">Escolha como aplicar este backup:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isRestoring}
                    onClick={() => {
                      setRestoreMode('replace');
                      setIsAwaitingFinalConfirm(false);
                      setConfirmAcknowledged(false);
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      restoreMode === 'replace'
                        ? 'border-sky-600 bg-sky-50 text-slate-900'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span>Substituir Tudo</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Remove registros extras e deixa o banco idêntico ao backup.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={isRestoring}
                    onClick={() => {
                      setRestoreMode('merge');
                      setIsAwaitingFinalConfirm(false);
                      setConfirmAcknowledged(false);
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      restoreMode === 'merge'
                        ? 'border-sky-600 bg-sky-50 text-slate-900'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span>Mesclar / Atualizar</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Restaura e atualiza dados do backup mantendo cadastros extras.
                    </p>
                  </button>
                </div>
              </div>

              {/* Automatic Safety Notice */}
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-[11px] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>
                  Proteção automática: antes de restaurar, o sistema fará o download de um <strong>backup de segurança</strong> dos dados atuais e manterá sua sessão de administrador ativa.
                </span>
              </div>

              {/* Double Confirmation Gate */}
              {!isAwaitingFinalConfirm ? (
                <button
                  id="btn-prepare-restore-backup"
                  type="button"
                  disabled={isRestoring}
                  onClick={() => setIsAwaitingFinalConfirm(true)}
                  className={`w-full px-5 py-3 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                    restoreMode === 'replace'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-sky-600 hover:bg-sky-700'
                  }`}
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>
                    {restoreMode === 'replace'
                      ? 'Continuar para Substituição Total'
                      : 'Continuar para Mesclagem'}
                  </span>
                </button>
              ) : (
                <div className={`p-4 rounded-xl border space-y-3 ${
                  restoreMode === 'replace'
                    ? 'border-rose-200 bg-rose-50'
                    : 'border-sky-200 bg-sky-50'
                }`}>
                  <div className={`text-xs font-bold flex items-center gap-1.5 ${
                    restoreMode === 'replace' ? 'text-rose-900' : 'text-sky-900'
                  }`}>
                    <AlertTriangle className={`w-4 h-4 shrink-0 ${
                      restoreMode === 'replace' ? 'text-rose-600' : 'text-sky-600'
                    }`} />
                    <span>
                      {restoreMode === 'replace'
                        ? 'Confirmação de Substituição Total'
                        : 'Confirmação de Mesclagem de Dados'}
                    </span>
                  </div>
                  <p className={`text-[11px] ${
                    restoreMode === 'replace' ? 'text-rose-800' : 'text-sky-800'
                  }`}>
                    {restoreMode === 'replace'
                      ? 'Todos os cursos, usuários, códigos, ofertas e configurações serão substituídos pelo conteúdo deste arquivo (preservando sua conta admin atual e salvando um backup de segurança antes).'
                      : 'Os registros do arquivo serão restaurados e sobrescreverão itens com o mesmo ID, preservando cadastros novos criados depois do backup.'}
                  </p>

                  <label className="flex items-start gap-2 text-xs text-slate-800 font-medium cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={confirmAcknowledged}
                      onChange={(e) => setConfirmAcknowledged(e.target.checked)}
                      disabled={isRestoring}
                      className="mt-0.5 w-4 h-4 text-sky-600 border-slate-300 rounded focus:ring-sky-500"
                    />
                    <span>Confirmo que revisei o resumo acima e desejo executar a restauração agora.</span>
                  </label>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isRestoring}
                      onClick={() => {
                        setIsAwaitingFinalConfirm(false);
                        setConfirmAcknowledged(false);
                      }}
                      className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Voltar
                    </button>
                    <button
                      id="btn-confirm-execute-restore"
                      type="button"
                      disabled={!confirmAcknowledged || isRestoring}
                      onClick={handleExecuteRestore}
                      className={`px-4 py-2 text-xs font-bold text-white rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                        restoreMode === 'replace'
                          ? 'bg-rose-600 hover:bg-rose-700'
                          : 'bg-sky-600 hover:bg-sky-700'
                      }`}
                    >
                      {isRestoring ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                          <span>Restaurando...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Executar Restauração</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {uploadError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          {progressInfo && isRestoring && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                <span>{progressInfo.message}</span>
                <span className="tabular-nums text-sky-700">{progressInfo.progressPercent}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-600 transition-all duration-300"
                  style={{ width: `${progressInfo.progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {restoreError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{restoreError}</span>
            </div>
          )}

          {restoreResult && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs space-y-2">
              <div className="font-bold flex items-center gap-1.5 text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Sistema restaurado com sucesso!</span>
              </div>
              <div className="text-emerald-800 tabular-nums">
                Restaurados: {restoreResult.restoredCounts.modules} curso(s), {restoreResult.restoredCounts.users} usuário(s),{' '}
                {restoreResult.restoredCounts.pastorCodes} código(s), {restoreResult.restoredCounts.offerings} oferta(s) e{' '}
                {restoreResult.restoredCounts.configs} blocos de configuração.
              </div>
              <div className="text-[11px] text-emerald-800">
                Backup de segurança salvo como: <span className="font-mono">{restoreResult.safetyFileName}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
