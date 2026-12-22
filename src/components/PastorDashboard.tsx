import React, { useState } from 'react';
import { User, PastorCode, CourseModule, AppThemeConfig } from '../types';
import { KeyRound, Plus, Copy, Check, Clock, Church, Sparkles, AlertCircle, ShieldCheck, Send, Users, RefreshCw, Search, ChevronDown, ChevronUp, UserCheck, UserX, Trophy, BarChart3, CheckCircle2, FileText, Filter, BookOpen, Award, ExternalLink, AlertTriangle, Printer, Palette } from 'lucide-react';
import { ApprovalDurationModal } from './ApprovalDurationModal';
import { StudentReportModal } from './StudentReportModal';
import { PlatformAnalyticsChart } from './PlatformAnalyticsChart';
import { ClassReportPrintModal } from './ClassReportPrintModal';
import { INITIAL_MODULES } from '../data/mockData';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';
import { getCourseTheme, COURSE_THEMES } from '../utils/courseThemes';
import { formatComingSoonDate, getLessonCompletionMode, getPublishedLessons, isLessonComingSoon, isLessonCompleted, lessonRequiresQuiz } from '../utils/lessonStatus';
import { ExpandableText } from './ExpandableText';

interface PastorDashboardProps {
  pastorUser: User;
  pastorCodes: PastorCode[];
  students: User[];
  pastorMessage: string;
  modules?: CourseModule[];
  appThemes?: AppThemeConfig;
  onGenerateCode: (
    customCode: string, 
    durationHours: number, 
    note: string, 
    maxUses?: number,
    targetCourseIds?: string[],
    targetCourseNames?: string[],
    professorName?: string,
    professorId?: string
  ) => Promise<void>;
  onRevokeCode: (codeId: string) => Promise<void>;
  onSavePastorMessage: (message: string) => Promise<void>;
  onApproveStudentDirectly: (studentId: string, durationHours?: number) => void;
  onRevokeUserAccess?: (studentId: string) => void;
  onToggleAffiliation?: (studentId: string) => void;
  onUpdateAppThemes?: (newThemes: AppThemeConfig) => Promise<void>;
}

export const PastorDashboard: React.FC<PastorDashboardProps> = ({
  pastorUser,
  pastorCodes,
  students,
  pastorMessage,
  modules = INITIAL_MODULES,
  appThemes,
  onGenerateCode,
  onRevokeCode,
  onSavePastorMessage,
  onApproveStudentDirectly,
  onRevokeUserAccess,
  onToggleAffiliation,
  onUpdateAppThemes
}) => {
  const [activeTab, setActiveTab] = useState<'chaves' | 'relatorios' | 'graficos' | 'logins'>('chaves');

  // Reports tab filter state
  const [reportStudentId, setReportStudentId] = useState<string>('all');
  const [reportModuleId, setReportModuleId] = useState<string>('all');
  const [reportStatus, setReportStatus] = useState<'all' | 'completed' | 'perfect' | 'pending'>('all');
  const [modalStudent, setModalStudent] = useState<User | null>(null);
  const [isClassReportOpen, setIsClassReportOpen] = useState(false);
  const [customCode, setCustomCode] = useState('');
  const [durationValue, setDurationValue] = useState<number>(7);
  const [durationUnit, setDurationUnit] = useState<'days' | 'hours'>('days');
  const [maxUsesValue, setMaxUsesValue] = useState<number>(0); // 0 = sem limite
  const [selectedTargetCourse, setSelectedTargetCourse] = useState<string>('all');
  const [note, setNote] = useState('');
  const [generating, setGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Authorized courses for this pastor
  const isGlobalAdmin = pastorUser.role === 'admin';
  const authorizedCourses = modules.filter(m => 
    isGlobalAdmin || 
    m.authorizedPastorIds?.includes(pastorUser.id) || 
    m.authorizedPastorIds?.includes('all') || 
    m.pastorApprovals?.includes(pastorUser.id) ||
    !m.professorId ||
    m.isFree
  );

  // Search & Filters for Student List
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [studentFilterStatus, setStudentFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');

  // Compact listing / Amostragem reduzida states
  const [showAllCodes, setShowAllCodes] = useState(false);
  const [showAllStudents, setShowAllStudents] = useState(false);

  const [messageInput, setMessageInput] = useState(pastorMessage);
  const [savingMsg, setSavingMsg] = useState(false);
  const [msgSavedSuccess, setMsgSavedSuccess] = useState(false);

  // Theme customizer state for Pastor Dashboard
  const [savingPastorTheme, setSavingPastorTheme] = useState(false);
  const [pastorThemeSaveState, setPastorThemeSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [selectedPastorThemeId, setSelectedPastorThemeId] = useState<string>(appThemes?.pastorThemeId || 'nordic_slate');

  React.useEffect(() => {
    if (appThemes?.pastorThemeId) {
      setSelectedPastorThemeId(appThemes.pastorThemeId);
    }
  }, [appThemes?.pastorThemeId]);

  const handleSelectPastorTheme = async (themeId: string) => {
    setSelectedPastorThemeId(themeId);
    if (!onUpdateAppThemes) return;
    setSavingPastorTheme(true);
    setPastorThemeSaveState('saving');
    try {
      const updatedThemes: AppThemeConfig = {
        studentThemeId: appThemes?.studentThemeId || 'nordic_slate',
        pastorThemeId: themeId as any,
        adminThemeId: appThemes?.adminThemeId || 'nordic_slate',
      };
      await onUpdateAppThemes(updatedThemes);
      setPastorThemeSaveState('saved');
      setTimeout(() => setPastorThemeSaveState('idle'), 3500);
    } catch (err) {
      console.error('Erro ao salvar tema do pastor:', err);
      setPastorThemeSaveState('error');
    } finally {
      setSavingPastorTheme(false);
    }
  };

  // Approval modal state
  const [approvingStudent, setApprovingStudent] = useState<User | null>(null);

  const computedCodeHours = durationUnit === 'days' ? Math.max(1, durationValue) * 24 : Math.max(1, durationValue);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);

    const targetCourseIds = selectedTargetCourse === 'all' 
      ? ['all'] 
      : [selectedTargetCourse];

    const selectedObj = modules.find(m => m.id === selectedTargetCourse);
    const targetCourseNames = selectedTargetCourse === 'all' 
      ? ['Todos os Cursos Liberados'] 
      : [selectedObj?.title || 'Curso Específico'];

    const profName = selectedObj?.professorName;
    const profId = selectedObj?.professorId;

    await onGenerateCode(
      customCode, 
      computedCodeHours, 
      note, 
      maxUsesValue,
      targetCourseIds,
      targetCourseNames,
      profName,
      profId
    );
    setGenerating(false);
    setCustomCode('');
    setNote('');
  };

  const handleCopy = (codeText: string, id: string) => {
    navigator.clipboard.writeText(codeText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveMessage = async () => {
    setSavingMsg(true);
    await onSavePastorMessage(messageInput);
    setSavingMsg(false);
    setMsgSavedSuccess(true);
    setTimeout(() => setMsgSavedSuccess(false), 2500);
  };

  const pastorTheme = getCourseTheme(appThemes?.pastorThemeId || 'nordic_slate');

  return (
    <div className="space-y-8 pb-12">
      {/* Pastor Banner */}
      <div className="bg-sky-50 rounded-3xl p-6 sm:p-8 text-slate-900 border-2 border-sky-200 shadow-sm relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-15 pointer-events-none transform translate-x-10 -translate-y-10 text-sky-200">
          <Church className="w-80 h-80" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-100 text-sky-950 rounded-full border border-sky-300 text-xs font-bold">
              <KeyRound className="w-3.5 h-3.5 text-sky-700" />
              <span>Painel Exclusivo do Pastor</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-sky-950 tracking-tight">
              Gerenciador de Acesso à Plataforma
            </h1>
            <p className="text-sm text-slate-800 max-w-xl font-bold">
              Gerencie a liberação de contas dos seus alunos e gere chaves de acesso para a plataforma de teclado.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-sky-200 shrink-0 shadow-xs">
            <div className="flex items-center gap-3">
              <img
                src={pastorUser.avatar}
                alt={pastorUser.name}
                className="w-12 h-12 rounded-full border-2 border-sky-600 object-cover"
              />
              <div>
                <p className="font-bold text-sm text-sky-950">{pastorUser.name}</p>
                <p className="text-xs text-slate-700 font-bold">{pastorUser.congregation}</p>
                <span className="text-[10px] bg-sky-600 text-white font-extrabold px-2 py-0.5 rounded-md mt-1 inline-block">
                  Pastor Responsável
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <HorizontalScrollContainer
        ariaLabel="Abas do painel do pastor"
        className="border-b border-slate-200 pb-3"
        scrollClassName="flex items-center gap-2"
        variant="compact"
      >
        <button
          id="tab-pastor-chaves"
          onClick={() => setActiveTab('chaves')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'chaves'
              ? `${pastorTheme.btnPrimary} ${pastorTheme.btnPrimaryText} shadow-sm`
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>Chaves & Alunos</span>
        </button>

        <button
          id="tab-pastor-relatorios"
          onClick={() => setActiveTab('relatorios')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'relatorios'
              ? `${pastorTheme.btnPrimary} ${pastorTheme.btnPrimaryText} shadow-sm`
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Aba de Relatórios (Filtro por Módulo/Curso)</span>
        </button>

        <button
          id="tab-pastor-graficos"
          onClick={() => setActiveTab('graficos')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'graficos'
              ? `${pastorTheme.btnPrimary} ${pastorTheme.btnPrimaryText} shadow-sm`
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Gráficos de Progresso & Uso</span>
        </button>

        <button
          id="tab-pastor-logins"
          onClick={() => setActiveTab('logins')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'logins'
              ? `${pastorTheme.btnPrimary} ${pastorTheme.btnPrimaryText} shadow-sm`
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Histórico de Logins</span>
        </button>
      </HorizontalScrollContainer>

      {/* TAB 1: GERENCIADOR DE CHAVES & ALUNOS */}
      {activeTab === 'chaves' && (
        <div className="space-y-8 animate-in fade-in duration-200">
          {/* Quick Visualization Dashboard & Engagement Ranking for Affiliated Students */}
      {(() => {
        const affiliatedStudents = students.filter(s => s.affiliatedPastorId === pastorUser.id);
        const activeAffiliatedCount = affiliatedStudents.filter(s => Boolean(s.activeCodeUntil && new Date(s.activeCodeUntil) > new Date())).length;
        
        let totalAffiliatedCompletedLessons = 0;
        let totalAffiliatedQuizzesPassed = 0;
        
        const allCourseLessons = getPublishedLessons((modules || INITIAL_MODULES).flatMap(m => [
          ...(m?.lessons || []),
          ...((m?.subModules || []).flatMap(sm => sm?.lessons || []))
        ]));

        const studentEngagementList = affiliatedStudents.map(st => {
          let completedCount = 0;
          let quizPassedCount = 0;
          const progressObj = st.progress || {};
          allCourseLessons.forEach(les => {
            if (!les?.id) return;
            const p = progressObj[les.id];
            if (isLessonCompleted(les, p)) completedCount++;
            if (lessonRequiresQuiz(les) && p?.quizPassed) quizPassedCount++;
          });
          totalAffiliatedCompletedLessons += completedCount;
          totalAffiliatedQuizzesPassed += quizPassedCount;
          const isActive = Boolean(st.activeCodeUntil && new Date(st.activeCodeUntil) > new Date());
          return {
            student: st,
            completedCount,
            quizPassedCount,
            score: completedCount * 10 + quizPassedCount * 15,
            isActive
          };
        }).sort((a, b) => b.score - a.score);

        return (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-sky-100 text-sky-700 rounded-2xl border border-sky-200">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">Dashboard de Visualização Rápida & Engajamento</h3>
                  <p className="text-xs text-slate-500">Métricas em tempo real dos seus alunos afiliados ({affiliatedStudents.length} alunos vinculados)</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold bg-sky-100 text-sky-900 px-3 py-1 rounded-xl border border-sky-200">
                  {activeAffiliatedCount} Ativos na Plataforma
                </span>
                <span className="text-xs font-bold bg-emerald-100 text-emerald-900 px-3 py-1 rounded-xl border border-emerald-200">
                  {totalAffiliatedCompletedLessons} Aulas Concluídas
                </span>
              </div>
            </div>

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center gap-4">
                <div className="p-3 bg-sky-100 text-sky-600 rounded-xl">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Alunos Afiliados</p>
                  <p className="text-2xl font-black text-slate-900">{affiliatedStudents.length}</p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center gap-4">
                <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Ativos na Plataforma</p>
                  <p className="text-2xl font-black text-slate-900">{activeAffiliatedCount}</p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center gap-4">
                <div className="p-3 bg-sky-100 text-sky-600 rounded-xl">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Aulas Concluídas</p>
                  <p className="text-2xl font-black text-slate-900">{totalAffiliatedCompletedLessons}</p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center gap-4">
                <div className="p-3 bg-sky-100 text-sky-600 rounded-xl">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Quizzes Aprovados</p>
                  <p className="text-2xl font-black text-slate-900">{totalAffiliatedQuizzesPassed}</p>
                </div>
              </div>
            </div>

            {/* Engagement Ranking Section */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-sky-600" />
                  Ranking de Engajamento dos Alunos Afiliados
                </h4>
                <span className="text-xs text-slate-400">Ordenado por pontuação de aulas e quizzes</span>
              </div>

              {studentEngagementList.length > 0 ? (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/50">
                  {studentEngagementList.map((item, idx) => {
                    const isTop3 = idx < 3;
                    return (
                      <div key={item.student.id} className="p-4 flex items-center justify-between gap-4 hover:bg-white transition-colors">
                        <div className="flex items-center gap-3.5">
                          <div className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${
                            idx === 0 ? 'bg-sky-600 text-white shadow-sm' :
                            idx === 1 ? 'bg-sky-200 text-sky-950' :
                            idx === 2 ? 'bg-sky-100 text-sky-800' : 'bg-slate-200 text-slate-600'
                          }`}>
                            #{idx + 1}
                          </div>
                          <img
                            src={item.student.avatar}
                            alt={item.student.name}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-xs sm:text-sm text-slate-900">{item.student.name}</p>
                              {item.isActive && (
                                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                                  Ativo
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500">{item.student.congregation} • {item.student.churchRole || 'Membro'}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 shrink-0">
                          <div className="text-right hidden sm:block">
                            <p className="text-xs font-bold text-slate-800">
                              {Math.floor((item.completedCount * 30 + (item.student.accessHistory || []).reduce((acc: number, h: any) => acc + (h.durationMinutes || 15), 0)) / 60)}h {(item.completedCount * 30 + (item.student.accessHistory || []).reduce((acc: number, h: any) => acc + (h.durationMinutes || 15), 0)) % 60}m estudados
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Último Acesso: {item.student.lastLoginAt ? new Date(item.student.lastLoginAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Nunca acessou'}
                            </p>
                          </div>
                          <div className="px-3 py-1 bg-sky-100 text-sky-900 font-black text-xs rounded-xl border border-sky-200">
                            {item.score} pts
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 bg-slate-50 border border-slate-200 rounded-2xl text-slate-500 text-xs">
                  Nenhum aluno afiliado ao seu pastorado no momento. Use o botão <strong>"+ Afiliar"</strong> na lista geral abaixo para vincular alunos a você.
                </div>
              )}
            </div>
          </div>
        );
      })()}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Generate Code Form (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Real-time Code Generator Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="p-3 bg-sky-100 text-sky-700 rounded-2xl border border-sky-200">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Gerar Código de Acesso à Plataforma</h3>
                <p className="text-xs text-slate-500">Gera um código de liberação para novos alunos se auto-liberarem na plataforma</p>
              </div>
            </div>

            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Código Customizado (Opcional):
                </label>
                <input
                  id="input-pastor-custom-code"
                  type="text"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                  placeholder="Deixe em branco p/ gerar automático"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 uppercase"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Tempo de Acesso Concedido pelo Código:
                </label>
                
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-7">
                    <input
                      id="input-pastor-duration-value"
                      type="number"
                      min="1"
                      max="365"
                      value={durationValue}
                      onChange={(e) => setDurationValue(Math.max(1, parseInt(e.target.value) || 1))}
                      placeholder="Ex: 2, 3, 11..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                    />
                  </div>
                  <div className="col-span-5">
                    <select
                      id="select-pastor-duration-unit"
                      value={durationUnit}
                      onChange={(e) => setDurationUnit(e.target.value as 'days' | 'hours')}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                    >
                      <option value="days">Dias</option>
                      <option value="hours">Horas</option>
                    </select>
                  </div>
                </div>

                {/* Fast Preset Chips */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="text-[10px] text-slate-400 font-semibold self-center mr-1">Atalhos:</span>
                  {[
                    { label: '3 hrs', val: 3, unit: 'hours' },
                    { label: '12 hrs', val: 12, unit: 'hours' },
                    { label: '1 dia', val: 1, unit: 'days' },
                    { label: '2 dias', val: 2, unit: 'days' },
                    { label: '3 dias', val: 3, unit: 'days' },
                    { label: '7 dias', val: 7, unit: 'days' },
                    { label: '11 dias', val: 11, unit: 'days' },
                    { label: '15 dias', val: 15, unit: 'days' },
                    { label: '30 dias', val: 30, unit: 'days' },
                  ].map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setDurationValue(p.val);
                        setDurationUnit(p.unit as 'days' | 'hours');
                      }}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all ${
                        durationValue === p.val && durationUnit === p.unit
                          ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                          : 'bg-slate-100 hover:bg-sky-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="p-2 bg-sky-50 border border-sky-200 rounded-xl text-[11px] text-sky-900 font-medium">
                  Validade total: <strong>{durationValue} {durationUnit === 'days' ? (durationValue === 1 ? 'dia' : 'dias') : (durationValue === 1 ? 'hora' : 'horas')}</strong> ({computedCodeHours} horas)
                </div>
              </div>

              {/* Max Uses Field */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Limite de Alunos que Podem Usar este Código:
                </label>

                <div className="flex items-center gap-2">
                  <input
                    id="input-pastor-max-uses"
                    type="number"
                    min="0"
                    max="500"
                    value={maxUsesValue}
                    onChange={(e) => setMaxUsesValue(Math.max(0, parseInt(e.target.value) || 0))}
                    placeholder="0 para sem limite"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                  <span className="text-xs font-bold text-slate-600 shrink-0 bg-slate-100 px-3 py-2.5 rounded-xl border border-slate-200">
                    {maxUsesValue === 0 ? 'Sem limite' : `${maxUsesValue} aluno(s)`}
                  </span>
                </div>

                {/* Max Uses Shortcuts */}
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <span className="text-[10px] text-slate-400 font-semibold self-center mr-1">Atalhos:</span>
                  {[
                    { label: 'Sem Limite', val: 0 },
                    { label: '1 Aluno', val: 1 },
                    { label: '5 Alunos', val: 5 },
                    { label: '10 Alunos', val: 10 },
                    { label: '20 Alunos', val: 20 },
                    { label: '50 Alunos', val: 50 },
                  ].map((m, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setMaxUsesValue(m.val)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all ${
                        maxUsesValue === m.val
                          ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                          : 'bg-slate-100 hover:bg-sky-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Curso Liberado por Este Código:
                </label>
                <select
                  id="select-pastor-target-course"
                  value={selectedTargetCourse}
                  onChange={(e) => setSelectedTargetCourse(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                >
                  <option value="all">Liberar Todos os Cursos Autorizados ({authorizedCourses.length})</option>
                  {authorizedCourses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.title} {c.professorName ? `(Prof. ${c.professorName})` : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  {selectedTargetCourse === 'all' 
                    ? 'O aluno terá acesso a todos os cursos liberados para você pelo(s) professor(es).'
                    : 'O aluno terá acesso específico a este curso selecionado.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Observação / Identificação do Código:
                </label>
                <input
                  id="input-pastor-code-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ex: Turma de Teclado, Alunos Novos, etc."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
              </div>

              <button
                id="btn-generate-code-submit"
                type="submit"
                disabled={generating}
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>{generating ? 'Gerando Código...' : 'Gerar e Ativar Código de Acesso'}</span>
              </button>
            </form>
          </div>

          {/* Pastoral Message Broadcast Box */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-sky-100 text-sky-700 rounded-xl">
                <Church className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Mensagem Pastoral Aos Alunos</h3>
                <p className="text-xs text-slate-500">Exibida no topo da área de estudo de todos os alunos</p>
              </div>
            </div>

            <textarea
              id="textarea-pastor-message"
              rows={3}
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Digite uma palavra de encorajamento ou recado sobre o louvor..."
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />

            <div className="flex items-center justify-between">
              {msgSavedSuccess ? (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Mensagem atualizada!
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">Visível para todos os alunos</span>
              )}

              <button
                id="btn-save-pastor-message"
                onClick={handleSaveMessage}
                disabled={savingMsg}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{savingMsg ? 'Salvando...' : 'Publicar Mensagem'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Active Codes & Student Approval List (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Codes List */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-sky-600" />
                Códigos de Acesso Criados
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-sky-100 text-sky-900 font-bold px-2.5 py-0.5 rounded-full">
                  {pastorCodes.filter(c => c.status === 'active' && new Date(c.expiresAt) > new Date()).length} Ativo(s)
                </span>
                <span className="text-[11px] text-slate-400 font-semibold">
                  (Total: {pastorCodes.length})
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {(showAllCodes ? pastorCodes : pastorCodes.slice(0, 3)).map((c) => {
                const isActive = c.status === 'active' && new Date(c.expiresAt) > new Date();
                const isLimitReached = c.maxUses && c.maxUses > 0 && c.usagesCount >= c.maxUses;

                return (
                  <div
                    key={c.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isActive && !isLimitReached
                        ? 'bg-sky-50/50 border-sky-200'
                        : isLimitReached
                        ? 'bg-slate-100/80 border-slate-300'
                        : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-lg font-black text-slate-900 bg-white px-3 py-1 rounded-xl border border-slate-300 shadow-xs tracking-wider">
                          {c.code}
                        </span>
                        <button
                           id={`btn-copy-code-${c.id}`}
                           onClick={() => handleCopy(c.code, c.id)}
                           className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                           title="Copiar código para colar no WhatsApp dos alunos"
                        >
                           {copiedId === c.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                           <span>{copiedId === c.id ? 'Copiado!' : 'Copiar'}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {isLimitReached && (
                          <span className="text-[10px] bg-slate-200 text-slate-800 font-extrabold px-2 py-0.5 rounded-full border border-slate-300 uppercase">
                            Esgotado
                          </span>
                        )}
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border uppercase ${
                          isActive && !isLimitReached
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-slate-200 text-slate-600 border-slate-300'
                        }`}>
                          {isActive ? 'Ativo' : 'Expirado / Revogado'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <p className="text-xs text-slate-600 font-medium">{c.note || 'Liberação de Acesso'}</p>
                      {c.targetCourseNames && c.targetCourseNames.length > 0 && !c.targetCourseNames.includes('Todos os Cursos Liberados') ? (
                        <span className="text-[10px] bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded-md border border-sky-200">
                          {c.targetCourseNames.join(', ')}
                        </span>
                      ) : (
                        <span className="text-[10px] bg-sky-100 text-sky-900 font-bold px-2 py-0.5 rounded-md border border-sky-200">
                          Todos os Cursos Liberados
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-200/60 gap-2">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-sky-600" />
                        Expira em: {new Date(c.expiresAt).toLocaleString('pt-BR')} ({c.durationLabel})
                      </span>

                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                          Usos: {c.usagesCount} {c.maxUses && c.maxUses > 0 ? `/ ${c.maxUses} aluno(s)` : 'aluno(s) (Sem limite)'}
                        </span>
                        {isActive && (
                          <button
                            id={`btn-revoke-code-${c.id}`}
                            onClick={() => onRevokeCode(c.id)}
                            className="text-slate-600 hover:text-slate-800 font-bold underline"
                          >
                            Revogar Código
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {pastorCodes.length === 0 && (
                <p className="text-center py-6 text-xs text-slate-400 italic">Nenhum código gerado ainda.</p>
              )}
            </div>

            {/* Collapsible toggle for codes sampling */}
            {pastorCodes.length > 3 && (
              <button
                id="btn-toggle-show-codes"
                onClick={() => setShowAllCodes(!showAllCodes)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1 mt-2"
              >
                {showAllCodes ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                <span>{showAllCodes ? 'Mostrar Menos Códigos' : `Ver Histórico Completo (${pastorCodes.length} Códigos)`}</span>
              </button>
            )}
          </div>

          {/* Student Validation & Direct Pastor Approval List */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Users className="w-5 h-5 text-sky-600" />
                  Alunos da Igreja e Status de Acesso
                </h3>
                <p className="text-xs text-slate-500">Aprove alunos diretamente ou pesquise pelo nome</p>
              </div>

              <span className="text-xs bg-slate-100 text-slate-700 font-bold px-2.5 py-1 rounded-full self-start sm:self-center border border-slate-200">
                {students.length} Aluno(s) Cadastrado(s)
              </span>
            </div>

            {/* Search Input & Status Filter */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="input-search-student-pastor"
                  type="text"
                  value={studentSearchTerm}
                  onChange={(e) => setStudentSearchTerm(e.target.value)}
                  placeholder="Pesquisar aluno por nome ou congregação..."
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <button
                  id="btn-filter-students-all"
                  onClick={() => setStudentFilterStatus('all')}
                  className={`px-3 py-1 rounded-xl border transition-all ${
                    studentFilterStatus === 'all'
                      ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-sky-50'
                  }`}
                >
                  Todos ({students.length})
                </button>
                <button
                  id="btn-filter-students-active"
                  onClick={() => setStudentFilterStatus('active')}
                  className={`px-3 py-1 rounded-xl border transition-all ${
                    studentFilterStatus === 'active'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-sky-50'
                  }`}
                >
                  Liberados ({students.filter(s => Boolean(s.activeCodeUntil && new Date(s.activeCodeUntil) > new Date())).length})
                </button>
                <button
                  id="btn-filter-students-inactive"
                  onClick={() => setStudentFilterStatus('inactive')}
                  className={`px-3 py-1 rounded-xl border transition-all ${
                    studentFilterStatus === 'inactive'
                      ? 'bg-sky-700 text-white border-sky-700 shadow-2xs'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-sky-50'
                  }`}
                >
                  Aguardando ({students.filter(s => !s.activeCodeUntil || new Date(s.activeCodeUntil) <= new Date()).length})
                </button>
              </div>
            </div>

            {/* Filtered & Reduced Sample Student List */}
            {(() => {
              const term = studentSearchTerm.toLowerCase().trim();
              const filtered = students.filter(st => {
                const matchesSearch = !term || st.name.toLowerCase().includes(term) || st.congregation.toLowerCase().includes(term);
                const isActive = Boolean(st.activeCodeUntil && new Date(st.activeCodeUntil) > new Date());
                if (studentFilterStatus === 'active') return matchesSearch && isActive;
                if (studentFilterStatus === 'inactive') return matchesSearch && !isActive;
                return matchesSearch;
              });

              const visible = showAllStudents ? filtered : filtered.slice(0, 4);

              return (
                <div className="space-y-3">
                  <div className="divide-y divide-slate-100">
                    {visible.map((st) => {
                      const isActive = Boolean(st.activeCodeUntil && new Date(st.activeCodeUntil) > new Date());
                      const isAffiliated = st.affiliatedPastorId === pastorUser.id;

                      return (
                        <div key={st.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={st.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                              alt={st.name}
                              className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
                            />
                            <div className="truncate">
                              <div className="flex items-center gap-1.5">
                                <p className="font-bold text-xs text-slate-900 truncate">{st.name}</p>
                                {isAffiliated && (
                                  <span className="text-[9px] bg-sky-100 text-sky-900 font-extrabold px-1.5 py-0.5 rounded border border-sky-200 shrink-0">
                                    Seu Aluno
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">{st.congregation}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {onToggleAffiliation && (
                              <button
                                id={`btn-toggle-affiliate-${st.id}`}
                                onClick={() => onToggleAffiliation(st.id)}
                                className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1 ${
                                  isAffiliated
                                    ? 'bg-sky-100 text-sky-900 border-sky-300 hover:bg-sky-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                                }`}
                                title={isAffiliated ? "Desafiliar do seu pastorado" : "Afiliar aluno ao seu pastorado"}
                              >
                                <Users className="w-3 h-3" />
                                <span>{isAffiliated ? 'Afiliado' : '+ Afiliar'}</span>
                              </button>
                            )}

                            {isActive ? (
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1"
                                  title={`Validade até: ${new Date(st.activeCodeUntil!).toLocaleString('pt-BR')}`}
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  <span>Ativo até {new Date(st.activeCodeUntil!).toLocaleDateString('pt-BR')}</span>
                                </span>

                                <button
                                  id={`btn-renew-student-${st.id}`}
                                  onClick={() => setApprovingStudent(st)}
                                  className="text-[10px] bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold px-2 py-1 rounded-lg border border-sky-300"
                                  title="Alterar ou renovar tempo de acesso"
                                >
                                  Renovar
                                </button>

                                {onRevokeUserAccess && (
                                  <button
                                    id={`btn-revoke-student-${st.id}`}
                                    onClick={() => onRevokeUserAccess(st.id)}
                                    className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-2 py-1 rounded-lg border border-slate-300"
                                  >
                                    Revogar
                                  </button>
                                )}
                              </div>
                            ) : (
                              <button
                                id={`btn-direct-approve-${st.id}`}
                                onClick={() => setApprovingStudent(st)}
                                className="text-[11px] bg-sky-600 hover:bg-sky-700 text-white font-bold px-3 py-1 rounded-xl shadow-xs transition-colors flex items-center gap-1 whitespace-nowrap"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Aprovar Acesso</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {filtered.length === 0 && (
                      <p className="py-6 text-center text-xs text-slate-400 italic">
                        Nenhum aluno encontrado para os critérios informados.
                      </p>
                    )}
                  </div>

                  {/* Collapsible toggle for student list sampling */}
                  {filtered.length > 4 && (
                    <button
                      id="btn-toggle-show-students"
                      onClick={() => setShowAllStudents(!showAllStudents)}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1 mt-2"
                    >
                      {showAllStudents ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      <span>{showAllStudents ? 'Mostrar Menos Alunos' : `Ver Todos os ${filtered.length} Alunos Encontrados`}</span>
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  )}

      {/* TAB 2: RELATÓRIOS POR ALUNO, MÓDULO E CURSO */}
      {activeTab === 'relatorios' && (() => {
        const affiliatedStudents = students.filter(s => s.affiliatedPastorId === pastorUser.id);
        const displayStudents = reportStudentId === 'all'
          ? (affiliatedStudents.length > 0 ? affiliatedStudents : students)
          : students.filter(s => s.id === reportStudentId);

        const displayModules = reportModuleId === 'all'
          ? modules
          : modules.filter(m => m.id === reportModuleId);

        return (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header & Filter Bar */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-sky-600" />
                    Relatório de Progresso por Aluno, Módulo e Curso
                  </h3>
                  <p className="text-xs text-slate-500">
                    Filtre o progresso individual de cada aluno por módulo específico e acompanhe notas de quizzes e conclusões.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
                  <span className="text-xs font-bold bg-sky-100 text-sky-900 px-3 py-1.5 rounded-xl border border-sky-200">
                    {displayStudents.length} Aluno(s) no Filtro
                  </span>
                  <button
                    id="btn-pastor-export-pdf-report"
                    onClick={() => setIsClassReportOpen(true)}
                    className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5 text-white" />
                    <span>Exportar Relatório Geral (PDF)</span>
                  </button>
                </div>
              </div>

              {/* Filters Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Filter 1: Aluno */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-sky-600" />
                    Filtrar por Aluno:
                  </label>
                  <select
                    id="select-report-student"
                    value={reportStudentId}
                    onChange={(e) => setReportStudentId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  >
                    <option value="all">Todos os Alunos ({affiliatedStudents.length > 0 ? 'Afiliados' : 'Gerais'})</option>
                    {students.map(st => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.congregation})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Filter 2: Módulo */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-sky-600" />
                    Filtrar por Módulo/Curso:
                  </label>
                  <select
                    id="select-report-module"
                    value={reportModuleId}
                    onChange={(e) => setReportModuleId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  >
                    <option value="all">Todos os Módulos do Curso ({modules.length})</option>
                    {modules.map(mod => (
                      <option key={mod.id} value={mod.id}>
                        {mod.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Filter 3: Status */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Filter className="w-3.5 h-3.5 text-sky-600" />
                    Status da Aula/Quiz:
                  </label>
                  <select
                    id="select-report-status"
                    value={reportStatus}
                    onChange={(e) => setReportStatus(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  >
                    <option value="all">Todos os Status</option>
                    <option value="completed">Aulas Concluídas / Aprovadas</option>
                    <option value="perfect">Nota Máxima (100%)</option>
                    <option value="pending">Pendentes de Conclusão</option>
                  </select>
                </div>
              </div>
            </div>

            {/* List of Student Reports */}
            <div className="space-y-6">
              {displayStudents.map(student => {
                const progress = student.progress || {};
                const expString = student.activeCodeUntil;
                const isAccessActive = Boolean(expString && new Date(expString) > new Date());

                return (
                  <div key={student.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-6">
                    {/* Header profile */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={student.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                          alt={student.name}
                          className="w-12 h-12 rounded-full object-cover border-2 border-sky-400 shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-slate-900 text-base">{student.name}</h4>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase border ${
                              isAccessActive ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}>
                              {isAccessActive ? 'Acesso Ativo' : 'Acesso Pendente'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">{student.congregation} • {student.churchRole || 'Membro'}</p>
                        </div>
                      </div>

                      <button
                        id={`btn-view-report-card-${student.id}`}
                        onClick={() => setModalStudent(student)}
                        className="px-4 py-2 bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold text-xs rounded-xl border border-sky-200 transition-colors flex items-center gap-2 self-start sm:self-center whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5 text-sky-600" />
                        <span>Visualizar Ficha Imprimível</span>
                      </button>
                    </div>

                    {/* Modules breakdown */}
                    <div className="space-y-6">
                      {displayModules.map(mod => {
                        const lessonsList = [
                          ...(mod.lessons || []),
                          ...((mod.subModules || []).flatMap(sm => sm.lessons || []))
                        ];
                        const publishedLessonsList = getPublishedLessons(lessonsList);
                        const filteredLessons = lessonsList.filter(les => {
                          if (!les?.id) return false;
                          const prog = progress[les.id];
                          if (reportStatus === 'completed') return !isLessonComingSoon(les) && (isLessonCompleted(les, prog) || Boolean(prog?.watchedVideo));
                          if (reportStatus === 'perfect') return lessonRequiresQuiz(les) && prog?.quizScore === 100;
                          if (reportStatus === 'pending') return !isLessonComingSoon(les) && !isLessonCompleted(les, prog);
                          return true;
                        });

                        let modCompletedCount = 0;
                        publishedLessonsList.forEach(l => {
                          if (l?.id && isLessonCompleted(l, progress[l.id])) modCompletedCount++;
                        });
                        const modTotal = publishedLessonsList.length;
                        const modPercentage = modTotal > 0 ? Math.round((modCompletedCount / modTotal) * 100) : 0;

                        return (
                          <div key={mod.id} className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 pb-3">
                              <div>
                                <span className="text-[10px] font-extrabold uppercase bg-sky-100 text-sky-900 px-2 py-0.5 rounded-md">
                                  {mod.level}
                                </span>
                                <h5 className="font-bold text-slate-900 text-sm mt-1">{mod.title}</h5>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="w-28 sm:w-36 bg-slate-200 rounded-full h-2.5 overflow-hidden">
                                  <div className="bg-sky-600 h-2.5 rounded-full" style={{ width: `${modPercentage}%` }} />
                                </div>
                                <span className="text-xs font-extrabold text-slate-700">{modPercentage}% Concluído ({modCompletedCount}/{modTotal})</span>
                              </div>
                            </div>

                            {/* Lessons List */}
                            {filteredLessons.length > 0 ? (
                              <div className="divide-y divide-slate-200/60 border border-slate-200/60 rounded-xl bg-white overflow-hidden">
                                {filteredLessons.map((les) => {
                                  const prog = progress[les.id];
                                  const comingSoon = isLessonComingSoon(les);
                                  const comingSoonDate = formatComingSoonDate(les.comingSoonDate);
                                  const mode = getLessonCompletionMode(les);
                                  const watched = Boolean(prog?.watchedVideo);
                                  const passed = Boolean(prog?.quizPassed);
                                  const done = isLessonCompleted(les, prog);
                                  const score = prog?.quizScore ?? 0;

                                  return (
                                    <div key={les.id} className={`p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${comingSoon ? 'bg-slate-50/80' : 'hover:bg-slate-50/80'}`}>
                                      <div className="space-y-0.5 min-w-0 flex-1">
                                        <p className={`font-bold text-xs sm:text-sm break-words ${comingSoon ? 'text-slate-500' : 'text-slate-900'}`}>{les.title}</p>
                                        {les.subtitle && (
                                          <ExpandableText
                                            text={les.subtitle}
                                            collapsedLines={1}
                                            minCharsForToggle={80}
                                            className="text-[11px] text-slate-500 leading-snug"
                                          />
                                        )}
                                      </div>

                                      {comingSoon ? (
                                        <div className="flex items-center shrink-0">
                                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg border bg-sky-50 text-sky-700 border-sky-200 flex items-center gap-1.5 whitespace-nowrap">
                                            <Clock className="w-3.5 h-3.5" />
                                            <span>{comingSoonDate ? `Em Breve · ${comingSoonDate}` : 'Em Breve'}</span>
                                          </span>
                                        </div>
                                      ) : (
                                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 whitespace-nowrap ${
                                          watched
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                            : mode === 'free'
                                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                                            : 'bg-slate-100 text-slate-500 border-slate-200'
                                        }`}>
                                          {watched ? 'Vídeo Assistido' : mode === 'free' ? 'Vídeo Opcional' : 'Pendente'}
                                        </span>

                                        {mode === 'free' ? (
                                          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 whitespace-nowrap ${
                                            done
                                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                              : 'bg-sky-50 text-sky-800 border-sky-200'
                                          }`}>
                                            {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                                            <span>{done ? 'Concluída (Livre)' : 'Acesso Livre'}</span>
                                          </span>
                                        ) : mode === 'video_only' ? (
                                          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 whitespace-nowrap ${
                                            done
                                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                              : 'bg-sky-50 text-sky-800 border-sky-200'
                                          }`}>
                                            {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                                            <span>{done ? 'Concluída (Só Vídeo)' : 'Só Vídeo'}</span>
                                          </span>
                                        ) : passed ? (
                                          score === 100 ? (
                                            <span className="text-[11px] font-extrabold px-3 py-1 bg-sky-600 text-white rounded-lg border border-sky-700 flex items-center gap-1 shadow-2xs whitespace-nowrap">
                                              <Trophy className="w-3.5 h-3.5 text-white" />
                                              <span>100% Nota Máxima!</span>
                                            </span>
                                          ) : (
                                            <span className="text-[11px] font-bold px-2.5 py-1 bg-emerald-100 text-emerald-900 rounded-lg border border-emerald-300 flex items-center gap-1 whitespace-nowrap">
                                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                              <span>Aprovado ({score}%)</span>
                                            </span>
                                          )
                                        ) : (
                                          <span className="text-[11px] font-medium px-2.5 py-1 bg-slate-100 text-slate-400 rounded-lg border border-slate-200 whitespace-nowrap">
                                            Quiz Pendente
                                          </span>
                                        )}
                                      </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-400 italic text-center py-3">
                                Nenhuma aula neste módulo corresponde aos filtros aplicados.
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {displayStudents.length === 0 && (
                <div className="text-center py-12 bg-white border border-slate-200 rounded-3xl text-slate-500 text-xs">
                  Nenhum aluno encontrado para os filtros selecionados.
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* TAB 3: GRÁFICOS DE DESEMPENHO & USO DA PLATAFORMA */}
      {activeTab === 'graficos' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs animate-in fade-in duration-200">
          <PlatformAnalyticsChart
            students={students.filter(s => s.affiliatedPastorId === pastorUser.id || students.length <= 3)}
            modules={modules}
            title="Dashboard de Gráficos e Desempenho dos Alunos"
            subtitle="Gráficos interativos em tempo real para acompanhar progresso de aulas e uso total da plataforma"
            isPastorView={true}
          />
        </div>
      )}

      {/* TAB 4: HISTÓRICO DE LOGINS */}
      {activeTab === 'logins' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs animate-in fade-in duration-200 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-100 text-sky-900 rounded-full text-xs font-bold mb-1">
                <Clock className="w-3.5 h-3.5 text-sky-700" />
                <span>Auditoria & Acessos</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">Histórico de Login dos Alunos Afiliados</h2>
              <p className="text-xs text-slate-500">Acompanhe os horários de acesso recentes, frequência e sessões dos alunos da sua congregação.</p>
            </div>
            
            <div className="text-xs font-bold px-3.5 py-2 bg-slate-100 text-slate-700 rounded-xl border border-slate-200">
              Total de Alunos: {students.filter(s => s.affiliatedPastorId === pastorUser.id || students.length <= 3).length}
            </div>
          </div>

          <HorizontalScrollContainer ariaLabel="Tabela de histórico de logins">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-extrabold text-[11px] uppercase tracking-wider">
                  <th className="pb-3 px-3">Aluno</th>
                  <th className="pb-3 px-3">Congregação</th>
                  <th className="pb-3 px-3">Último Acesso</th>
                  <th className="pb-3 px-3">Status Atual</th>
                  <th className="pb-3 px-3">Histórico Recente de Sessões</th>
                  <th className="pb-3 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {students
                  .filter(s => s.affiliatedPastorId === pastorUser.id || students.length <= 3)
                  .map((student) => {
                    const isOnlineRecently = student.lastLoginAt && (new Date().getTime() - new Date(student.lastLoginAt).getTime() < 24 * 60 * 60 * 1000);
                    const history = student.accessHistory || [];
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-3 font-bold text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={student.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.email}`}
                              alt={student.name}
                              className="w-9 h-9 rounded-full border border-slate-200 object-cover shrink-0"
                            />
                            <div>
                              <p className="font-extrabold text-slate-900">{student.name}</p>
                              <p className="text-[11px] text-slate-400 font-normal">{student.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-3 font-semibold text-slate-600">
                          <span className="px-2.5 py-1 bg-slate-100 rounded-lg text-slate-700 border border-slate-200">
                            {student.congregation || 'Igreja Local'}
                          </span>
                        </td>
                        <td className="py-4 px-3">
                          {student.lastLoginAt ? (
                            <div className="space-y-0.5">
                              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-full ${isOnlineRecently ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                                {new Date(student.lastLoginAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })} às {new Date(student.lastLoginAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {isOnlineRecently && (
                                <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 inline-block">
                                  Acesso Recente
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Nunca acessou</span>
                          )}
                        </td>
                        <td className="py-4 px-3">
                          {student.activeCodeUntil && new Date(student.activeCodeUntil) > new Date() ? (
                            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 rounded-lg text-[11px] font-extrabold border border-emerald-300 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Liberado</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 bg-slate-100 text-slate-500 rounded-lg text-[11px] font-bold border border-slate-200 inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              <span>Pendente</span>
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-3">
                          {history.length > 0 ? (
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {history.slice(0, 3).map((sess, i) => (
                                <span
                                  key={sess.id || i}
                                  className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                                    i === 0
                                      ? 'bg-sky-100 text-sky-950 font-bold border border-sky-300 shadow-2xs'
                                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                                  }`}
                                  title={`Login em ${new Date(sess.loginAt).toLocaleString('pt-BR')}`}
                                >
                                  {new Date(sess.loginAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ({new Date(sess.loginAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})
                                </span>
                              ))}
                              {history.length > 3 && (
                                <span className="text-[10px] text-slate-400 font-bold self-center">
                                  +{history.length - 3} sessões
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">Sem registro de sessão</span>
                          )}
                        </td>
                        <td className="py-4 px-3 text-right">
                          <button
                            onClick={() => setModalStudent(student)}
                            className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 rounded-xl text-xs font-bold transition-colors border border-sky-200 inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <span>Ver Relatório</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </HorizontalScrollContainer>
        </div>
      )}

      {/* Mandatory Duration Approval Modal */}
      <ApprovalDurationModal
        isOpen={Boolean(approvingStudent)}
        onClose={() => setApprovingStudent(null)}
        onConfirm={(durationHours) => {
          if (approvingStudent) {
            onApproveStudentDirectly(approvingStudent.id, durationHours);
          }
          setApprovingStudent(null);
        }}
        student={approvingStudent}
      />

      {/* Student Printable Report Modal */}
      <StudentReportModal
        isOpen={Boolean(modalStudent)}
        onClose={() => setModalStudent(null)}
        student={modalStudent}
        modules={modules}
      />

      {/* Class Printable PDF Report Modal */}
      <ClassReportPrintModal
        isOpen={isClassReportOpen}
        onClose={() => setIsClassReportOpen(false)}
        students={students.filter(s => s.affiliatedPastorId === pastorUser.id).length > 0
          ? students.filter(s => s.affiliatedPastorId === pastorUser.id)
          : students
        }
        modules={modules}
        pastorName={pastorUser.name}
        congregation={pastorUser.congregation}
      />
    </div>
  );
};
