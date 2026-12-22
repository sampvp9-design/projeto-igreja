import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

type LineClampOption = 1 | 2 | 3 | 4;

const CLAMP_CLASS_MAP: Record<LineClampOption, string> = {
  1: 'line-clamp-1',
  2: 'line-clamp-2',
  3: 'line-clamp-3',
  4: 'line-clamp-4'
};

interface ExpandableTextProps {
  text?: string | null;
  collapsedLines?: LineClampOption;
  minCharsForToggle?: number;
  className?: string;
  buttonClassName?: string;
  expandLabel?: string;
  collapseLabel?: string;
  stopPropagation?: boolean;
  tone?: 'default' | 'light' | 'danger' | 'success';
}

export const ExpandableText: React.FC<ExpandableTextProps> = ({
  text,
  collapsedLines = 2,
  minCharsForToggle = 72,
  className = '',
  buttonClassName = '',
  expandLabel = 'Ver mais',
  collapseLabel = 'Ver menos',
  stopPropagation = true,
  tone = 'default'
}) => {
  const safeText = (text || '').trim();
  const [isExpanded, setIsExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const textRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    setIsExpanded(false);
  }, [safeText]);

  useEffect(() => {
    if (!safeText) {
      setCanExpand(false);
      return;
    }

    const measure = () => {
      const el = textRef.current;
      if (!el) return;
      if (isExpanded) {
        // Keep button visible while expanded so user can collapse it
        setCanExpand(true);
        return;
      }
      const overflows = el.scrollHeight > el.clientHeight + 2;
      const hasNewlines = (safeText.match(/\n/g) || []).length >= collapsedLines;
      setCanExpand(overflows || hasNewlines || safeText.length > Math.max(minCharsForToggle, collapsedLines * 140));
    };

    const raf = window.requestAnimationFrame(measure);
    window.addEventListener('resize', measure);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && textRef.current) {
      observer = new ResizeObserver(measure);
      observer.observe(textRef.current);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      if (observer) observer.disconnect();
    };
  }, [safeText, collapsedLines, isExpanded, minCharsForToggle]);

  if (!safeText) return null;

  const toneBtnClass =
    tone === 'light'
      ? 'text-white hover:text-sky-100'
      : tone === 'danger'
      ? 'text-red-700 hover:text-red-900'
      : tone === 'success'
      ? 'text-emerald-700 hover:text-emerald-900'
      : 'text-sky-700 hover:text-sky-900';

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (stopPropagation) {
      e.stopPropagation();
    }
    setIsExpanded(prev => !prev);
  };

  return (
    <div className="min-w-0">
      <p
        ref={textRef}
        className={`${className} whitespace-pre-line break-words ${
          !isExpanded ? CLAMP_CLASS_MAP[collapsedLines] : ''
        }`}
      >
        {safeText}
      </p>
      {canExpand && (
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={isExpanded}
          className={`mt-1 inline-flex items-center gap-1 text-xs font-bold py-1 pr-2 -ml-0.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap min-h-[28px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60 ${toneBtnClass} ${buttonClassName}`}
        >
          <span>{isExpanded ? collapseLabel : expandLabel}</span>
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          )}
        </button>
      )}
    </div>
  );
};

interface ExpandableSectionProps {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
  expandLabel?: string;
  collapseLabel?: string;
}

export const ExpandableSection: React.FC<ExpandableSectionProps> = ({
  title,
  summary,
  icon,
  defaultOpen = false,
  children,
  className = '',
  headerClassName = '',
  bodyClassName = '',
  expandLabel = 'Ver mais',
  collapseLabel = 'Recolher'
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`rounded-2xl border border-slate-200 bg-slate-50/80 overflow-hidden ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        aria-expanded={isOpen}
        className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-sky-50/50 transition-colors min-h-[44px] ${headerClassName}`}
      >
        <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
          {icon && <span className="shrink-0 mt-0.5 sm:mt-0">{icon}</span>}
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">{title}</p>
            {!isOpen && summary && (
              <p className="text-[11px] text-slate-600 line-clamp-1 font-medium">{summary}</p>
            )}
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 shrink-0 whitespace-nowrap">
          <span>{isOpen ? collapseLabel : expandLabel}</span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" />
          )}
        </span>
      </button>
      {isOpen && (
        <div className={`px-4 pb-4 pt-1 border-t border-slate-200/70 ${bodyClassName}`}>
          {children}
        </div>
      )}
    </div>
  );
};
