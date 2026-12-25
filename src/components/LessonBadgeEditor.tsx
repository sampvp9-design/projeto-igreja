import React, { useState } from 'react';
import { LessonBadge } from '../types';
import { Plus, Tag, X } from 'lucide-react';
import { getReadableBadgeTextColor, sanitizeBadgeHexColor } from '../utils/lessonStatus';

const BADGE_COLOR_PRESETS = [
  { hex: '#0284c7', label: 'Azul' },
  { hex: '#059669', label: 'Verde' },
  { hex: '#d97706', label: 'Âmbar' },
  { hex: '#e11d48', label: 'Rosa' },
  { hex: '#7c3aed', label: 'Violeta' },
  { hex: '#ca8a04', label: 'Dourado' },
  { hex: '#0891b2', label: 'Ciano' },
  { hex: '#334155', label: 'Escuro' }
];

interface LessonBadgeEditorProps {
  badges: LessonBadge[];
  onChange: (badges: LessonBadge[]) => void;
  idPrefix?: string;
}

export const LessonBadgeEditor: React.FC<LessonBadgeEditorProps> = ({
  badges,
  onChange,
  idPrefix = 'lesson-badge'
}) => {
  const [badgeText, setBadgeText] = useState('');
  const [badgeColor, setBadgeColor] = useState('#0284c7');

  const safeColor = sanitizeBadgeHexColor(badgeColor);
  const previewTextColor = getReadableBadgeTextColor(safeColor);

  const handleAddBadge = () => {
    const trimmed = badgeText.trim();
    if (!trimmed) return;
    onChange([
      ...badges,
      {
        id: `badge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        color: safeColor
      }
    ]);
    setBadgeText('');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
      <div className="flex items-start gap-2.5">
        <Tag className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" />
        <div className="min-w-0">
          <h4 className="font-bold text-xs sm:text-sm text-slate-900">Selos personalizados da aula</h4>
          <p className="text-[11px] text-slate-600 mt-0.5">
            Crie selos com a frase e a cor que você quiser. Eles aparecerão para o aluno nesta aula e na lista de aulas.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          id={`${idPrefix}-text`}
          type="text"
          maxLength={32}
          value={badgeText}
          onChange={(e) => setBadgeText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddBadge();
            }
          }}
          placeholder="Ex: Essencial, Bônus, Nova, Prática..."
          className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 min-h-[40px]"
        />
        <button
          id={`${idPrefix}-add`}
          type="button"
          disabled={!badgeText.trim()}
          onClick={handleAddBadge}
          className="min-h-[40px] px-4 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>Adicionar Selo</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-600 mr-1">Cor:</span>
          {BADGE_COLOR_PRESETS.map((preset) => {
            const selected = safeColor === preset.hex;
            return (
              <button
                key={preset.hex}
                type="button"
                title={preset.label}
                onClick={() => setBadgeColor(preset.hex)}
                style={{ backgroundColor: preset.hex }}
                className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                  selected ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'opacity-85 hover:opacity-100'
                }`}
              />
            );
          })}
          <label
            className="inline-flex items-center gap-1.5 ml-1 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer whitespace-nowrap"
            title="Escolher qualquer cor personalizada"
          >
            <input
              id={`${idPrefix}-color`}
              type="color"
              value={safeColor}
              onChange={(e) => setBadgeColor(e.target.value)}
              className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer rounded"
            />
            <span className="font-mono uppercase">{safeColor}</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500 font-medium">Prévia:</span>
          <span
            style={{ backgroundColor: safeColor, color: previewTextColor }}
            className="px-2.5 py-0.5 rounded-full font-extrabold text-[11px] tracking-wide whitespace-nowrap shrink-0 shadow-xs"
          >
            {badgeText.trim() || 'Exemplo de selo'}
          </span>
        </div>
      </div>

      {badges.length > 0 && (
        <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
          {badges.map((badge) => {
            const bg = sanitizeBadgeHexColor(badge.color);
            const fg = getReadableBadgeTextColor(bg);
            return (
              <span
                key={badge.id}
                style={{ backgroundColor: bg, color: fg }}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-[11px] font-extrabold tracking-wide whitespace-nowrap shadow-xs"
              >
                <span>{badge.text}</span>
                <button
                  type="button"
                  aria-label={`Remover selo ${badge.text}`}
                  onClick={() => onChange(badges.filter((item) => item.id !== badge.id))}
                  className="w-4 h-4 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};
