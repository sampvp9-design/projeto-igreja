import React, { useState, useEffect, useMemo } from 'react';
import { User, AdConfig, AdVideoItem, OfferingRecord, AdAnalyticsStats } from '../types';
import { HeartHandshake, Plus, Edit, Trash2, CheckCircle2, XCircle, Sparkles, Youtube, DollarSign, Clock, ShieldCheck, Save, Copy, AlertCircle, ArrowUp, ArrowDown, BarChart3, Users, MousePointerClick, RefreshCw, Search } from 'lucide-react';
import { extractYouTubeVideoId, formatYouTubeWatchUrl } from '../utils/youtube';
import { subscribeToAdStats } from '../lib/firebase';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';
import { ExpandableText } from './ExpandableText';

interface AdminAdSectionProps {
  adConfig: AdConfig;
  offerings: OfferingRecord[];
  students: User[];
  onSaveAdConfig: (updatedConfig: AdConfig) => Promise<void>;
  onApproveOffering: (offeringId: string) => Promise<void>;
  onRejectOffering: (offeringId: string) => Promise<void>;
  onAddManualOffering: (studentId: string, amountReais: number, note: string) => Promise<void>;
}

export const AdminAdSection: React.FC<AdminAdSectionProps> = ({
  adConfig,
  offerings = [],
  students = [],
  onSaveAdConfig,
  onApproveOffering,
  onRejectOffering,
  onAddManualOffering
}) => {
  // Local config form state
  const [enabled, setEnabled] = useState<boolean>(adConfig.enabled);
  const [frequencyLessons, setFrequencyLessons] = useState<number>(adConfig.frequencyLessons || 1);
  const [centsPerAdFreeDay, setCentsPerAdFreeDay] = useState<number>(adConfig.centsPerAdFreeDay || 10);
  const [pixKey, setPixKey] = useState<string>(adConfig.pixKey || '');
  const [videos, setVideos] = useState<AdVideoItem[]>(adConfig.videos || []);
  const [adOrderMode, setAdOrderMode] = useState<'sequential' | 'random'>(adConfig.adOrderMode || 'sequential');
  const [disableContributionMessages, setDisableContributionMessages] = useState<boolean>(adConfig.disableContributionMessages ?? false);

  // Trigger states
  const [lessonCountEnabled, setLessonCountEnabled] = useState<boolean>(adConfig.triggerModes?.lessonCountEnabled ?? true);
  const [timeBasedEnabled, setTimeBasedEnabled] = useState<boolean>(adConfig.triggerModes?.timeBasedEnabled ?? false);
  const [afterLoginEnabled, setAfterLoginEnabled] = useState<boolean>(adConfig.triggerModes?.afterLoginEnabled ?? false);
  const [afterCourseCompletionEnabled, setAfterCourseCompletionEnabled] = useState<boolean>(adConfig.triggerModes?.afterCourseCompletionEnabled ?? false);
  const [afterQuizEnabled, setAfterQuizEnabled] = useState<boolean>(adConfig.triggerModes?.afterQuizEnabled ?? false);
  const [afterLessonEnabled, setAfterLessonEnabled] = useState<boolean>(adConfig.triggerModes?.afterLessonEnabled ?? false);

  const [timeBasedIntervalValue, setTimeBasedIntervalValue] = useState<number>(adConfig.timeBasedIntervalValue || 3);
  const [timeBasedIntervalUnit, setTimeBasedIntervalUnit] = useState<'seconds' | 'minutes' | 'hours'>(adConfig.timeBasedIntervalUnit || 'minutes');

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  // Ad Video Modal State
  const [editingVideo, setEditingVideo] = useState<AdVideoItem | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDesc, setVideoDesc] = useState('');
  const [videoYtUrl, setVideoYtUrl] = useState('');
  const [videoDuration, setVideoDuration] = useState<number>(15);
  const [videoSkipSeconds, setVideoSkipSeconds] = useState<number>(5);
  const [videoAllowedTriggers, setVideoAllowedTriggers] = useState<('lessonCount' | 'timeBased' | 'afterLogin' | 'afterCourseCompletion' | 'afterQuiz' | 'afterLesson')[]>([
    'lessonCount', 'timeBased', 'afterLogin', 'afterCourseCompletion', 'afterQuiz', 'afterLesson'
  ]);

  // Manual Offering Modal State
  const [showManualModal, setShowManualModal] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [manualAmount, setManualAmount] = useState<number>(1.00);
  const [manualNote, setManualNote] = useState('Oferta registrada diretamente pelo Admin');
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);

  // Ad analytics real-time state
  const [adStats, setAdStats] = useState<AdAnalyticsStats>({
    totalImpressions: 0,
    totalClicks: 0,
    triggersTriggered: {
      lessonCount: 0,
      timeBased: 0,
      afterLogin: 0,
      afterCourseCompletion: 0,
      afterQuiz: 0,
      afterLesson: 0
    },
    userClicks: {}
  });
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  // Subscribe to ad stats in real-time
  useEffect(() => {
    const unsubscribe = subscribeToAdStats((data) => {
      if (data) {
        setAdStats({
          totalImpressions: data.totalImpressions || 0,
          totalClicks: data.totalClicks || 0,
          triggersTriggered: {
            lessonCount: data.triggersTriggered?.lessonCount || 0,
            timeBased: data.triggersTriggered?.timeBased || 0,
            afterLogin: data.triggersTriggered?.afterLogin || 0,
            afterCourseCompletion: data.triggersTriggered?.afterCourseCompletion || 0,
            afterQuiz: data.triggersTriggered?.afterQuiz || 0,
            afterLesson: data.triggersTriggered?.afterLesson || 0,
          },
          userClicks: data.userClicks || {}
        });
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync state if props change
  React.useEffect(() => {
    setEnabled(adConfig.enabled);
    setFrequencyLessons(adConfig.frequencyLessons || 1);
    setCentsPerAdFreeDay(adConfig.centsPerAdFreeDay || 10);
    setPixKey(adConfig.pixKey || '');
    setVideos(adConfig.videos || []);
    setAdOrderMode(adConfig.adOrderMode || 'sequential');
    setDisableContributionMessages(adConfig.disableContributionMessages ?? false);
    setLessonCountEnabled(adConfig.triggerModes?.lessonCountEnabled ?? true);
    setTimeBasedEnabled(adConfig.triggerModes?.timeBasedEnabled ?? false);
    setAfterLoginEnabled(adConfig.triggerModes?.afterLoginEnabled ?? false);
    setAfterCourseCompletionEnabled(adConfig.triggerModes?.afterCourseCompletionEnabled ?? false);
    setAfterQuizEnabled(adConfig.triggerModes?.afterQuizEnabled ?? false);
    setAfterLessonEnabled(adConfig.triggerModes?.afterLessonEnabled ?? false);
    setTimeBasedIntervalValue(adConfig.timeBasedIntervalValue || 3);
    setTimeBasedIntervalUnit(adConfig.timeBasedIntervalUnit || 'minutes');
  }, [adConfig]);

  const handleSaveConfigForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(null);
    try {
      const updatedConfig: AdConfig = {
        enabled,
        frequencyLessons: Math.max(1, Number(frequencyLessons) || 1),
        centsPerAdFreeDay: Math.max(1, Number(centsPerAdFreeDay) || 10),
        pixKey: pixKey.trim(),
        videos,
        adOrderMode,
        disableContributionMessages,
        triggerModes: {
          lessonCountEnabled,
          timeBasedEnabled,
          afterLoginEnabled,
          afterCourseCompletionEnabled,
          afterQuizEnabled,
          afterLessonEnabled
        },
        timeBasedIntervalValue: Math.max(1, Number(timeBasedIntervalValue) || 3),
        timeBasedIntervalUnit
      };
      await onSaveAdConfig(updatedConfig);
      setSaveSuccess('Configurações do sistema de anúncios e regras de oferta salvas com sucesso!');
      setTimeout(() => setSaveSuccess(null), 4000);
    } catch (err) {
      console.error('Erro ao salvar anúncios:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenNewVideoModal = () => {
    setEditingVideo(null);
    setVideoTitle('');
    setVideoDesc('');
    setVideoYtUrl('');
    setVideoDuration(15);
    setVideoSkipSeconds(5);
    setVideoAllowedTriggers([
      'lessonCount', 'timeBased', 'afterLogin', 'afterCourseCompletion', 'afterQuiz', 'afterLesson'
    ]);
    setShowVideoModal(true);
  };

  const handleOpenEditVideoModal = (v: AdVideoItem) => {
    setEditingVideo(v);
    setVideoTitle(v.title);
    setVideoDesc(v.description || '');
    setVideoYtUrl(v.youtubeUrl || formatYouTubeWatchUrl(v.youtubeVideoId));
    setVideoDuration(v.durationSeconds || 15);
    setVideoSkipSeconds(v.skipAfterSeconds || 5);
    setVideoAllowedTriggers(v.allowedTriggers && v.allowedTriggers.length > 0 ? v.allowedTriggers : [
      'lessonCount', 'timeBased', 'afterLogin', 'afterCourseCompletion', 'afterQuiz', 'afterLesson'
    ]);
    setShowVideoModal(true);
  };

  const handleSaveVideoModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoTitle.trim() || !videoYtUrl.trim()) return;

    const ytId = extractYouTubeVideoId(videoYtUrl) || videoYtUrl.trim();

    let updatedList: AdVideoItem[];
    if (editingVideo) {
      updatedList = videos.map(v => v.id === editingVideo.id ? {
        ...v,
        title: videoTitle.trim(),
        description: videoDesc.trim(),
        youtubeUrl: videoYtUrl.trim(),
        youtubeVideoId: ytId,
        durationSeconds: Number(videoDuration) || 15,
        skipAfterSeconds: Number(videoSkipSeconds) || 5,
        allowedTriggers: videoAllowedTriggers
      } : v);
    } else {
      const newVideo: AdVideoItem = {
        id: `ad_vid_${Date.now()}`,
        title: videoTitle.trim(),
        description: videoDesc.trim(),
        youtubeUrl: videoYtUrl.trim(),
        youtubeVideoId: ytId,
        durationSeconds: Number(videoDuration) || 15,
        skipAfterSeconds: Number(videoSkipSeconds) || 5,
        allowedTriggers: videoAllowedTriggers
      };
      updatedList = [...videos, newVideo];
    }

    setVideos(updatedList);
    setShowVideoModal(false);
  };

  const handleDeleteVideo = (id: string) => {
    setVideos(videos.filter(v => v.id !== id));
  };

  const handleMoveVideo = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === videos.length - 1) return;
    
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const updatedList = [...videos];
    const temp = updatedList[index];
    updatedList[index] = updatedList[targetIndex];
    updatedList[targetIndex] = temp;
    
    setVideos(updatedList);
  };

  const handleSubmitManualOffering = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || manualAmount <= 0) return;
    setIsSubmittingManual(true);
    try {
      await onAddManualOffering(selectedStudentId, manualAmount, manualNote);
      setShowManualModal(false);
      setSelectedStudentId('');
      setManualAmount(1.00);
      setManualNote('Oferta registrada diretamente pelo Admin');
    } catch (err) {
      console.error('Erro ao lançar oferta manual:', err);
    } finally {
      setIsSubmittingManual(false);
    }
  };

  // Rule simulation helper
  const simValue = 1.00;
  const simDays = Math.floor((simValue * 100) / (centsPerAdFreeDay || 10));

  return (
    <div className="space-y-8 animate-in fade-in duration-150">
      
      {/* Title & Banner */}
      <div className="p-6 bg-sky-50 border border-sky-200 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-100 text-sky-800 border border-sky-200 text-xs font-black rounded-full">
            <HeartHandshake className="w-3.5 h-3.5 text-sky-600" />
            <span>Regra de Ofertas e Manutenção da Obra</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Gestão do Sistema de Apoio & Isenção por Ofertas
          </h2>
          <p className="text-xs text-slate-600 max-w-2xl font-medium">
            Alunos sem o código do pastor verão mensagens voluntárias para ajudar a manter o projeto de pé nos cursos gratuitos. Cursos pagos são isentos. Cada oferta solidária concede dias de isenção!
          </p>
        </div>

        <button
          onClick={() => setShowManualModal(true)}
          className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-2xl shadow-xs transition-all flex items-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <DollarSign className="w-4 h-4" />
          <span>Lançar Oferta de Aluno</span>
        </button>
      </div>

      {/* 📊 REAL-TIME AD MONITORING DASHBOARD */}
      <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <h3 className="font-extrabold text-slate-950 text-base flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-sky-600" />
              <span>Painel de Monitoramento de Mensagens de Apoio</span>
            </h3>
            <p className="text-xs text-slate-500 font-semibold">
              Métricas de exibições de vídeos institucionais de incentivo e cliques de apoio por usuário em tempo real.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[10px] bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1 rounded-full font-bold">
            <RefreshCw className="w-3 h-3 animate-spin text-sky-600 shrink-0" />
            <span>Atualização Automática Ativa</span>
          </div>
        </div>

        {/* METRICS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
            <div className="p-3 bg-slate-100 text-slate-700 rounded-xl">
              <Youtube className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Exibições de Apoio</span>
              <p className="text-xl font-black text-slate-950 leading-none mt-1">{adStats.totalImpressions || 0}</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
            <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
              <MousePointerClick className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Cliques de Apoio</span>
              <p className="text-xl font-black text-slate-950 leading-none mt-1">{adStats.totalClicks || 0}</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Taxa de Interação (CTR)</span>
              <p className="text-xl font-black text-slate-950 leading-none mt-1">
                {adStats.totalImpressions > 0 
                  ? ((adStats.totalClicks / adStats.totalImpressions) * 100).toFixed(1) 
                  : '0.0'}%
              </p>
            </div>
          </div>
        </div>

        {/* TRIGGERS PERFORMANCE & FREQUENCY Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Frequência e Ativações por Regra / Gatilho</h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Lesson Count */}
            <div className="bg-slate-50/50 border border-slate-200/60 p-3.5 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Aulas Assistidas</span>
                <span className="bg-sky-100 text-sky-800 text-[10px] px-2 py-0.5 rounded-md font-black">
                  {adStats.triggersTriggered?.lessonCount || 0}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium leading-relaxed">Frequência definida: a cada {frequencyLessons} aula(s).</p>
            </div>

            {/* Time Based */}
            <div className="bg-slate-50/50 border border-slate-200/60 p-3.5 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Tempo Periódico</span>
                <span className="bg-sky-100 text-sky-800 text-[10px] px-2 py-0.5 rounded-md font-black">
                  {adStats.triggersTriggered?.timeBased || 0}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium leading-relaxed">Intervalo definido: {timeBasedIntervalValue} {timeBasedIntervalUnit === 'minutes' ? 'minutos' : timeBasedIntervalUnit === 'seconds' ? 'segundos' : 'horas'}.</p>
            </div>

            {/* After Login */}
            <div className="bg-slate-50/50 border border-slate-200/60 p-3.5 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Ao Efetuar Login</span>
                <span className="bg-sky-100 text-sky-800 text-[10px] px-2 py-0.5 rounded-md font-black">
                  {adStats.triggersTriggered?.afterLogin || 0}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium leading-relaxed">Exibição imediata de um anúncio após login do aluno.</p>
            </div>

            {/* After Quiz */}
            <div className="bg-slate-50/50 border border-slate-200/60 p-3.5 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Quiz Finalizado</span>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded-md font-black">
                  {adStats.triggersTriggered?.afterQuiz || 0}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium leading-relaxed">Acionado logo após concluir um questionário.</p>
            </div>

            {/* After Course Completion */}
            <div className="bg-slate-50/50 border border-slate-200/60 p-3.5 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Curso Concluído</span>
                <span className="bg-sky-100 text-sky-800 text-[10px] px-2 py-0.5 rounded-md font-black">
                  {adStats.triggersTriggered?.afterCourseCompletion || 0}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium leading-relaxed">Acionado quando o aluno completa 100% de progresso.</p>
            </div>

            {/* After Lesson completion */}
            <div className="bg-slate-50/50 border border-slate-200/60 p-3.5 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Aula Concluída</span>
                <span className="bg-sky-100 text-sky-800 text-[10px] px-2 py-0.5 rounded-md font-black">
                  {adStats.triggersTriggered?.afterLesson || 0}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium leading-relaxed">Acionado quando o aluno assiste o vídeo da aula.</p>
            </div>
          </div>
        </div>

        {/* USER ACTIVITY TABLE */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-slate-500" />
              <span>Volume de Cliques e Exibições por Usuário</span>
            </h4>

            {/* Search filter for students */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar aluno por nome ou e-mail..."
                value={studentSearchQuery}
                onChange={(e) => setStudentSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          <HorizontalScrollContainer
            ariaLabel="Tabela de cliques em anúncios"
            className="border border-slate-100 rounded-xl p-1"
            scrollClassName="max-h-80 overflow-y-auto"
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-[10px] uppercase font-extrabold text-slate-500">
                  <th className="p-3">Nome / E-mail</th>
                  <th className="p-3 text-center">Exibições</th>
                  <th className="p-3 text-center">Cliques</th>
                  <th className="p-3 text-center">Taxa (CTR)</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const items = Object.entries(adStats.userClicks || {}).map(([userId, details]) => ({
                    userId,
                    ...details
                  }));

                  // If no records in db, use current active students list to pre-populate with 0s so it doesn't look empty
                  const displayItems = items.length > 0 ? items : students.map(st => ({
                    userId: st.id,
                    userName: st.name,
                    userEmail: st.email || '',
                    impressionsCount: 0,
                    clicksCount: 0
                  }));

                  // Filter items based on search query
                  const filteredItems = displayItems.filter(item => 
                    item.userName.toLowerCase().includes(studentSearchQuery.toLowerCase()) || 
                    item.userEmail.toLowerCase().includes(studentSearchQuery.toLowerCase())
                  );

                  // Sort by clicks count descending
                  const sortedItems = [...filteredItems].sort((a, b) => (b.clicksCount || 0) - (a.clicksCount || 0));

                  if (sortedItems.length === 0) {
                    return (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-xs text-slate-400 font-semibold">
                          Nenhum aluno encontrado correspondente à pesquisa.
                        </td>
                      </tr>
                    );
                  }

                  return sortedItems.map((item) => {
                    const ctr = item.impressionsCount > 0 
                      ? ((item.clicksCount / item.impressionsCount) * 100).toFixed(1) 
                      : '0.0';

                    return (
                      <tr key={item.userId} className="border-b border-slate-100 text-xs text-slate-700 hover:bg-slate-50/50 transition-colors">
                        <td className="p-3">
                          <p className="font-bold text-slate-900">{item.userName}</p>
                          <p className="text-[10px] text-slate-400 font-medium">{item.userEmail}</p>
                        </td>
                        <td className="p-3 text-center font-bold text-slate-800">
                          {item.impressionsCount || 0}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold ${
                            (item.clicksCount || 0) > 0 
                              ? 'bg-sky-100 text-sky-800' 
                              : 'bg-slate-100 text-slate-500'
                          }`}>
                            {item.clicksCount || 0} cliques
                          </span>
                        </td>
                        <td className="p-3 text-center font-extrabold text-slate-800">
                          {ctr}%
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </HorizontalScrollContainer>
        </div>
      </div>

      {/* Main Form: General Settings */}
      <form onSubmit={handleSaveConfigForm} className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-600" />
            <span>Configurações Gerais de Exibição de Anúncios</span>
          </h3>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-3.5 py-1.5 rounded-xl border border-slate-200">
              <input
                type="checkbox"
                checked={disableContributionMessages}
                onChange={(e) => setDisableContributionMessages(e.target.checked)}
                className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
              />
              <span className="text-xs font-bold text-slate-800">
                {disableContributionMessages ? 'Contribuição DESATIVADA' : 'Contribuição ATIVADA'}
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-3.5 py-1.5 rounded-xl border border-slate-200">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
              />
              <span className="text-xs font-bold text-slate-800">
                {enabled ? 'Anúncios ATIVADOS' : 'Anúncios DESATIVADOS'}
              </span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Frequency */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">
              Frequência de Exibição (Aulas Gratuitas):
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="10"
                value={frequencyLessons}
                onChange={(e) => setFrequencyLessons(parseInt(e.target.value) || 1)}
                className="w-full bg-slate-50 text-slate-900 font-extrabold text-sm px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <span className="text-xs text-slate-500 font-bold shrink-0">aula(s)</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Exibe um anúncio a cada N aulas assistidas de um curso gratuito.
            </p>
          </div>

          {/* Rule Cents Per Day */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">
              Regra de Oferta (Centavos por 1 Dia Sem Anúncio):
            </label>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">R$</span>
              <input
                type="number"
                step="1"
                min="1"
                value={centsPerAdFreeDay}
                onChange={(e) => setCentsPerAdFreeDay(parseInt(e.target.value) || 10)}
                className="w-full bg-slate-50 text-slate-900 font-extrabold text-sm px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <span className="text-xs text-slate-500 font-bold shrink-0">centavos / dia</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Ex: 10 centavos = R$ 0,10 por dia. (50 centavos = R$ 0,50 por dia).
            </p>
          </div>

          {/* Ad Display Order */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">
              Ordem de Exibição dos Anúncios:
            </label>
            <select
              value={adOrderMode}
              onChange={(e) => setAdOrderMode(e.target.value as 'sequential' | 'random')}
              className="w-full bg-slate-50 text-slate-900 font-extrabold text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="sequential">Sequencial (Ordem da Lista)</option>
              <option value="random">Aleatório (Sorteado)</option>
            </select>
            <p className="text-[11px] text-slate-500">
              Sequential exibe na ordem listada abaixo; Aleatório escolhe um vídeo ao acaso.
            </p>
          </div>

          {/* Pix Key */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">
              Chave Pix para Receber Ofertas:
            </label>
            <input
              type="text"
              placeholder="E-mail, CPF, Telefone ou Chave Aleatória"
              value={pixKey}
              onChange={(e) => setPixKey(e.target.value)}
              className="w-full bg-slate-50 text-slate-900 font-bold text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <p className="text-[11px] text-slate-500">
              Exibida para o aluno no modal de oferta.
            </p>
          </div>

        </div>

        {/* Advanced triggers section */}
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <div>
            <h4 className="text-xs uppercase font-extrabold text-slate-500 tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-sky-600" />
              <span>Gatilhos e Frequência Personalizados de Anúncios</span>
            </h4>
            <p className="text-[11px] text-slate-500 font-medium">
              Selecione quais eventos acionam a exibição de um anúncio na plataforma para os alunos sem código de isenção:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Left side: Checkbox triggers */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-150">
              
              {/* Trigger 1: Lesson Count */}
              <label className="flex items-start gap-3 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                <input
                  type="checkbox"
                  checked={lessonCountEnabled}
                  onChange={(e) => setLessonCountEnabled(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-sky-600 rounded cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">A cada N videoaulas assistidas</span>
                  <span className="text-[10px] text-slate-500">Exibe propaganda ao avançar nas aulas (frequência de aulas configurada acima).</span>
                </div>
              </label>

              {/* Trigger 2: Time-based periodic */}
              <div className="p-2 bg-white rounded-xl border border-slate-200 space-y-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={timeBasedEnabled}
                    onChange={(e) => setTimeBasedEnabled(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-sky-600 rounded cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Por Intervalo de Tempo Periódico</span>
                    <span className="text-[10px] text-slate-500">Exibe propagandas periodicamente enquanto o aluno navega pela plataforma.</span>
                  </div>
                </label>
                
                {timeBasedEnabled && (
                  <div className="flex items-center gap-2 pl-7 pt-1 animate-in slide-in-from-top-2 duration-150">
                    <span className="text-[11px] font-bold text-slate-600">Exibir a cada</span>
                    <input
                      type="number"
                      min="1"
                      value={timeBasedIntervalValue}
                      onChange={(e) => setTimeBasedIntervalValue(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-20 bg-slate-50 text-slate-900 font-extrabold text-xs px-2 py-1 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                    <select
                      value={timeBasedIntervalUnit}
                      onChange={(e) => setTimeBasedIntervalUnit(e.target.value as any)}
                      className="bg-slate-50 text-slate-900 font-bold text-xs px-2 py-1 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-sky-500"
                    >
                      <option value="seconds">Segundos</option>
                      <option value="minutes">Minutos</option>
                      <option value="hours">Horas</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Trigger 3: After Login */}
              <label className="flex items-start gap-3 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                <input
                  type="checkbox"
                  checked={afterLoginEnabled}
                  onChange={(e) => setAfterLoginEnabled(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-sky-600 rounded cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Imediatamente após o Login</span>
                  <span className="text-[10px] text-slate-500">Exibe uma propaganda assim que o aluno se autentica e entra na plataforma.</span>
                </div>
              </label>

            </div>

            {/* Right side: More checkbox triggers */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-150">
              
              {/* Trigger 4: After Course Completion */}
              <label className="flex items-start gap-3 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                <input
                  type="checkbox"
                  checked={afterCourseCompletionEnabled}
                  onChange={(e) => setAfterCourseCompletionEnabled(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-sky-600 rounded cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Após Finalizar um Curso Inteiro</span>
                  <span className="text-[10px] text-slate-500">Exibe um anúncio celebrativo/final ao concluir 100% de qualquer curso.</span>
                </div>
              </label>

              {/* Trigger 5: After Quiz Completion */}
              <label className="flex items-start gap-3 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                <input
                  type="checkbox"
                  checked={afterQuizEnabled}
                  onChange={(e) => setAfterQuizEnabled(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-sky-600 rounded cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Após Concluir um Questionário (Quiz)</span>
                  <span className="text-[10px] text-slate-500">Exibe uma mensagem logo após o aluno enviar as respostas do questionário da aula.</span>
                </div>
              </label>

              {/* Trigger 6: After Watching Lesson Video (Após assistir aula) */}
              <label className="flex items-start gap-3 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                <input
                  type="checkbox"
                  checked={afterLessonEnabled}
                  onChange={(e) => setAfterLessonEnabled(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-sky-600 rounded cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Após Concluir/Assistir uma Aula</span>
                  <span className="text-[10px] text-slate-500">Exibe uma mensagem voluntária logo após o aluno marcar o vídeo da aula como concluído.</span>
                </div>
              </label>

              <div className="p-3 bg-sky-50 rounded-xl border border-dashed border-sky-200 text-[10px] text-sky-900 leading-relaxed font-medium">
                <strong>Dica do Sistema:</strong> Ativar múltiplos gatilhos permite que os anúncios alcancem os alunos em momentos estratégicos de aprendizado, enquanto a regra de ofertas (centavos) incentiva o apoio financeiro ao seu ministério!
              </div>

            </div>

          </div>
        </div>

        {/* Live Simulation Box */}
        <div className="p-4 bg-sky-50 rounded-2xl border border-sky-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <p className="font-extrabold text-sky-900 flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-sky-600" />
              <span>Simulação em Tempo Real da Sua Regra:</span>
            </p>
            <p className="text-slate-700 font-medium">
              Na regra atual (R$ {(centsPerAdFreeDay / 100).toFixed(2).replace('.', ',')} por dia), uma oferta de <strong>R$ {simValue.toFixed(2).replace('.', ',')}</strong> garantirá exatamente <strong className="text-sky-700 font-bold">{simDays} dias de isenção de anúncios</strong>!
            </p>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Salvando...' : 'Salvar Regras de Anúncio'}</span>
          </button>
        </div>

        {saveSuccess && (
          <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-300 text-xs font-bold rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}
      </form>

      {/* Ad Videos Section */}
      <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <Youtube className="w-5 h-5 text-red-600" />
              <span>Vídeos de Anúncios Cadastrados ({videos.length})</span>
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Vídeos exibidos antes das aulas gratuitas para usuários não isentos.
            </p>
          </div>

          <button
            onClick={handleOpenNewVideoModal}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Vídeo de Anúncio</span>
          </button>
        </div>

        {videos.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-500 text-xs">
            Nenhum vídeo de anúncio cadastrado. Clique no botão acima para cadastrar o primeiro anúncio.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {videos.map((vid, idx) => (
              <div key={vid.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-black text-slate-400 shrink-0 tabular-nums">#{idx + 1}</span>
                      <span className="font-black text-slate-900 text-sm truncate">{vid.title}</span>
                    </div>
                    <span className="text-[10px] font-extrabold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full border border-sky-200 whitespace-nowrap shrink-0 tabular-nums">
                      Pula em {vid.skipAfterSeconds}s
                    </span>
                  </div>
                  {vid.description && (
                    <ExpandableText
                      text={vid.description}
                      collapsedLines={2}
                      className="text-xs text-slate-600 leading-relaxed"
                    />
                  )}
                  <p className="text-[11px] font-mono text-slate-500 truncate">
                    ID YouTube: {vid.youtubeVideoId}
                  </p>
                  {/* Allowed Triggers list */}
                  <div className="pt-2 flex flex-wrap gap-1">
                    {(!vid.allowedTriggers || vid.allowedTriggers.length === 0 || vid.allowedTriggers.length === 6) ? (
                      <span className="text-[9px] font-black uppercase tracking-wider bg-slate-200/70 text-slate-700 px-1.5 py-0.5 rounded-md">
                        Todos os Gatilhos
                      </span>
                    ) : (
                      <>
                        {vid.allowedTriggers.map(t => {
                          let label = '';
                          let color = 'bg-slate-100 text-slate-700';
                          if (t === 'afterLogin') { label = 'Pós-Login'; color = 'bg-sky-100 text-sky-800 border border-sky-200'; }
                          else if (t === 'afterLesson') { label = 'Pós-Aula'; color = 'bg-sky-100 text-sky-800 border border-sky-200'; }
                          else if (t === 'afterCourseCompletion') { label = 'Fim-Curso'; color = 'bg-sky-100 text-sky-800 border border-sky-200'; }
                          else if (t === 'lessonCount') { label = 'Frequência'; color = 'bg-sky-100 text-sky-800 border border-sky-200'; }
                          else if (t === 'timeBased') { label = 'Tempo'; color = 'bg-sky-100 text-sky-800 border border-sky-200'; }
                          else if (t === 'afterQuiz') { label = 'Pós-Quiz'; color = 'bg-emerald-100 text-emerald-800 border border-emerald-200'; }
                          return (
                            <span key={t} className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md ${color}`}>
                              {label}
                            </span>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                  <span className="text-slate-500 font-semibold">Duração: {vid.durationSeconds}s</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveVideo(idx, 'up')}
                      className="p-1.5 text-slate-600 hover:text-sky-600 hover:bg-sky-50 disabled:opacity-20 rounded-lg transition-colors cursor-pointer"
                      title="Subir na Ordem"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === videos.length - 1}
                      onClick={() => handleMoveVideo(idx, 'down')}
                      className="p-1.5 text-slate-600 hover:text-sky-600 hover:bg-sky-50 disabled:opacity-20 rounded-lg transition-colors cursor-pointer"
                      title="Descer na Ordem"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditVideoModal(vid)}
                      className="p-1.5 text-slate-600 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                      title="Editar Vídeo"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteVideo(vid.id)}
                      className="p-1.5 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Excluir Vídeo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Offerings History Table */}
      <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              <span>Histórico de Ofertas & Solicitações de Isenção ({offerings.length})</span>
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Aprove ou rejeite ofertas enviadas por alunos para liberar os dias sem anúncios.
            </p>
          </div>
        </div>

        {offerings.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-500 text-xs">
            Nenhuma oferta cadastrada no momento. Clique em "Lançar Oferta de Aluno" para lançar manualmente.
          </div>
        ) : (
          <HorizontalScrollContainer ariaLabel="Tabela de ofertas de alunos">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider">
                  <th className="p-3">Aluno</th>
                  <th className="p-3">Valor da Oferta</th>
                  <th className="p-3">Dias Concedidos</th>
                  <th className="p-3">Data</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                {offerings.map((off) => (
                  <tr key={off.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3">
                      <p className="font-extrabold text-slate-900">{off.studentName}</p>
                      <p className="text-[10px] text-slate-500">{off.studentEmail || off.congregation}</p>
                    </td>
                    <td className="p-3 font-extrabold text-emerald-700">
                      R$ {off.amountReais.toFixed(2).replace('.', ',')}
                    </td>
                    <td className="p-3 font-bold text-sky-700">
                      +{off.adFreeDaysGranted} dia{off.adFreeDaysGranted !== 1 ? 's' : ''}
                    </td>
                    <td className="p-3 text-slate-500 text-[11px]">
                      {new Date(off.offeredAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="p-3">
                      {off.status === 'approved' ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Aprovada
                        </span>
                      ) : off.status === 'rejected' ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-red-100 text-red-800 border border-red-300 inline-flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> Rejeitada
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-sky-100 text-sky-800 border border-sky-200 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Pendente
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {off.status === 'pending' && (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onApproveOffering(off.id)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px] rounded-lg transition-colors cursor-pointer"
                          >
                            Aprovar
                          </button>
                          <button
                            onClick={() => onRejectOffering(off.id)}
                            className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-extrabold text-[10px] rounded-lg transition-colors cursor-pointer"
                          >
                            Rejeitar
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </HorizontalScrollContainer>
        )}
      </div>

      {/* Modal: Create/Edit Ad Video */}
      {showVideoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
            <h3 className="font-black text-slate-900 text-lg">
              {editingVideo ? 'Editar Vídeo de Anúncio' : 'Novo Vídeo de Anúncio'}
            </h3>

            <form onSubmit={handleSaveVideoModal} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Título do Anúncio:</label>
                <input
                  type="text"
                  required
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 font-bold text-xs px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Descrição Curta:</label>
                <input
                  type="text"
                  value={videoDesc}
                  onChange={(e) => setVideoDesc(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 font-medium text-xs px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Link ou ID do Vídeo no YouTube:</label>
                <input
                  type="text"
                  required
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={videoYtUrl}
                  onChange={(e) => setVideoYtUrl(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 font-mono text-xs px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Duração Total (segundos):</label>
                  <input
                    type="number"
                    min="5"
                    value={videoDuration}
                    onChange={(e) => setVideoDuration(parseInt(e.target.value) || 15)}
                    className="w-full bg-slate-50 text-slate-900 font-bold text-xs px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Pular Após (segundos):</label>
                  <input
                    type="number"
                    min="0"
                    value={videoSkipSeconds}
                    onChange={(e) => setVideoSkipSeconds(parseInt(e.target.value) || 5)}
                    className="w-full bg-slate-50 text-slate-900 font-bold text-xs px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="border-t border-slate-150 pt-3 space-y-2">
                <span className="text-xs font-bold text-slate-700 block">Vincular a momentos de exibição específicos:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1">
                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer text-[11px] font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={videoAllowedTriggers.includes('afterLogin')}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setVideoAllowedTriggers(prev => [...prev, 'afterLogin']);
                        } else {
                          setVideoAllowedTriggers(prev => prev.filter(t => t !== 'afterLogin'));
                        }
                      }}
                      className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                    />
                    <span>Logo após o login</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer text-[11px] font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={videoAllowedTriggers.includes('afterLesson')}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setVideoAllowedTriggers(prev => [...prev, 'afterLesson']);
                        } else {
                          setVideoAllowedTriggers(prev => prev.filter(t => t !== 'afterLesson'));
                        }
                      }}
                      className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                    />
                    <span>Ao finalizar a aula</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer text-[11px] font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={videoAllowedTriggers.includes('afterCourseCompletion')}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setVideoAllowedTriggers(prev => [...prev, 'afterCourseCompletion']);
                        } else {
                          setVideoAllowedTriggers(prev => prev.filter(t => t !== 'afterCourseCompletion'));
                        }
                      }}
                      className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                    />
                    <span>Ao concluir o curso</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer text-[11px] font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={videoAllowedTriggers.includes('lessonCount')}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setVideoAllowedTriggers(prev => [...prev, 'lessonCount']);
                        } else {
                          setVideoAllowedTriggers(prev => prev.filter(t => t !== 'lessonCount'));
                        }
                      }}
                      className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                    />
                    <span>A cada N aulas assistidas</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer text-[11px] font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={videoAllowedTriggers.includes('timeBased')}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setVideoAllowedTriggers(prev => [...prev, 'timeBased']);
                        } else {
                          setVideoAllowedTriggers(prev => prev.filter(t => t !== 'timeBased'));
                        }
                      }}
                      className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                    />
                    <span>Por tempo periódico</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer text-[11px] font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={videoAllowedTriggers.includes('afterQuiz')}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setVideoAllowedTriggers(prev => [...prev, 'afterQuiz']);
                        } else {
                          setVideoAllowedTriggers(prev => prev.filter(t => t !== 'afterQuiz'));
                        }
                      }}
                      className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                    />
                    <span>Ao concluir um Quiz</span>
                  </label>
                </div>
                {videoAllowedTriggers.length === 0 && (
                  <p className="text-[10px] font-bold text-rose-600 animate-pulse">
                    Atenção: Nenhuma regra selecionada. O anúncio não será exibido. Selecione ao menos um momento de exibição.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowVideoModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl"
                >
                  Salvar Vídeo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Manual Offering Registration */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
            <h3 className="font-black text-slate-900 text-lg flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              <span>Lançar Oferta de Aluno Manualmente</span>
            </h3>

            <form onSubmit={handleSubmitManualOffering} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Selecione o Aluno:</label>
                <select
                  required
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 font-bold text-xs px-3 py-2.5 rounded-xl border border-slate-300"
                >
                  <option value="">-- Selecione um aluno --</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.congregation})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Valor Ofertado (R$):</label>
                <input
                  type="number"
                  step="0.10"
                  min="0.10"
                  required
                  value={manualAmount}
                  onChange={(e) => setManualAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 text-slate-900 font-extrabold text-sm px-3 py-2.5 rounded-xl border border-slate-300"
                />
                <p className="text-[11px] text-sky-700 font-bold mt-1">
                  Pela regra atual, este valor concederá automaticamente {Math.floor((manualAmount * 100) / (centsPerAdFreeDay || 10))} dias sem anúncios para o aluno!
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Observação:</label>
                <input
                  type="text"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 font-medium text-xs px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingManual || !selectedStudentId}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md"
                >
                  {isSubmittingManual ? 'Gravando...' : 'Conceder Isenção ao Aluno'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
