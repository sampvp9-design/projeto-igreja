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
    id: 'netflix_dark',
    name: 'Midnight Slate',
    tone: 'Escuro Profundo',
    toneBadgeBg: 'bg-slate-950/80',
    toneBadgeText: 'text-sky-400',
    description: 'Preto carvão e cinza escuro com acentos azul celeste e safira.',
    isDark: true,
    swatches: ['#141414', '#181818', '#0284c7', '#ffffff'],
    bgMain: 'bg-[#141414]',
    bgCard: 'bg-[#181818]',
    bgCardHover: 'hover:bg-[#202020]',
    bgCardHeader: 'bg-[#222222]',
    borderCard: 'border-zinc-800',
    borderCardSubtle: 'border-zinc-850',
    bannerGradient: 'from-sky-950/90 via-zinc-900 to-[#181818]',
    bannerBorder: 'border-zinc-800',
    bannerBadgeBg: 'bg-sky-600/20',
    bannerBadgeText: 'text-sky-400',
    bannerBadgeBorder: 'border-sky-500/30',
    textPrimary: 'text-white',
    textSecondary: 'text-zinc-300',
    textMuted: 'text-zinc-400',
    textAccent: 'text-sky-500',
    btnPrimary: 'bg-sky-600 hover:bg-sky-700',
    btnPrimaryHover: 'hover:bg-sky-700',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-[#262626] hover:bg-[#333333]',
    btnSecondaryHover: 'hover:bg-[#333333]',
    btnSecondaryText: 'text-zinc-200',
    badgeAccentBg: 'bg-sky-600/20',
    badgeAccentText: 'text-sky-400',
    badgeAccentBorder: 'border-sky-500/30',
    progressFill: 'bg-sky-600',
    progressTrack: 'bg-zinc-800',
    ringColor: 'ring-sky-500',
    tabActiveBg: 'bg-sky-950/40',
    tabActiveBorder: 'border-sky-600',
    tabActiveText: 'text-sky-400'
  },
  {
    id: 'midnight_blue',
    name: 'Midnight Navy',
    tone: 'Escuro Noturno',
    toneBadgeBg: 'bg-sky-950/80',
    toneBadgeText: 'text-sky-300',
    description: 'Azul marinho sideral e grafite com toques de ciano e safira luminosa.',
    isDark: true,
    swatches: ['#090d16', '#0f172a', '#0284c7', '#38bdf8'],
    bgMain: 'bg-[#090d16]',
    bgCard: 'bg-[#0f172a]',
    bgCardHover: 'hover:bg-[#15203b]',
    bgCardHeader: 'bg-[#1e293b]',
    borderCard: 'border-slate-800',
    borderCardSubtle: 'border-slate-850',
    bannerGradient: 'from-sky-950/90 via-slate-900 to-[#0f172a]',
    bannerBorder: 'border-slate-800',
    bannerBadgeBg: 'bg-sky-500/20',
    bannerBadgeText: 'text-sky-300',
    bannerBadgeBorder: 'border-sky-500/30',
    textPrimary: 'text-white',
    textSecondary: 'text-slate-200',
    textMuted: 'text-slate-400',
    textAccent: 'text-sky-400',
    btnPrimary: 'bg-sky-600 hover:bg-sky-700',
    btnPrimaryHover: 'hover:bg-sky-700',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-slate-800 hover:bg-slate-700',
    btnSecondaryHover: 'hover:bg-slate-700',
    btnSecondaryText: 'text-slate-200',
    badgeAccentBg: 'bg-sky-500/20',
    badgeAccentText: 'text-sky-300',
    badgeAccentBorder: 'border-sky-500/30',
    progressFill: 'bg-sky-500',
    progressTrack: 'bg-slate-800',
    ringColor: 'ring-sky-500',
    tabActiveBg: 'bg-sky-950/40',
    tabActiveBorder: 'border-sky-500',
    tabActiveText: 'text-sky-300'
  },
  {
    id: 'emerald_sanctuary',
    name: 'Emerald Forest',
    tone: 'Escuro Botânico',
    toneBadgeBg: 'bg-emerald-950/80',
    toneBadgeText: 'text-emerald-300',
    description: 'Verde esmeralda profundo, musgo nobre e detalhes em menta suave.',
    isDark: true,
    swatches: ['#061a14', '#0b2920', '#059669', '#34d399'],
    bgMain: 'bg-[#061a14]',
    bgCard: 'bg-[#0b2920]',
    bgCardHover: 'hover:bg-[#10382c]',
    bgCardHeader: 'bg-[#124032]',
    borderCard: 'border-emerald-900/60',
    borderCardSubtle: 'border-emerald-950',
    bannerGradient: 'from-emerald-950/90 via-[#0b2920] to-[#061a14]',
    bannerBorder: 'border-emerald-900/60',
    bannerBadgeBg: 'bg-emerald-500/20',
    bannerBadgeText: 'text-emerald-300',
    bannerBadgeBorder: 'border-emerald-500/30',
    textPrimary: 'text-white',
    textSecondary: 'text-emerald-100',
    textMuted: 'text-emerald-400/80',
    textAccent: 'text-emerald-400',
    btnPrimary: 'bg-emerald-600 hover:bg-emerald-700',
    btnPrimaryHover: 'hover:bg-emerald-700',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-[#133e31] hover:bg-[#194f3e]',
    btnSecondaryHover: 'hover:bg-[#194f3e]',
    btnSecondaryText: 'text-emerald-100',
    badgeAccentBg: 'bg-emerald-500/20',
    badgeAccentText: 'text-emerald-300',
    badgeAccentBorder: 'border-emerald-500/30',
    progressFill: 'bg-emerald-500',
    progressTrack: 'bg-emerald-950',
    ringColor: 'ring-emerald-500',
    tabActiveBg: 'bg-emerald-950/40',
    tabActiveBorder: 'border-emerald-500',
    tabActiveText: 'text-emerald-300'
  },
  {
    id: 'royal_amethyst',
    name: 'Royal Amethyst',
    tone: 'Escuro Nobre',
    toneBadgeBg: 'bg-purple-950/80',
    toneBadgeText: 'text-purple-300',
    description: 'Violeta imperial e grafite aveludado com detalhes em ametista radiante.',
    isDark: true,
    swatches: ['#13091f', '#1c102e', '#7c3aed', '#c084fc'],
    bgMain: 'bg-[#13091f]',
    bgCard: 'bg-[#1c102e]',
    bgCardHover: 'hover:bg-[#271740]',
    bgCardHeader: 'bg-[#2a1745]',
    borderCard: 'border-purple-900/60',
    borderCardSubtle: 'border-purple-950',
    bannerGradient: 'from-purple-950/90 via-[#1c102e] to-[#13091f]',
    bannerBorder: 'border-purple-900/60',
    bannerBadgeBg: 'bg-purple-500/20',
    bannerBadgeText: 'text-purple-300',
    bannerBadgeBorder: 'border-purple-500/30',
    textPrimary: 'text-white',
    textSecondary: 'text-purple-100',
    textMuted: 'text-purple-300/80',
    textAccent: 'text-purple-400',
    btnPrimary: 'bg-purple-600 hover:bg-purple-700',
    btnPrimaryHover: 'hover:bg-purple-700',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-[#2a1845] hover:bg-[#38205c]',
    btnSecondaryHover: 'hover:bg-[#38205c]',
    btnSecondaryText: 'text-purple-100',
    badgeAccentBg: 'bg-purple-500/20',
    badgeAccentText: 'text-purple-300',
    badgeAccentBorder: 'border-purple-500/30',
    progressFill: 'bg-purple-500',
    progressTrack: 'bg-purple-950',
    ringColor: 'ring-purple-500',
    tabActiveBg: 'bg-purple-950/40',
    tabActiveBorder: 'border-purple-500',
    tabActiveText: 'text-purple-300'
  },
  {
    id: 'warm_sepia',
    name: 'Warm Sepia',
    tone: 'Neutro Médio / Terra',
    toneBadgeBg: 'bg-amber-950/80',
    toneBadgeText: 'text-amber-300',
    description: 'Tons de café, carvalho e fumo com iluminação quente em âmbar dourado.',
    isDark: true,
    swatches: ['#1c1917', '#292524', '#d97706', '#fbbf24'],
    bgMain: 'bg-[#1c1917]',
    bgCard: 'bg-[#292524]',
    bgCardHover: 'hover:bg-[#36312e]',
    bgCardHeader: 'bg-[#3b3531]',
    borderCard: 'border-stone-800',
    borderCardSubtle: 'border-stone-850',
    bannerGradient: 'from-amber-950/80 via-stone-900 to-[#292524]',
    bannerBorder: 'border-stone-800',
    bannerBadgeBg: 'bg-amber-500/20',
    bannerBadgeText: 'text-amber-300',
    bannerBadgeBorder: 'border-amber-500/30',
    textPrimary: 'text-white',
    textSecondary: 'text-stone-200',
    textMuted: 'text-stone-400',
    textAccent: 'text-amber-400',
    btnPrimary: 'bg-amber-600 hover:bg-amber-700',
    btnPrimaryHover: 'hover:bg-amber-700',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-[#3d3632] hover:bg-[#4d443f]',
    btnSecondaryHover: 'hover:bg-[#4d443f]',
    btnSecondaryText: 'text-stone-200',
    badgeAccentBg: 'bg-amber-500/20',
    badgeAccentText: 'text-amber-300',
    badgeAccentBorder: 'border-amber-500/30',
    progressFill: 'bg-amber-500',
    progressTrack: 'bg-stone-800',
    ringColor: 'ring-amber-500',
    tabActiveBg: 'bg-amber-950/40',
    tabActiveBorder: 'border-amber-500',
    tabActiveText: 'text-amber-300'
  },
  {
    id: 'nordic_slate',
    name: 'Azul Celeste & Branco Light',
    tone: 'Claro Amigável',
    toneBadgeBg: 'bg-sky-100',
    toneBadgeText: 'text-sky-800',
    description: 'Design moderno, amigável e acolhedor em tons de branco, azul celeste e azul claro.',
    isDark: false,
    swatches: ['#f0f9ff', '#ffffff', '#0284c7', '#0369a1'],
    bgMain: 'bg-sky-50/60',
    bgCard: 'bg-white',
    bgCardHover: 'hover:bg-sky-50/60',
    bgCardHeader: 'bg-sky-50',
    borderCard: 'border-sky-200',
    borderCardSubtle: 'border-sky-100',
    bannerGradient: 'from-sky-600 via-blue-600 to-indigo-700',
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
    progressFill: 'bg-sky-500',
    progressTrack: 'bg-sky-100',
    ringColor: 'ring-sky-400',
    tabActiveBg: 'bg-sky-100',
    tabActiveBorder: 'border-sky-600',
    tabActiveText: 'text-sky-900'
  },
  {
    id: 'pure_alabaster',
    name: 'Pure Alabaster',
    tone: 'Claro Clean',
    toneBadgeBg: 'bg-amber-100',
    toneBadgeText: 'text-amber-900',
    description: 'Branco alabastro imaculado, linhas finas e sutis detalhes em ouro nobre.',
    isDark: false,
    swatches: ['#fafafa', '#ffffff', '#b45309', '#18181b'],
    bgMain: 'bg-[#fafafa]',
    bgCard: 'bg-white',
    bgCardHover: 'hover:bg-zinc-50',
    bgCardHeader: 'bg-zinc-100',
    borderCard: 'border-zinc-300',
    borderCardSubtle: 'border-zinc-200',
    bannerGradient: 'from-zinc-900 via-zinc-800 to-amber-950',
    bannerBorder: 'border-zinc-700',
    bannerBadgeBg: 'bg-amber-500/20',
    bannerBadgeText: 'text-amber-300',
    bannerBadgeBorder: 'border-amber-500/30',
    textPrimary: 'text-zinc-900',
    textSecondary: 'text-zinc-700',
    textMuted: 'text-zinc-500',
    textAccent: 'text-amber-700',
    btnPrimary: 'bg-amber-600 hover:bg-amber-700',
    btnPrimaryHover: 'hover:bg-amber-700',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-zinc-200 hover:bg-zinc-300',
    btnSecondaryHover: 'hover:bg-zinc-300',
    btnSecondaryText: 'text-zinc-800',
    badgeAccentBg: 'bg-amber-100',
    badgeAccentText: 'text-amber-900',
    badgeAccentBorder: 'border-amber-300',
    progressFill: 'bg-amber-600',
    progressTrack: 'bg-zinc-200',
    ringColor: 'ring-amber-500',
    tabActiveBg: 'bg-amber-100/60',
    tabActiveBorder: 'border-amber-600',
    tabActiveText: 'text-amber-900'
  }
];

export const DEFAULT_COURSE_THEME_ID: CourseThemeId = 'nordic_slate';

export const DEFAULT_APP_THEMES = {
  studentThemeId: 'nordic_slate' as CourseThemeId,
  pastorThemeId: 'nordic_slate' as CourseThemeId,
  adminThemeId: 'nordic_slate' as CourseThemeId,
};

export function getCourseTheme(_themeId?: string): CourseTheme {
  const nordicSlate = COURSE_THEMES.find(t => t.id === 'nordic_slate');
  return nordicSlate || COURSE_THEMES[0];
}
