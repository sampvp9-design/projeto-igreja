import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Maximize, Minimize, RotateCcw, Loader2 } from 'lucide-react';

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      host?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === 'function') {
        try {
          previousReady();
        } catch {
          // ignore chained callback errors
        }
      }
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube IFrame API failed to initialize'));
      }
    };

    const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube IFrame API script'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

type PlayerStatus = 'idle' | 'playing' | 'paused' | 'ended' | 'error';

interface ProtectedVideoPlayerProps {
  videoId: string;
  ariaLabel?: string;
  watchThreshold?: number;
  onWatchThresholdReached?: () => void;
}

export const ProtectedVideoPlayer: React.FC<ProtectedVideoPlayerProps> = ({
  videoId,
  ariaLabel = 'Videoaula',
  watchThreshold = 0.9,
  onWatchThresholdReached
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountHostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const pendingPlayRef = useRef<boolean>(false);
  const pollTimerRef = useRef<number | null>(null);
  const hideControlsTimerRef = useRef<number | null>(null);
  const thresholdCallbackRef = useRef(onWatchThresholdReached);
  thresholdCallbackRef.current = onWatchThresholdReached;
  const thresholdTriggeredRef = useRef(false);

  const [isReady, setIsReady] = useState(false);
  const [status, setStatus] = useState<PlayerStatus>('idle');
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const clearPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const clearHideTimer = useCallback(() => {
    if (hideControlsTimerRef.current !== null) {
      window.clearTimeout(hideControlsTimerRef.current);
      hideControlsTimerRef.current = null;
    }
  }, []);

  const scheduleHideControls = useCallback(() => {
    clearHideTimer();
    hideControlsTimerRef.current = window.setTimeout(() => {
      setShowControls(false);
    }, 2800);
  }, [clearHideTimer]);

  const startPolling = useCallback(() => {
    clearPollTimer();
    pollTimerRef.current = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      try {
        const dur = p.getDuration();
        if (dur && dur > 0) setDuration(dur);
        const ct = p.getCurrentTime();
        if (Number.isFinite(ct) && ct >= 0) setCurrentTime(ct);
        if (
          !thresholdTriggeredRef.current &&
          dur > 0 &&
          Number.isFinite(ct) &&
          ct / dur >= watchThreshold
        ) {
          thresholdTriggeredRef.current = true;
          thresholdCallbackRef.current?.();
        }
      } catch {
        // ignore transient player state errors
      }
    }, 250);
  }, [clearPollTimer, watchThreshold]);

  // Initialize / reinitialize YouTube IFrame Player whenever videoId changes
  useEffect(() => {
    if (!videoId) return;
    let cancelled = false;

    setIsReady(false);
    setStatus('idle');
    setIsBuffering(false);
    setCurrentTime(0);
    setDuration(0);
    setShowControls(true);
    pendingPlayRef.current = false;
    thresholdTriggeredRef.current = false;
    clearPollTimer();
    clearHideTimer();

    if (playerRef.current) {
      try {
        playerRef.current.destroy();
      } catch {
        // ignore destroy errors
      }
      playerRef.current = null;
    }

    const hostEl = mountHostRef.current;
    if (!hostEl) return;
    hostEl.innerHTML = '';
    const playerTarget = document.createElement('div');
    playerTarget.className = 'w-full h-full';
    hostEl.appendChild(playerTarget);

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !hostEl.contains(playerTarget)) return;

        const player = new YT.Player(playerTarget, {
          videoId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            cc_load_policy: 0,
            enablejsapi: 1,
            origin: window.location.origin
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              playerRef.current = ev.target;
              try {
                const dur = ev.target.getDuration();
                if (dur && dur > 0) setDuration(dur);
              } catch {
                // ignore
              }
              setIsReady(true);
              if (pendingPlayRef.current) {
                pendingPlayRef.current = false;
                setIsBuffering(true);
                try {
                  ev.target.playVideo();
                } catch {
                  setIsBuffering(false);
                }
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const state = ev.data;
              if (state === YT.PlayerState.PLAYING) {
                setIsBuffering(false);
                setStatus('playing');
                try {
                  const dur = ev.target.getDuration();
                  if (dur && dur > 0) setDuration(dur);
                } catch {
                  // ignore
                }
                startPolling();
                scheduleHideControls();
              } else if (state === YT.PlayerState.PAUSED) {
                setIsBuffering(false);
                setStatus('paused');
                clearPollTimer();
                clearHideTimer();
                setShowControls(true);
              } else if (state === YT.PlayerState.ENDED) {
                setIsBuffering(false);
                setStatus('ended');
                clearPollTimer();
                clearHideTimer();
                setShowControls(true);
                try {
                  const dur = ev.target.getDuration();
                  if (dur && dur > 0) {
                    setDuration(dur);
                    setCurrentTime(dur);
                  }
                } catch {
                  // ignore
                }
                if (!thresholdTriggeredRef.current) {
                  thresholdTriggeredRef.current = true;
                  thresholdCallbackRef.current?.();
                }
              } else if (state === YT.PlayerState.BUFFERING) {
                setIsBuffering(true);
              }
            },
            onError: () => {
              if (cancelled) return;
              setIsBuffering(false);
              setStatus('error');
              clearPollTimer();
              clearHideTimer();
              setShowControls(true);
            }
          }
        });

        playerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('error');
        }
      });

    return () => {
      cancelled = true;
      clearPollTimer();
      clearHideTimer();
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
      if (mountHostRef.current) {
        mountHostRef.current.innerHTML = '';
      }
    };
  }, [videoId, clearPollTimer, clearHideTimer, startPolling, scheduleHideControls]);

  // Keep fullscreen state synced with browser
  useEffect(() => {
    const handleFsChange = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element | null }).webkitFullscreenElement;
      setIsFullscreen(Boolean(fsEl && fsEl === containerRef.current));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  const handleTogglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p || !isReady) {
      pendingPlayRef.current = true;
      setIsBuffering(true);
      return;
    }

    if (status === 'playing') {
      try {
        p.pauseVideo();
      } catch {
        // ignore
      }
      setStatus('paused');
      clearPollTimer();
      clearHideTimer();
      setShowControls(true);
    } else {
      if (status === 'ended') {
        try {
          p.seekTo(0, true);
          setCurrentTime(0);
        } catch {
          // ignore
        }
      }
      setIsBuffering(true);
      try {
        p.playVideo();
      } catch {
        setIsBuffering(false);
      }
      scheduleHideControls();
    }
  }, [isReady, status, clearPollTimer, clearHideTimer, scheduleHideControls]);

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = parseFloat(e.target.value);
    setCurrentTime(next);
    if (playerRef.current && isReady) {
      try {
        playerRef.current.seekTo(next, true);
      } catch {
        // ignore
      }
    }
    if (status === 'playing') {
      scheduleHideControls();
    }
  };

  const handleToggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      const fsEl =
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element | null }).webkitFullscreenElement;
      if (fsEl) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as unknown as { webkitExitFullscreen?: () => Promise<void> }).webkitExitFullscreen) {
          await (document as unknown as { webkitExitFullscreen: () => Promise<void> }).webkitExitFullscreen();
        }
      } else {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if ((el as unknown as { webkitRequestFullscreen?: () => Promise<void> }).webkitRequestFullscreen) {
          await (el as unknown as { webkitRequestFullscreen: () => Promise<void> }).webkitRequestFullscreen();
        }
      }
    } catch {
      // Silently ignore fullscreen restrictions in embedded/iOS browsers
    }
    if (status === 'playing') {
      scheduleHideControls();
    }
  };

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const showCleanCover = status !== 'playing' || isBuffering;
  const controlsVisible = showControls || status !== 'playing' || isSeeking;
  const thumbUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return (
    <div
      ref={containerRef}
      aria-label={ariaLabel}
      onMouseMove={() => {
        if (status === 'playing') {
          setShowControls(true);
          scheduleHideControls();
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative bg-slate-950 overflow-hidden select-none ${
        isFullscreen ? 'h-screen w-screen flex items-center justify-center' : 'w-full aspect-video rounded-xl sm:rounded-2xl shadow-md border border-slate-200'
      }`}
    >
      {/* 16:9 Clipping Viewport: hides YouTube top chrome (title + channel avatar) and bottom watermark while keeping the 16:9 video centered and uncropped */}
      <div
        className={`relative overflow-hidden bg-slate-950 ${
          isFullscreen ? 'w-[min(100vw,calc(100vh*16/9))] aspect-video' : 'w-full h-full'
        }`}
      >
        {/* YouTube IFrame Mount — oversized vertically so YouTube overlays live outside the clipped edges, and pointer-events-none blocks all clicks/hovers */}
        <div
          ref={mountHostRef}
          className="absolute inset-x-0 -top-[90px] h-[calc(100%+180px)] pointer-events-none [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:border-0 [&_iframe]:pointer-events-none"
        />

        {/* Transparent Click-Shield over active video: only toggles Play/Pause inside our app */}
        {status === 'playing' && !isBuffering && (
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label="Pausar aula"
            className="absolute inset-0 z-10 w-full h-full bg-transparent cursor-pointer focus:outline-none"
          />
        )}
      </div>

      {/* Clean Opaque Cover on Idle / Paused / Ended / Buffering / Error (hides YouTube title, channel & suggestions) */}
      {showCleanCover && (
        <button
          type="button"
          onClick={status === 'error' ? undefined : handleTogglePlay}
          disabled={status === 'error'}
          aria-label={
            status === 'ended'
              ? 'Assistir novamente'
              : status === 'paused'
              ? 'Continuar aula'
              : 'Reproduzir aula'
          }
          className={`absolute inset-0 z-20 w-full h-full flex flex-col items-center justify-center bg-slate-950 overflow-hidden focus:outline-none ${
            status === 'error' ? 'cursor-default' : 'cursor-pointer group'
          }`}
        >
          {/* Softened backdrop thumbnail without any YouTube text or logos */}
          <img
            src={thumbUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105 blur-[1.5px] pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/70 pointer-events-none" />

          {status === 'error' ? (
            <div className="relative z-10 px-4 text-center space-y-1.5">
              <p className="text-sm font-bold text-white">Não foi possível carregar o vídeo</p>
              <p className="text-xs text-slate-300">Tente atualizar a página ou avançar para a próxima aula.</p>
            </div>
          ) : (
            <div className="relative z-10 flex flex-col items-center gap-2.5">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-sky-600 group-hover:bg-sky-500 text-white shadow-xl flex items-center justify-center transition-transform duration-150 group-active:scale-95 border-2 border-white/25">
                {isBuffering ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : status === 'ended' ? (
                  <RotateCcw className="w-6 h-6 sm:w-7 sm:h-7" />
                ) : (
                  <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current ml-0.5" />
                )}
              </div>
              {!isBuffering && (
                <span className="text-xs font-bold text-white/95 tracking-wide drop-shadow-sm">
                  {status === 'ended' ? 'Assistir novamente' : status === 'paused' ? 'Continuar' : 'Assistir aula'}
                </span>
              )}
            </div>
          )}
        </button>
      )}

      {/* Minimal Custom Control Bar: Play/Pause, Timeline Seek + Time, Fullscreen */}
      <div
        className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-transparent px-2 sm:px-3 pb-1.5 pt-5 transition-opacity duration-200 ${
          controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* 1. Play / Pause */}
          <button
            type="button"
            id="btn-player-toggle-play"
            onClick={handleTogglePlay}
            aria-label={status === 'playing' ? 'Pausar' : 'Reproduzir'}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg text-white hover:bg-white/15 active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer"
          >
            {status === 'playing' ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : status === 'ended' ? (
              <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          {/* 2. Progress Bar + Time */}
          <div className="flex-1 flex items-center gap-2 min-w-0">
            <div className="relative flex-1 h-7 flex items-center">
              <div className="w-full h-1.5 bg-white/25 rounded-full overflow-hidden pointer-events-none">
                <div
                  className="h-full bg-sky-400 rounded-full transition-[width] duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                aria-label="Posição do vídeo"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.5}
                value={Math.min(currentTime, duration > 0 ? duration : 100)}
                disabled={duration <= 0}
                onMouseDown={() => setIsSeeking(true)}
                onMouseUp={() => setIsSeeking(false)}
                onTouchStart={() => setIsSeeking(true)}
                onTouchEnd={() => setIsSeeking(false)}
                onChange={handleSeekChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
              />
            </div>

            <span className="text-[11px] font-semibold text-white/90 tabular-nums whitespace-nowrap shrink-0">
              {formatTime(currentTime)}<span className="text-white/50 mx-0.5">/</span>{formatTime(duration)}
            </span>
          </div>

          {/* 3. Fullscreen (on wrapper container so shield & custom controls stay active) */}
          <button
            type="button"
            id="btn-player-fullscreen"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg text-white hover:bg-white/15 active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer"
          >
            {isFullscreen ? <Minimize className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
