import React, { useState } from 'react';
import { CourseModule, StudentLessonProgress } from '../types';
import { X, CheckCircle2, PlayCircle, Lock, BookOpen, Search, ChevronRight, XCircle, Clock, Award } from 'lucide-react';
import { formatComingSoonDate, getLessonCompletionMode, getLessonStatusInfo, getPublishedLessons, getReadableBadgeTextColor, isLessonComingSoon, isLessonCompleted, sanitizeBadgeHexColor } from '../utils/lessonStatus';

interface MobileLessonSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  modules: CourseModule[];
  selectedLessonId: string;
  onSelectLesson: (lessonId: string) => void;
  isLessonUnlocked: (lessonId: string) => boolean;
  userProgress: Record<string, StudentLessonProgress>;
  studentThemeId?: string;
  isStudentRole?: boolean;
}

export const MobileLessonSelector: React.FC<MobileLessonSelectorProps> = ({
  isOpen,
  onClose,
  modules,
  selectedLessonId,
  onSelectLesson,
  isLessonUnlocked,
  userProgress,
  isStudentRole = true
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  const allLessons = modules.flatMap(m => {
    const directLessons = m.lessons || [];
    const subModuleLessons = m.subModules && m.subModules.length > 0
      ? m.subModules.flatMap(sm => sm.lessons || [])
      : [];
    return [...directLessons, ...subModuleLessons];
  });
  const publishedLessons = getPublishedLessons(allLessons);
  const totalCompleted = publishedLessons.filter(l => isLessonCompleted(l, userProgress[l.id])).length;
  const progressPercent = publishedLessons.length > 0 ? Math.round((totalCompleted / publishedLessons.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end sm:justify-center items-center bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200 p-0 sm:p-4">
      {/* Click backdrop to close */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Drawer / Modal Container */}
      <div className="relative z-10 bg-white rounded-t-3xl sm:rounded-3xl max-h-[88vh] sm:max-h-[85vh] w-full max-w-2xl flex flex-col shadow-2xl border border-sky-200 overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-200">
        
        {/* Header Drag Handle & Title */}
        <div className="p-4 border-b border-sky-200 bg-sky-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-600 border border-sky-200 flex items-center justify-center font-bold shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-slate-900 text-base truncate">Seletor de Aulas</h3>
              <p className="text-xs text-slate-700 truncate font-medium tabular-nums">
                Progresso: <strong className="text-sky-600 font-extrabold">{totalCompleted}/{publishedLessons.length} ({progressPercent}%)</strong>
              </p>
            </div>
          </div>

          <button
            id="btn-close-mobile-selector"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-full transition-all shrink-0 ml-2 cursor-pointer"
            aria-label="Fechar seletor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-3 bg-white border-b border-slate-200 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Buscar aula ou hino..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 placeholder-slate-400 transition-all"
            />
          </div>
        </div>

        {/* Modules & Lessons List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4 pb-10">
          {modules.map((mod) => {
            if (mod.subModules && mod.subModules.length > 0) {
              return mod.subModules.map((subM) => {
                const filteredLessons = (subM.lessons || []).filter(l =>
                  l.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  (l.subtitle && l.subtitle.toLowerCase().includes(searchTerm.toLowerCase()))
                );

                if (searchTerm && filteredLessons.length === 0) return null;

                return (
                  <div key={subM.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                    <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] uppercase font-extrabold px-2 py-0.5 rounded border inline-block bg-sky-50 text-sky-800 border-sky-200">
                            {mod.level || 'Todos'}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm mt-1 truncate">{subM.title}</h4>
                      </div>
                      <span className="text-[11px] text-slate-600 font-bold shrink-0 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                        {subM.lessons?.length || 0} aulas
                      </span>
                    </div>

                    <div className="p-2 space-y-1.5 bg-white">
                      {filteredLessons.map((les) => {
                        const comingSoon = isLessonComingSoon(les);
                        const comingSoonDate = formatComingSoonDate(les.comingSoonDate);
                        const isUnlocked = isLessonUnlocked(les.id);
                        const isSelected = les.id === selectedLessonId;
                        const prog = userProgress[les.id];
                        const isPasswordLockedPending = isStudentRole && Boolean(
                          les.passwordLockEnabled &&
                          les.unlockPassword?.trim() &&
                          !prog?.passwordUnlocked
                        );
                        const statusInfo = getLessonStatusInfo(
                          isUnlocked,
                          prog,
                          les.passingScorePercentage ?? 70,
                          isPasswordLockedPending,
                          getLessonCompletionMode(les),
                          les
                        );

                        return (
                          <button
                            key={les.id}
                            id={`mobile-btn-select-lesson-${les.id}`}
                            onClick={() => {
                              if (isUnlocked) {
                                onSelectLesson(les.id);
                                onClose();
                              }
                            }}
                            disabled={!isUnlocked}
                            className={`w-full text-left min-h-[52px] px-3 py-2.5 transition-all flex items-center justify-between gap-2.5 rounded-xl border ${
                              isSelected
                                ? 'bg-sky-50/80 border-sky-400 font-bold shadow-2xs'
                                : isUnlocked
                                ? 'bg-white hover:bg-slate-50 border-slate-200 cursor-pointer'
                                : comingSoon
                                ? 'bg-sky-50/30 border-sky-100 cursor-not-allowed'
                                : 'opacity-55 bg-slate-50/50 border-slate-100 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className="shrink-0">
                                {statusInfo.iconType === 'check' && (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                )}
                                {statusInfo.iconType === 'x' && (
                                  <XCircle className="w-5 h-5 text-slate-400" />
                                )}
                                {statusInfo.iconType === 'clock' && (
                                  <Clock className="w-5 h-5 text-sky-600" />
                                )}
                                {statusInfo.iconType === 'play' && (
                                  <PlayCircle className={`w-5 h-5 ${isSelected ? 'text-sky-600' : 'text-slate-400'}`} />
                                )}
                                {statusInfo.iconType === 'lock' && (
                                  <Lock className={`w-5 h-5 ${isPasswordLockedPending && isUnlocked ? 'text-sky-600' : 'text-slate-300'}`} />
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className={`text-xs sm:text-sm font-bold truncate ${isSelected ? 'text-sky-950' : comingSoon && isStudentRole ? 'text-slate-500' : 'text-slate-800'}`}>
                                  {les.title}
                                </p>
                                {((les.customBadges && les.customBadges.length > 0) || les.isCertificateMilestone) && (
                                  <div className="flex flex-wrap items-center gap-1 mt-1">
                                    {(les.customBadges || []).map((badge) => {
                                      const bg = sanitizeBadgeHexColor(badge.color);
                                      const fg = getReadableBadgeTextColor(bg);
                                      return (
                                        <span
                                          key={badge.id}
                                          style={{ backgroundColor: bg, color: fg }}
                                          className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none tracking-wide whitespace-nowrap shrink-0"
                                        >
                                          {badge.text}
                                        </span>
                                      );
                                    })}
                                    {les.isCertificateMilestone && (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold leading-none bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shrink-0">
                                        <Award className="w-2.5 h-2.5 shrink-0" />
                                        <span>Certificado</span>
                                      </span>
                                    )}
                                  </div>
                                )}
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5 font-medium truncate">
                                  <span className="tabular-nums">{les.durationMinutes} min</span>
                                  {statusInfo.shortLabel && (
                                    <>
                                      <span>·</span>
                                      <span className={`font-bold ${statusInfo.badgeText}`}>
                                        {statusInfo.shortLabel}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 flex items-center">
                              {isSelected ? (
                                <span className="text-[10px] font-extrabold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                                  Atual
                                </span>
                              ) : comingSoon ? (
                                <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                                  {comingSoonDate ? comingSoonDate : 'Em Breve'}
                                </span>
                              ) : isUnlocked ? (
                                <ChevronRight className="w-4 h-4 text-slate-400" />
                              ) : (
                                <span className="text-[10px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md whitespace-nowrap">
                                  Bloqueado
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              });
            }

            const filteredLessons = (mod.lessons || []).filter(l =>
              l.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
              (l.subtitle && l.subtitle.toLowerCase().includes(searchTerm.toLowerCase()))
            );

            if (searchTerm && filteredLessons.length === 0) return null;

            return (
              <div key={mod.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9px] uppercase font-extrabold px-2 py-0.5 rounded border inline-block bg-sky-50 text-sky-800 border-sky-200">
                        {mod.level}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-xs sm:text-sm mt-1 truncate">{mod.title}</h4>
                  </div>
                  <span className="text-[11px] text-slate-600 font-bold shrink-0 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                    {mod.lessons?.length || 0} aulas
                  </span>
                </div>

                <div className="p-2 space-y-1.5 bg-white">
                  {(searchTerm ? filteredLessons : mod.lessons || []).map((les) => {
                    const comingSoon = isLessonComingSoon(les);
                    const comingSoonDate = formatComingSoonDate(les.comingSoonDate);
                    const isUnlocked = isLessonUnlocked(les.id);
                    const isSelected = les.id === selectedLessonId;
                    const prog = userProgress[les.id];
                    const isPasswordLockedPending = isStudentRole && Boolean(
                      les.passwordLockEnabled &&
                      les.unlockPassword?.trim() &&
                      !prog?.passwordUnlocked
                    );
                    const statusInfo = getLessonStatusInfo(
                      isUnlocked,
                      prog,
                      les.passingScorePercentage ?? 70,
                      isPasswordLockedPending,
                      getLessonCompletionMode(les),
                      les
                    );

                    return (
                      <button
                        key={les.id}
                        id={`mobile-btn-select-lesson-${les.id}`}
                        onClick={() => {
                          if (isUnlocked) {
                            onSelectLesson(les.id);
                            onClose();
                          }
                        }}
                        disabled={!isUnlocked}
                        className={`w-full text-left min-h-[52px] px-3 py-2.5 transition-all flex items-center justify-between gap-2.5 rounded-xl border ${
                          isSelected
                            ? 'bg-sky-50/80 border-sky-400 font-bold shadow-2xs'
                            : isUnlocked
                            ? 'bg-white hover:bg-slate-50 border-slate-200 cursor-pointer'
                            : comingSoon
                            ? 'bg-sky-50/30 border-sky-100 cursor-not-allowed'
                            : 'opacity-55 bg-slate-50/50 border-slate-100 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="shrink-0">
                            {statusInfo.iconType === 'check' && (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                            )}
                            {statusInfo.iconType === 'x' && (
                              <XCircle className="w-5 h-5 text-slate-400" />
                            )}
                            {statusInfo.iconType === 'clock' && (
                              <Clock className="w-5 h-5 text-sky-600" />
                            )}
                            {statusInfo.iconType === 'play' && (
                              <PlayCircle className={`w-5 h-5 ${isSelected ? 'text-sky-600' : 'text-slate-400'}`} />
                            )}
                            {statusInfo.iconType === 'lock' && (
                              <Lock className={`w-5 h-5 ${isPasswordLockedPending && isUnlocked ? 'text-sky-600' : 'text-slate-300'}`} />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className={`text-xs sm:text-sm font-bold truncate ${isSelected ? 'text-sky-950' : comingSoon && isStudentRole ? 'text-slate-500' : 'text-slate-800'}`}>
                              {les.title}
                            </p>
                            {((les.customBadges && les.customBadges.length > 0) || les.isCertificateMilestone) && (
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                {(les.customBadges || []).map((badge) => {
                                  const bg = sanitizeBadgeHexColor(badge.color);
                                  const fg = getReadableBadgeTextColor(bg);
                                  return (
                                    <span
                                      key={badge.id}
                                      style={{ backgroundColor: bg, color: fg }}
                                      className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none tracking-wide whitespace-nowrap shrink-0"
                                    >
                                      {badge.text}
                                    </span>
                                  );
                                })}
                                {les.isCertificateMilestone && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold leading-none bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shrink-0">
                                    <Award className="w-2.5 h-2.5 shrink-0" />
                                    <span>Certificado</span>
                                  </span>
                                )}
                              </div>
                            )}
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5 font-medium truncate">
                              <span className="tabular-nums">{les.durationMinutes} min</span>
                              {statusInfo.shortLabel && (
                                <>
                                  <span>·</span>
                                  <span className={`font-bold ${statusInfo.badgeText}`}>
                                    {statusInfo.shortLabel}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center">
                          {isSelected ? (
                            <span className="text-[10px] font-extrabold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                              Atual
                            </span>
                          ) : comingSoon ? (
                            <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                              {comingSoonDate ? comingSoonDate : 'Em Breve'}
                            </span>
                          ) : isUnlocked ? (
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md whitespace-nowrap">
                              Bloqueado
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
