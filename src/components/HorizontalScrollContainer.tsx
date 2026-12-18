import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalScrollContainerProps {
  children: React.ReactNode;
  className?: string;
  scrollClassName?: string;
  barContainerClassName?: string;
  ariaLabel?: string;
  showArrows?: boolean;
  stepPx?: number;
  variant?: 'default' | 'compact';
}

export const HorizontalScrollContainer: React.FC<HorizontalScrollContainerProps> = ({
  children,
  className = '',
  scrollClassName = '',
  barContainerClassName = '',
  ariaLabel = 'Área com rolagem horizontal',
  showArrows = true,
  stepPx = 220,
  variant = 'default'
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const [scrollState, setScrollState] = useState({
    hasOverflow: false,
    thumbWidthPct: 100,
    thumbLeftPct: 0,
    canScrollLeft: false,
    canScrollRight: false,
    valueNowPct: 0
  });

  const updateMetrics = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;

    const { scrollLeft, scrollWidth, clientWidth } = el;
    const maxScroll = scrollWidth - clientWidth;
    const hasOverflow = maxScroll > 2;

    if (!hasOverflow) {
      setScrollState(prev =>
        !prev.hasOverflow
          ? prev
          : {
              hasOverflow: false,
              thumbWidthPct: 100,
              thumbLeftPct: 0,
              canScrollLeft: false,
              canScrollRight: false,
              valueNowPct: 0
            }
      );
      return;
    }

    const rawThumbPct = (clientWidth / scrollWidth) * 100;
    const thumbWidthPct = Math.max(16, Math.min(92, rawThumbPct));
    const ratio = Math.max(0, Math.min(1, scrollLeft / maxScroll));
    const thumbLeftPct = ratio * (100 - thumbWidthPct);
    const canScrollLeft = scrollLeft > 2;
    const canScrollRight = scrollLeft < maxScroll - 2;
    const valueNowPct = Math.round(ratio * 100);

    setScrollState(prev => {
      if (
        prev.hasOverflow === hasOverflow &&
        Math.abs(prev.thumbWidthPct - thumbWidthPct) < 0.25 &&
        Math.abs(prev.thumbLeftPct - thumbLeftPct) < 0.25 &&
        prev.canScrollLeft === canScrollLeft &&
        prev.canScrollRight === canScrollRight
      ) {
        return prev;
      }
      return {
        hasOverflow,
        thumbWidthPct,
        thumbLeftPct,
        canScrollLeft,
        canScrollRight,
        valueNowPct
      };
    });
  }, []);

  const scheduleUpdate = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      updateMetrics();
    });
  }, [updateMetrics]);

  // Drag-to-scroll on content + observers for dynamic content/viewport changes
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateMetrics();

    let isDown = false;
    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let hasDragged = false;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'OPTION'].includes(target.tagName)) {
        return;
      }
      isDown = true;
      hasDragged = false;
      startX = e.pageX - el.offsetLeft;
      startY = e.pageY - el.offsetTop;
      startScrollLeft = el.scrollLeft;
    };

    const onMouseLeave = () => {
      if (!isDown) return;
      isDown = false;
      el.style.removeProperty('cursor');
      el.style.removeProperty('user-select');
    };

    const onMouseUp = () => {
      if (!isDown) return;
      isDown = false;
      el.style.removeProperty('cursor');
      el.style.removeProperty('user-select');
      setTimeout(() => {
        hasDragged = false;
      }, 50);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDown) return;
      const x = e.pageX - el.offsetLeft;
      const y = e.pageY - el.offsetTop;
      const walkX = x - startX;
      const walkY = y - startY;

      if (Math.abs(walkX) > 4 && Math.abs(walkX) > Math.abs(walkY)) {
        if (!hasDragged) {
          hasDragged = true;
          el.style.cursor = 'grabbing';
          el.style.userSelect = 'none';
        }
        e.preventDefault();
        el.scrollLeft = startScrollLeft - walkX * 1.25;
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (hasDragged) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    el.addEventListener('scroll', scheduleUpdate, { passive: true });
    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('mouseup', onMouseUp);
    el.addEventListener('mousemove', onMouseMove);
    el.addEventListener('click', onClickCapture, true);
    window.addEventListener('resize', scheduleUpdate);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleUpdate) : null;
    if (resizeObserver) {
      resizeObserver.observe(el);
      if (el.firstElementChild) {
        resizeObserver.observe(el.firstElementChild);
      }
    }

    const mutationObserver =
      typeof MutationObserver !== 'undefined' ? new MutationObserver(scheduleUpdate) : null;
    if (mutationObserver) {
      mutationObserver.observe(el, {
        childList: true,
        subtree: true,
        attributes: false
      });
    }

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      el.removeEventListener('scroll', scheduleUpdate);
      el.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('mouseup', onMouseUp);
      el.removeEventListener('mousemove', onMouseMove);
      el.removeEventListener('click', onClickCapture, true);
      window.removeEventListener('resize', scheduleUpdate);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [scheduleUpdate, updateMetrics]);

  // Scrubbing directly via the bottom bar track / thumb
  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    e.preventDefault();
    const rect = track.getBoundingClientRect();
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0 || rect.width <= 0) return;

    const thumbPx = (scrollState.thumbWidthPct / 100) * rect.width;
    const usableTrack = Math.max(1, rect.width - thumbPx);

    const scrollFromClientX = (clientX: number, smooth: boolean) => {
      const clickX = clientX - rect.left - thumbPx / 2;
      const ratio = Math.max(0, Math.min(1, clickX / usableTrack));
      el.scrollTo({
        left: ratio * maxScroll,
        behavior: smooth ? 'smooth' : 'auto'
      });
    };

    const target = e.target as HTMLElement;
    const isThumb = target.dataset.thumb === 'true';

    if (!isThumb) {
      scrollFromClientX(e.clientX, true);
    }

    const startClientX = e.clientX;
    const startScrollLeft = el.scrollLeft;

    const onPointerMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startClientX;
      const scrollDelta = (deltaX / usableTrack) * maxScroll;
      el.scrollLeft = Math.max(0, Math.min(maxScroll, startScrollLeft + scrollDelta));
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const handleStep = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -stepPx : stepPx,
      behavior: 'smooth'
    });
  };

  const isCompact = variant === 'compact';

  return (
    <div className={`w-full min-w-0 ${className}`}>
      <div
        ref={scrollRef}
        aria-label={ariaLabel}
        className={`overflow-x-auto no-scrollbar scroll-smooth ${scrollClassName}`}
      >
        {children}
      </div>

      {scrollState.hasOverflow && (
        <div
          className={`flex items-center gap-2 ${
            isCompact ? 'mt-1.5 px-1' : 'mt-2 px-0.5'
          } ${barContainerClassName}`}
        >
          {showArrows && (
            <button
              type="button"
              onClick={() => handleStep('left')}
              disabled={!scrollState.canScrollLeft}
              aria-label="Deslizar para a esquerda"
              className={`${
                isCompact ? 'w-5 h-5' : 'w-6 h-6'
              } rounded-full border border-sky-200 bg-white text-sky-700 hover:bg-sky-50 disabled:opacity-35 disabled:hover:bg-white disabled:cursor-default flex items-center justify-center transition-colors shrink-0 cursor-pointer`}
            >
              <ChevronLeft className={isCompact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
            </button>
          )}

          <div
            ref={trackRef}
            role="scrollbar"
            aria-orientation="horizontal"
            aria-valuenow={scrollState.valueNowPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Barra de rolagem horizontal"
            onPointerDown={handleTrackPointerDown}
            className={`flex-1 ${
              isCompact ? 'h-1.5' : 'h-2'
            } bg-sky-100 hover:bg-sky-100/90 border border-sky-200/80 rounded-full relative cursor-pointer touch-none select-none overflow-hidden`}
          >
            <div
              data-thumb="true"
              style={{
                width: `${scrollState.thumbWidthPct}%`,
                left: `${scrollState.thumbLeftPct}%`
              }}
              className="absolute top-0 bottom-0 bg-sky-500 hover:bg-sky-600 active:bg-sky-700 rounded-full transition-colors cursor-grab active:cursor-grabbing"
            />
          </div>

          {showArrows && (
            <button
              type="button"
              onClick={() => handleStep('right')}
              disabled={!scrollState.canScrollRight}
              aria-label="Deslizar para a direita"
              className={`${
                isCompact ? 'w-5 h-5' : 'w-6 h-6'
              } rounded-full border border-sky-200 bg-white text-sky-700 hover:bg-sky-50 disabled:opacity-35 disabled:hover:bg-white disabled:cursor-default flex items-center justify-center transition-colors shrink-0 cursor-pointer`}
            >
              <ChevronRight className={isCompact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
