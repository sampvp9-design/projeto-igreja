import React, { useState, useRef } from 'react';
import { Volume2, Music, Sparkles } from 'lucide-react';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';

interface NoteKey {
  note: string;
  freq: number;
  isBlack: boolean;
  label: string;
}

const NOTES: NoteKey[] = [
  { note: 'C3', freq: 130.81, isBlack: false, label: 'C (Dó)' },
  { note: 'C#3', freq: 138.59, isBlack: true, label: 'C#' },
  { note: 'D3', freq: 146.83, isBlack: false, label: 'D (Ré)' },
  { note: 'D#3', freq: 155.56, isBlack: true, label: 'D#' },
  { note: 'E3', freq: 164.81, isBlack: false, label: 'E (Mi)' },
  { note: 'F3', freq: 174.61, isBlack: false, label: 'F (Fá)' },
  { note: 'F#3', freq: 185.00, isBlack: true, label: 'F#' },
  { note: 'G3', freq: 196.00, isBlack: false, label: 'G (Sol)' },
  { note: 'G#3', freq: 207.65, isBlack: true, label: 'G#' },
  { note: 'A3', freq: 220.00, isBlack: false, label: 'A (Lá)' },
  { note: 'A#3', freq: 233.08, isBlack: true, label: 'A#' },
  { note: 'B3', freq: 246.94, isBlack: false, label: 'B (Si)' },
  { note: 'C4', freq: 261.63, isBlack: false, label: 'C (Dó)' },
  { note: 'C#4', freq: 277.18, isBlack: true, label: 'C#' },
  { note: 'D4', freq: 293.66, isBlack: false, label: 'D (Ré)' },
  { note: 'D#4', freq: 311.13, isBlack: true, label: 'D#' },
  { note: 'E4', freq: 329.63, isBlack: false, label: 'E (Mi)' },
  { note: 'F4', freq: 349.23, isBlack: false, label: 'F (Fá)' },
  { note: 'F#4', freq: 369.99, isBlack: true, label: 'F#' },
  { note: 'G4', freq: 392.00, isBlack: false, label: 'G (Sol)' },
  { note: 'G#4', freq: 415.30, isBlack: true, label: 'G#' },
  { note: 'A4', freq: 440.00, isBlack: false, label: 'A (Lá)' },
  { note: 'A#4', freq: 466.16, isBlack: true, label: 'A#' },
  { note: 'B4', freq: 493.88, isBlack: false, label: 'B (Si)' },
];

let audioCtx: AudioContext | null = null;

export const InteractivePiano: React.FC = () => {
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const [isSustainActive, setIsSustainActive] = useState<boolean>(false);
  const sustainRef = useRef<boolean>(false);
  sustainRef.current = isSustainActive;

  const getAudioContext = () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  };

  const playTone = (freq: number) => {
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      const gain2 = ctx.createGain();

      const duration = sustainRef.current ? 3.8 : 1.2;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, ctx.currentTime);

      gain2.gain.setValueAtTime(0.08, ctx.currentTime);

      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      osc2.connect(gain2);
      gain2.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc2.start();
      osc.stop(ctx.currentTime + duration);
      osc2.stop(ctx.currentTime + duration);
    } catch {
      // Audio context fallbacks
    }
  };

  const handleKeyPress = (key: NoteKey) => {
    playTone(key.freq);
    setActiveNotes(prev => new Set(prev).add(key.note));

    const timeout = sustainRef.current ? 1800 : 400;
    setTimeout(() => {
      setActiveNotes(prev => {
        const next = new Set(prev);
        next.delete(key.note);
        return next;
      });
    }, timeout);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 text-slate-800 shadow-xs">
      {/* Piano Keys Visualizer FIRST at top */}
      <HorizontalScrollContainer
        ariaLabel="Teclado virtual deslizável"
        scrollClassName="relative pb-1 select-none"
      >
        <div className="flex min-w-[540px] h-36 bg-slate-50 p-2 rounded-xl border border-slate-200 relative justify-center">
          {NOTES.filter(n => !n.isBlack).map((whiteKey) => {
            const isActive = activeNotes.has(whiteKey.note);
            const octave = whiteKey.note.slice(-1);
            const rootLetter = whiteKey.note.slice(0, -1);
            const blackKeyNote = `${rootLetter}#${octave}`;
            const blackKey = NOTES.find(n => n.note === blackKeyNote);

            return (
              <div key={whiteKey.note} className="relative flex-1 max-w-[40px] h-full flex flex-col justify-end">
                {/* White Key */}
                <button
                  id={`piano-key-${whiteKey.note}`}
                  onClick={() => handleKeyPress(whiteKey)}
                  className={`w-full h-full rounded-b-md border transition-all duration-100 flex flex-col justify-end items-center pb-2 text-[10px] font-bold ${
                    isActive
                      ? 'bg-sky-500 text-white border-sky-400 shadow-lg shadow-sky-500/30 transform translate-y-1'
                      : 'bg-gradient-to-b from-slate-50 to-white text-slate-700 border-slate-200 hover:bg-sky-50'
                  }`}
                >
                  <span className="select-none">{whiteKey.label.split(' ')[0]}</span>
                </button>

                {/* Black Key Overlay if applicable */}
                {blackKey && ['C', 'D', 'F', 'G', 'A'].includes(rootLetter) && (
                  <button
                    id={`piano-key-${blackKey.note}`}
                    onClick={() => handleKeyPress(blackKey)}
                    style={{ left: '65%', width: '70%', height: '60%' }}
                    className={`absolute top-0 z-10 rounded-b-sm border border-slate-950 transition-all duration-100 flex items-end justify-center pb-1 text-[9px] font-bold ${
                      activeNotes.has(blackKey.note)
                        ? 'bg-sky-600 text-white shadow-md shadow-sky-600/50 border-sky-500'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="select-none">{blackKey.note.substring(0, 2)}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </HorizontalScrollContainer>

      {/* Title, description & Status text BELOW the Piano Keys */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2.5 border-t border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-sky-50 text-sky-600 rounded-lg border border-sky-100">
            <Music className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-950 text-xs sm:text-sm flex items-center gap-2">
              Teclado Virtual Interativo
              <span className="text-[10px] bg-sky-50 text-sky-700 font-extrabold px-2 py-0.5 rounded-full border border-sky-200">
                Prática em Tempo Real
              </span>
            </h3>
            <p className="text-[11px] text-slate-500">Clique nas teclas para praticar as notas enquanto assiste à aula</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Sustain Pedal Toggle Button */}
          <button
            id="btn-toggle-sustain"
            onClick={() => setIsSustainActive(prev => !prev)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center gap-1.5 ${
              isSustainActive
                ? 'bg-sky-600 text-white border-sky-500 shadow-md shadow-sky-600/30'
                : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${isSustainActive ? 'text-white' : 'text-sky-600'}`} />
            <span>Sustain: {isSustainActive ? 'LIGADO' : 'DESLIGADO'}</span>
          </button>

          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
            <Volume2 className="w-3.5 h-3.5 text-sky-600" />
            <span>Web Audio</span>
          </div>
        </div>
      </div>
    </div>
  );
};

