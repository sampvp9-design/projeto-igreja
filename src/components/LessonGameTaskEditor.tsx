import React from 'react';
import { Gamepad2, Link2, AlertCircle } from 'lucide-react';
import { LessonGameTask } from '../types';
import { sanitizeSafeExternalUrl } from '../utils/lessonStatus';
import { LessonGameLogo } from './LessonGameLogo';

interface LessonGameTaskEditorProps {
  gameTask: LessonGameTask;
  onChange: (next: LessonGameTask) => void;
  idPrefix?: string;
}

export const LessonGameTaskEditor: React.FC<LessonGameTaskEditorProps> = ({
  gameTask,
  onChange,
  idPrefix = 'lesson-game-task'
}) => {
  const safeUrl = sanitizeSafeExternalUrl(gameTask.url);
  const hasInvalidUrl = gameTask.enabled && gameTask.url.trim().length > 0 && !safeUrl;

  return (
    <div className="bg-sky-50/60 border border-sky-200 rounded-2xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Gamepad2 className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <h4 className="font-bold text-xs sm:text-sm text-slate-900">Tarefa de joguinho (link externo)</h4>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
              Aparece como etapa da aula na ordem <strong>Vídeo → Quiz → Joguinho</strong> (ou <strong>Vídeo → Joguinho</strong> sem quiz). O aluno vê a logo clicável e um botão para marcar como jogado.
            </p>
          </div>
        </div>
        <button
          id={`${idPrefix}-toggle`}
          type="button"
          role="switch"
          aria-checked={gameTask.enabled}
          onClick={() => onChange({ ...gameTask, enabled: !gameTask.enabled })}
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
            gameTask.enabled ? 'bg-sky-600' : 'bg-slate-300'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              gameTask.enabled ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {gameTask.enabled && (
        <div className="pt-3 border-t border-sky-200/70 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1 min-w-0 space-y-2">
            <label
              htmlFor={`${idPrefix}-url`}
              className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
            >
              <Link2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Link do joguinho *</span>
            </label>
            <input
              id={`${idPrefix}-url`}
              type="url"
              value={gameTask.url}
              onChange={(e) => onChange({ ...gameTask, url: e.target.value })}
              placeholder="https://exemplo.com/meu-joguinho"
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 min-h-[40px]"
            />
            {hasInvalidUrl && (
              <p className="text-[11px] font-bold text-rose-700 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Informe um link válido (começando com http:// ou https://).</span>
              </p>
            )}
            <p className="text-[11px] text-slate-600 leading-snug">
              Dica: se o joguinho entrega uma senha ao final, ative <strong>“Bloqueada por Senha”</strong> na próxima aula e informe essa mesma senha.
            </p>
          </div>

          <div className="flex flex-col items-center gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Prévia
            </span>
            <LessonGameLogo url={safeUrl || ''} size="sm" isPreview />
          </div>
        </div>
      )}
    </div>
  );
};
