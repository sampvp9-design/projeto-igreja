import React, { useState } from 'react';
import { CourseModule, Lesson } from '../types';
import { X, ArrowUp, ArrowDown, ListOrdered, ChevronDown, ChevronUp, BookOpen, Youtube, ArrowRightLeft, Check, Save, Layers } from 'lucide-react';

interface CourseStructureReorderModalProps {
  isOpen: boolean;
  onClose: () => void;
  modules: CourseModule[];
  onSaveReorderedModules: (modules: CourseModule[]) => Promise<void> | void;
}

export const CourseStructureReorderModal: React.FC<CourseStructureReorderModalProps> = ({
  isOpen,
  onClose,
  modules: initialModules,
  onSaveReorderedModules
}) => {
  const [workingModules, setWorkingModules] = useState<CourseModule[]>(() =>
    JSON.parse(JSON.stringify(initialModules || []))
  );
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Re-sync when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setWorkingModules(JSON.parse(JSON.stringify(initialModules || [])));
      setSuccessMsg(null);
      if (initialModules && initialModules.length > 0) {
        setExpandedModuleId(initialModules[0].id);
      }
    }
  }, [isOpen, initialModules]);

  if (!isOpen) return null;

  const handleMoveModule = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= workingModules.length) return;

    const list = [...workingModules];
    const [moved] = list.splice(index, 1);
    list.splice(targetIndex, 0, moved);

    // Re-index order property
    const reindexed = list.map((m, idx) => ({
      ...m,
      order: idx + 1
    }));
    setWorkingModules(reindexed);
  };

  const handleMoveLesson = (moduleId: string, lessonIndex: number, direction: 'up' | 'down') => {
    const modIdx = workingModules.findIndex(m => m.id === moduleId);
    if (modIdx === -1) return;

    const targetModule = workingModules[modIdx];
    const lessons = [...(targetModule.lessons || [])];
    const targetLessonIdx = direction === 'up' ? lessonIndex - 1 : lessonIndex + 1;

    if (targetLessonIdx < 0 || targetLessonIdx >= lessons.length) return;

    const [movedLesson] = lessons.splice(lessonIndex, 1);
    lessons.splice(targetLessonIdx, 0, movedLesson);

    const updatedModule = { ...targetModule, lessons };
    const list = [...workingModules];
    list[modIdx] = updatedModule;
    setWorkingModules(list);
  };

  const handleTransferLesson = (sourceModuleId: string, lessonId: string, destModuleId: string) => {
    if (sourceModuleId === destModuleId) return;

    const sourceModIdx = workingModules.findIndex(m => m.id === sourceModuleId);
    const destModIdx = workingModules.findIndex(m => m.id === destModuleId);
    if (sourceModIdx === -1 || destModIdx === -1) return;

    const sourceLessons = [...(workingModules[sourceModIdx].lessons || [])];
    const lessonIdx = sourceLessons.findIndex(l => l.id === lessonId);
    if (lessonIdx === -1) return;

    const [lessonToMove] = sourceLessons.splice(lessonIdx, 1);
    const destLessons = [...(workingModules[destModIdx].lessons || []), lessonToMove];

    const list = [...workingModules];
    list[sourceModIdx] = { ...list[sourceModIdx], lessons: sourceLessons };
    list[destModIdx] = { ...list[destModIdx], lessons: destLessons };

    setWorkingModules(list);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSaveReorderedModules(workingModules);
      setSuccessMsg('Nova ordem do curso salva com sucesso!');
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      console.error('Erro ao salvar nova ordenação:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-7 shadow-2xl border border-slate-100 relative max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-100 text-purple-800 rounded-2xl">
              <ListOrdered className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-lg sm:text-xl">
                Reorganizar Ordem dos Módulos e Aulas
              </h3>
              <p className="text-xs text-slate-500">
                Altere a sequência de exibição dos módulos e a ordem de cada aula no curso.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div className="my-3 p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 shrink-0">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {workingModules.map((mod, modIdx) => {
            const isExpanded = expandedModuleId === mod.id;
            const isFirstModule = modIdx === 0;
            const isLastModule = modIdx === workingModules.length - 1;

            return (
              <div
                key={mod.id}
                className={`border rounded-2xl transition-all ${
                  isExpanded ? 'border-purple-300 bg-purple-50/20 shadow-xs' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                {/* Module Bar */}
                <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-purple-600 text-white font-extrabold text-xs flex items-center justify-center shadow-xs">
                      #{modIdx + 1}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-extrabold text-slate-900 text-sm">{mod.title}</h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                          {mod.level}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {mod.lessons?.length || 0} aula(s) cadastrada(s)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Move Up */}
                    <button
                      type="button"
                      onClick={() => handleMoveModule(modIdx, 'up')}
                      disabled={isFirstModule}
                      title="Mover Módulo para Cima"
                      className="p-2 text-slate-600 hover:text-purple-700 bg-slate-100 hover:bg-purple-100 disabled:opacity-30 disabled:hover:bg-slate-100 disabled:hover:text-slate-600 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>

                    {/* Move Down */}
                    <button
                      type="button"
                      onClick={() => handleMoveModule(modIdx, 'down')}
                      disabled={isLastModule}
                      title="Mover Módulo para Baixo"
                      className="p-2 text-slate-600 hover:text-purple-700 bg-slate-100 hover:bg-purple-100 disabled:opacity-30 disabled:hover:bg-slate-100 disabled:hover:text-slate-600 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>

                    {/* Expand/Collapse Lessons */}
                    <button
                      type="button"
                      onClick={() => setExpandedModuleId(isExpanded ? null : mod.id)}
                      className="px-3 py-2 text-xs font-bold text-slate-700 hover:text-purple-900 bg-slate-100 hover:bg-purple-100 rounded-xl transition-colors flex items-center gap-1.5 ml-1 cursor-pointer"
                    >
                      <span>{isExpanded ? 'Ocultar Aulas' : 'Aulas do Módulo'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Lessons List */}
                {isExpanded && (
                  <div className="border-t border-purple-100 p-4 bg-white/70 space-y-2 rounded-b-2xl animate-in fade-in duration-150">
                    <div className="flex items-center justify-between pb-2">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        Aulas deste Módulo ({mod.lessons?.length || 0})
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Use as setas para alterar a sequência que os alunos verão
                      </span>
                    </div>

                    {(mod.lessons || []).length === 0 ? (
                      <p className="text-xs text-slate-400 italic py-2">Nenhuma aula cadastrada neste módulo.</p>
                    ) : (
                      <div className="space-y-2">
                        {mod.lessons.map((lesson, lesIdx) => {
                          const isFirstLesson = lesIdx === 0;
                          const isLastLesson = lesIdx === mod.lessons.length - 1;

                          return (
                            <div
                              key={lesson.id}
                              className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-900 font-extrabold text-[11px] flex items-center justify-center shrink-0">
                                  {lesIdx + 1}
                                </span>
                                <div>
                                  <p className="font-bold text-slate-900">{lesson.title}</p>
                                  <p className="text-[11px] text-slate-500">{lesson.subtitle}</p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                {/* Transfer to another module selector */}
                                {workingModules.length > 1 && (
                                  <select
                                    value={mod.id}
                                    onChange={(e) => handleTransferLesson(mod.id, lesson.id, e.target.value)}
                                    title="Mover esta aula para outro módulo"
                                    className="text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-700 font-medium cursor-pointer"
                                  >
                                    <option value={mod.id} disabled>Mover p/ Módulo...</option>
                                    {workingModules
                                      .filter(otherMod => otherMod.id !== mod.id)
                                      .map(otherMod => (
                                        <option key={otherMod.id} value={otherMod.id}>
                                          Para: {otherMod.title}
                                        </option>
                                      ))}
                                  </select>
                                )}

                                {/* Lesson Move Up */}
                                <button
                                  type="button"
                                  onClick={() => handleMoveLesson(mod.id, lesIdx, 'up')}
                                  disabled={isFirstLesson}
                                  title="Mover Aula para Cima"
                                  className="p-1.5 text-slate-600 hover:text-amber-700 bg-white hover:bg-amber-50 border border-slate-200 disabled:opacity-30 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>

                                {/* Lesson Move Down */}
                                <button
                                  type="button"
                                  onClick={() => handleMoveLesson(mod.id, lesIdx, 'down')}
                                  disabled={isLastLesson}
                                  title="Mover Aula para Baixo"
                                  className="p-1.5 text-slate-600 hover:text-amber-700 bg-white hover:bg-amber-50 border border-slate-200 disabled:opacity-30 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-slate-500">
            As alterações só serão visíveis para os alunos após clicar em <strong>Salvar e Aplicar Ordem</strong>.
          </p>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="w-full sm:w-auto px-6 py-2.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-75 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Salvando...' : 'Salvar e Aplicar Ordem'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
