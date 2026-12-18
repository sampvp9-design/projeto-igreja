import { CourseThemeId } from '../types';

export interface CourseTheme {
  id: CourseThemeId;
  name: string;
  tone: string;
  toneBadgeBg: string;
  toneBadgeText: string;
  description: string;
  isDark: boolean;
  swatches: string[]; // [mainBg, cardBg, accent, text]
  
  // Container & Layout Classes
  bgMain: string;
  bgCard: string;
  bgCardHover: string;
  bgCardHeader: string;
  borderCard: string;
  borderCardSubtle: string;
  
  // Banner & Hero Gradients
  bannerGradient: string;
  bannerBorder: string;
  bannerBadgeBg: string;
  bannerBadgeText: string;
  bannerBadgeBorder: string;
  
  // Typography
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textAccent: string;
  
  // Buttons & Accents
  btnPrimary: string;
  btnPrimaryHover: string;
  btnPrimaryText: string;
  btnSecondary: string;
  btnSecondaryHover: string;
  btnSecondaryText: string;
  
  // Accent Badges & Highlights
  badgeAccentBg: string;
  badgeAccentText: string;
  badgeAccentBorder: string;
  
  // Progress Bar & Indicators
  progressFill: string;
  progressTrack: string;
  
  // Ring & Active Tab States
  ringColor: string;
  tabActiveBg: string;
  tabActiveBorder: string;
  tabActiveText: string;
}

export const COURSE_THEMES: CourseTheme[] = [
  {
    id: 'nordic_slate',
    name: 'Azul Celeste & Branco Claro',
    tone: 'Padrão Oficial',
    toneBadgeBg: 'bg-sky-100',
    toneBadgeText: 'text-sky-800',
    description: 'Paleta unificada em branco claro e azul celeste de alta legibilidade em todo o sistema.',
    isDark: false,
    swatches: ['#f0f9ff', '#ffffff', '#0284c7', '#0369a1'],
    bgMain: 'bg-sky-50/60',
    bgCard: 'bg-white',
    bgCardHover: 'hover:bg-sky-50/60',
    bgCardHeader: 'bg-sky-50',
    borderCard: 'border-sky-200',
    borderCardSubtle: 'border-sky-100',
    bannerGradient: 'from-sky-600 via-sky-500 to-sky-700',
    bannerBorder: 'border-sky-400',
    bannerBadgeBg: 'bg-white/20',
    bannerBadgeText: 'text-white',
    bannerBadgeBorder: 'border-white/30',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-500',
    textAccent: 'text-sky-600',
    btnPrimary: 'bg-sky-600 hover:bg-sky-700',
    btnPrimaryHover: 'hover:bg-sky-700',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-sky-100 hover:bg-sky-200',
    btnSecondaryHover: 'hover:bg-sky-200',
    btnSecondaryText: 'text-sky-900',
    badgeAccentBg: 'bg-sky-100',
    badgeAccentText: 'text-sky-800',
    badgeAccentBorder: 'border-sky-200',
    progressFill: 'bg-sky-600',
    progressTrack: 'bg-sky-100',
    ringColor: 'ring-sky-400',
    tabActiveBg: 'bg-sky-50',
    tabActiveBorder: 'border-sky-600',
    tabActiveText: 'text-sky-900'
  }
];

export const DEFAULT_COURSE_THEME_ID: CourseThemeId = 'nordic_slate';

export const DEFAULT_APP_THEMES = {
  studentThemeId: 'nordic_slate' as CourseThemeId,
  pastorThemeId: 'nordic_slate' as CourseThemeId,
  adminThemeId: 'nordic_slate' as CourseThemeId,
};

export function getCourseTheme(_themeId?: string): CourseTheme {
  return COURSE_THEMES[0];
}
