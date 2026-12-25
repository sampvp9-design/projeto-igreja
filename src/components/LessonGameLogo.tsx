import React from 'react';
import { sanitizeSafeExternalUrl } from '../utils/lessonStatus';

interface LessonGameLogoProps {
  url: string;
  size?: 'sm' | 'md';
  isPreview?: boolean;
}

const GameLogoArtwork: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg
    viewBox="0 0 96 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Soft glow & playful stars */}
    <circle cx="48" cy="48" r="44" fill="url(#gameLogoBg)" />
    <path
      d="M22 22L23.6 26.4L28 28L23.6 29.6L22 34L20.4 29.6L16 28L20.4 26.4L22 22Z"
      fill="#FDE68A"
    />
    <path
      d="M76 20L77.1 22.9L80 24L77.1 25.1L76 28L74.9 25.1L72 24L74.9 22.9L76 20Z"
      fill="#BAE6FD"
    />
    <circle cx="77" cy="70" r="3" fill="#FDE68A" />
    <circle cx="19" cy="67" r="2.2" fill="#BAE6FD" />

    {/* Top cable curve */}
    <path
      d="M48 31C48 25 53 22 58 22"
      stroke="#E0F2FE"
      strokeWidth="3.5"
      strokeLinecap="round"
    />

    {/* Controller shadow */}
    <ellipse cx="48" cy="72" rx="28" ry="6" fill="#0C4A6E" fillOpacity="0.24" />

    {/* Controller body */}
    <path
      d="M26 35C20 35 15 41 13 51C11 61 13 69 20 71C25 72.5 29 67 32 62.5C33.5 60.5 36 59 38.5 59H57.5C60 59 62.5 60.5 64 62.5C67 67 71 72.5 76 71C83 69 85 61 83 51C81 41 76 35 70 35H26Z"
      fill="#FFFFFF"
      stroke="#E0F2FE"
      strokeWidth="2.5"
    />

    {/* Inner controller soft highlight */}
    <path
      d="M27 38H69C73.5 38 77.5 42.2 79.3 50C75 44.5 70 42.5 63 42.5H33C26 42.5 21 44.5 16.7 50C18.5 42.2 22.5 38 27 38Z"
      fill="#F0F9FF"
    />

    {/* Cute D-Pad */}
    <rect x="25.5" y="45" width="7" height="16" rx="3" fill="#0284C7" />
    <rect x="21" y="49.5" width="16" height="7" rx="3" fill="#0284C7" />
    <circle cx="29" cy="53" r="1.8" fill="#BAE6FD" />

    {/* Cute Action Buttons */}
    <circle cx="66" cy="48.5" r="3.4" fill="#F59E0B" />
    <circle cx="72" cy="54" r="3.4" fill="#10B981" />
    <circle cx="60" cy="54" r="3.4" fill="#F43F5E" />
    <circle cx="66" cy="59.5" r="3.4" fill="#0EA5E9" />

    {/* Tiny happy play face in center */}
    <circle cx="43.5" cy="49.5" r="1.8" fill="#0F172A" />
    <circle cx="52.5" cy="49.5" r="1.8" fill="#0F172A" />
    <circle cx="44.2" cy="48.9" r="0.6" fill="#FFFFFF" />
    <circle cx="53.2" cy="48.9" r="0.6" fill="#FFFFFF" />
    <path
      d="M44.5 53.5C45.8 55.2 50.2 55.2 51.5 53.5"
      stroke="#0F172A"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <circle cx="40.5" cy="52.5" r="1.7" fill="#FDA4AF" fillOpacity="0.65" />
    <circle cx="55.5" cy="52.5" r="1.7" fill="#FDA4AF" fillOpacity="0.65" />

    <defs>
      <linearGradient id="gameLogoBg" x1="8" y1="6" x2="88" y2="90" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0EA5E9" />
        <stop offset="0.55" stopColor="#0284C7" />
        <stop offset="1" stopColor="#0369A1" />
      </linearGradient>
    </defs>
  </svg>
);

export const LessonGameLogo: React.FC<LessonGameLogoProps> = ({
  url,
  size = 'md',
  isPreview = false
}) => {
  const safeUrl = sanitizeSafeExternalUrl(url);
  const dimensionClass = size === 'sm' ? 'w-14 h-14' : 'w-20 h-20 sm:w-24 sm:h-24';

  const logoContent = (
    <div
      className={`group relative inline-flex items-center justify-center rounded-3xl p-1.5 bg-gradient-to-br from-sky-400 via-sky-500 to-sky-700 shadow-md ring-4 ring-sky-100 transition-all duration-200 ${
        isPreview ? '' : 'hover:scale-105 hover:-translate-y-0.5 hover:shadow-lg hover:ring-sky-200 active:scale-95'
      }`}
    >
      <GameLogoArtwork className={dimensionClass} />
    </div>
  );

  if (isPreview || !safeUrl) {
    return (
      <div className="inline-flex items-center justify-center" aria-label="Prévia da logo do joguinho">
        {logoContent}
      </div>
    );
  }

  return (
    <a
      id="link-lesson-game-logo"
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Abrir joguinho da aula"
      className="inline-flex items-center justify-center rounded-3xl focus:outline-none focus:ring-4 focus:ring-sky-300 cursor-pointer"
    >
      {logoContent}
    </a>
  );
};
