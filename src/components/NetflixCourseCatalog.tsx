import React, { useState, useMemo } from 'react';
import { CourseModule, User } from '../types';
import { 
  Play, 
  BookOpen, 
  LogIn, 
  UserPlus, 
  Check, 
  Search, 
  Music, 
  Award, 
  Clock, 
  Sparkles,
  ChevronRight,
  X,
  FileText
} from 'lucide-react';
import { extractYouTubeVideoId, getYouTubeEmbedUrl } from '../utils/youtube';
import { getPublishedLessons } from '../utils/lessonStatus';
import { ExpandableText } from './ExpandableText';

export interface NetflixCourse {
  id: string;
  title: string;
  subtitle: string;
  tagline: string;
  description: string;
  instructor: string;
  instructorRole: string;
  matchScore: number;
  rating: number;
  releaseYear: number;
  level: 'Iniciante' | 'Intermediário' | 'Avançado' | 'Todos os Níveis';
  durationHours: string;
  episodesCount: number;
  category: string;
  coverImage: string;
  backdropImage: string;
  trailerVideoId: string;
  badgeText?: string;
  targetModuleId?: string;
  targetLessonId?: string;
  tags: string[];
  features: string[];
}

export interface NetflixCourseCatalogProps {
  modules?: CourseModule[];
  currentUser?: User | null;
  pastorCodeStatus?: any;
  onOpenCodeModal?: () => void;
  onOpenProfileModal?: () => void;
  onOpenInstallModal?: () => void;
  onGoToAuth: (mode?: 'login' | 'register') => void;
  onEnterCourse: (targetModuleId?: string, targetLessonId?: string) => void;
  onLogout?: () => void;
  activeRoleView?: string;
  onChangeRoleView?: (view: any) => void;
  isNetflixCatalogActive?: boolean;
  onExitCatalog?: () => void;
  notifications?: any[];
  onMarkNotificationAsRead?: any;
  onMarkAllNotificationsAsRead?: any;
  onNotificationAction?: any;
}

export const NetflixCourseCatalog: React.FC<NetflixCourseCatalogProps> = ({
  modules = [],
  currentUser,
  onGoToAuth,
  onEnterCourse = () => onGoToAuth('login')
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCourse, setSelectedCourse] = useState<NetflixCourse | null>(null);

  // Transform modules into clean course cards
  const catalogCourses: NetflixCourse[] = useMemo(() => {
    if (!modules || modules.length === 0) return [];
    return modules.map((m, index) => {
      const moduleAllLessons = [
        ...(m.lessons || []),
        ...((m.subModules || []).flatMap(sm => sm.lessons || []))
      ];
      const publishedCount = getPublishedLessons(moduleAllLessons).length;
      const isAllComingSoon = moduleAllLessons.length > 0 && publishedCount === 0;
      const defaultCovers = [
        'https://images.unsplash.com/photo-1520523839893-507552655782?auto=format&fit=crop&q=80&w=1000',
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&q=80&w=1000',
        'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&q=80&w=1000',
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&q=80&w=1000'
      ];
      const cover = m.coverImage || defaultCovers[index % defaultCovers.length];

      return {
        id: m.id,
        title: m.title,
        subtitle: (m as any).subtitle || 'Aprenda do Zero à Prática com Metodologia Passo a Passo',
        tagline: m.tagline || 'Método Completo e Acessível',
        description: m.description || (m as any).subtitle || 'Acesse aulas práticas, cifras completas e materiais de apoio para desenvolver seu talento no teclado com excelência.',
        instructor: (m as any).instructorName || 'Pastor/Professor',
        instructorRole: (m as any).instructorRole || 'Especialista em Música e Adoração',
        matchScore: 98,
        rating: 4.9,
        releaseYear: 2026,
        level: m.level || 'Todos os Níveis',
        durationHours: publishedCount > 0 ? `${Math.max(1, Math.round(publishedCount * 0.5))}h+` : 'Em Breve',
        episodesCount: publishedCount,
        category: m.category || 'Teclado & Adoração',
        coverImage: cover,
        backdropImage: cover,
        trailerVideoId: m.trailerVideoId || 'J---aiyznGQ',
        badgeText: isAllComingSoon ? 'Em Breve' : index === 0 ? 'Mais Popular' : undefined,
        targetModuleId: m.id,
        tags: m.tags || ['Teclado', 'Adoração', 'Passo a Passo'],
        features: [
          'Acesso completo a todas as videoaulas do curso',
          'Apostilas de apoio e cifras completas em PDF',
          'Suporte e materiais práticos integrados',
          'Certificado de conclusão digital'
        ]
      };
    });
  }, [modules]);

  const categories = useMemo(() => {
    const cats = new Set(catalogCourses.map(c => c.category));
    return ['Todos', ...Array.from(cats)];
  }, [catalogCourses]);

  const filteredCourses = useMemo(() => {
    return catalogCourses.filter(course => {
      const matchesCategory = selectedCategory === 'Todos' || course.category === selectedCategory;
      const matchesSearch = searchQuery === '' || 
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.instructor.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [catalogCourses, selectedCategory, searchQuery]);

  const handleStartCourse = (course: NetflixCourse) => {
    if (!currentUser) {
      onGoToAuth('login');
      return;
    }
    onEnterCourse(course.targetModuleId);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col selection:bg-sky-500 selection:text-white">
      
      {/* CLEAN MINIMALIST HEADER */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs overflow-x-clip">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-2 sm:gap-3 cursor-pointer min-w-0 shrink" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-sky-600 rounded-xl flex items-center justify-center shadow-md shadow-sky-600/20 text-white font-black text-base sm:text-lg shrink-0">
              🎹
            </div>
            <div className="min-w-0">
              <span className="text-sm sm:text-lg font-black tracking-tight text-slate-900 block leading-tight truncate">
                Teclado do Zero
              </span>
              <span className="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-sky-600">
                Plataforma de Cursos EAD
              </span>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700 hidden sm:inline">
                  Olá, <b>{currentUser.name}</b>
                </span>
                <button
                  onClick={() => onEnterCourse()}
                  className="px-3.5 sm:px-4 min-h-[40px] py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>Meu Painel</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={() => onGoToAuth('login')}
                  className="px-2.5 sm:px-4 min-h-[40px] py-2 text-xs font-bold text-slate-700 hover:text-sky-600 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Entrar</span>
                </button>
                <button
                  onClick={() => onGoToAuth('register')}
                  className="px-3 sm:px-4 min-h-[40px] py-2 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>Criar Conta</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* HERO BANNER SECTION */}
      <section className="bg-gradient-to-br from-sky-500 via-sky-600 to-sky-700 text-white py-8 sm:py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div className="max-w-4xl mx-auto text-center relative z-10 space-y-2.5 sm:space-y-4">
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-bold backdrop-blur-sm border border-white/25 max-w-full">
            <Sparkles className="w-3.5 h-3.5 text-sky-100 shrink-0" />
            <span className="truncate">Método Passo a Passo para Iniciantes e Ministros</span>
          </div>

          <h1 className="text-2xl sm:text-5xl font-black tracking-tight leading-tight">
            Aprenda Teclado do Zero <span className="text-sky-100">com Prática e Excelência</span>
          </h1>

          <div className="max-w-2xl mx-auto">
            <ExpandableText
              text="Cursos completos de teclado, teoria musical, harmonia e hinos para abençoar a sua igreja e ministério, de forma simples, clara e sem complicação."
              collapsedLines={2}
              minCharsForToggle={90}
              tone="light"
              className="text-sm sm:text-base text-sky-50 font-medium leading-relaxed"
              buttonClassName="mx-auto"
            />
          </div>

          {/* Search Box */}
          <div className="pt-4 max-w-xl mx-auto">
            <div className="relative flex items-center shadow-lg rounded-2xl overflow-hidden bg-white">
              <Search className="absolute left-4 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Pesquisar curso, professor ou assunto..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm font-semibold pl-12 pr-4 py-3.5 outline-none"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="pr-4 text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  Limpar
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* COURSES CATALOG SECTION */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8 min-w-0">
        
        {/* Category Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-5 h-5 text-sky-600 shrink-0" />
            <h2 className="text-base sm:text-lg font-black text-slate-900 truncate">Catálogo de Cursos</h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap max-w-full">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 min-h-[40px] py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Courses Grid */}
        {filteredCourses.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-slate-200 shadow-xs space-y-3">
            <Music className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="font-black text-slate-800 text-base">Nenhum curso encontrado</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Não encontramos nenhum curso correspondente à sua busca. Tente buscar por outro termo ou limpar os filtros.
            </p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory('Todos'); }}
              className="px-4 min-h-[40px] py-2 bg-sky-600 text-white text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap"
            >
              Ver Todos os Cursos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredCourses.map((course) => (
              <div 
                key={course.id}
                onClick={() => setSelectedCourse(course)}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group cursor-pointer"
              >
                {/* Course Banner Thumbnail */}
                <div className="relative aspect-video overflow-hidden bg-slate-100">
                  <img 
                    src={course.coverImage} 
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80"></div>
                  
                  {/* Category & Badge */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="px-2.5 py-1 bg-white/90 backdrop-blur-md text-slate-900 font-extrabold text-[10px] rounded-lg shadow-xs">
                      {course.category}
                    </span>
                    {course.badgeText && (
                      <span className="px-2.5 py-1 bg-sky-600 text-white font-extrabold text-[10px] rounded-lg shadow-xs">
                        {course.badgeText}
                      </span>
                    )}
                  </div>

                  {/* Episodes Count & Duration */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-[11px] font-bold">
                    <span className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-md">
                      <BookOpen className="w-3 h-3" />
                      {course.badgeText === 'Em Breve' ? 'Em Breve' : `${course.episodesCount} ${course.episodesCount === 1 ? 'Aula' : 'Aulas'}`}
                    </span>
                    <span className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-md">
                      <Clock className="w-3 h-3" />
                      {course.durationHours}
                    </span>
                  </div>
                </div>

                {/* Course Body */}
                <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between space-y-3 min-w-0">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-semibold text-slate-500 min-w-0">
                      <span className="truncate">{course.instructor}</span>
                      <span className="text-sky-600 font-bold shrink-0 whitespace-nowrap">{course.level}</span>
                    </div>

                    <h3 className="font-black text-slate-900 text-sm sm:text-base leading-snug group-hover:text-sky-600 transition-colors break-words">
                      {course.title}
                    </h3>

                    <ExpandableText
                      text={course.description}
                      collapsedLines={2}
                      className="text-xs text-slate-600 leading-relaxed"
                    />
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] sm:text-xs font-bold text-slate-600 truncate tabular-nums">
                      {course.badgeText === 'Em Breve' ? 'Aulas em breve' : `${course.episodesCount} ${course.episodesCount === 1 ? 'aula' : 'aulas'}`}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartCourse(course);
                      }}
                      className="px-3.5 min-h-[44px] sm:min-h-[40px] py-2 bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white font-extrabold text-xs rounded-xl transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{course.badgeText === 'Em Breve' ? 'Ver Curso' : 'Assistir'}</span>
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* COURSE DETAILS MODAL */}
      {selectedCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full p-5 sm:p-8 space-y-5 sm:space-y-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
            
            {/* Close Button */}
            <button
              onClick={() => setSelectedCourse(null)}
              aria-label="Fechar detalhes do curso"
              className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 w-9 h-9 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="space-y-2.5 sm:space-y-3 pr-9">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 bg-sky-100 text-sky-800 font-bold text-[11px] rounded-lg whitespace-nowrap">
                  {selectedCourse.category}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {selectedCourse.level}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug break-words">
                {selectedCourse.title}
              </h2>

              <ExpandableText
                text={selectedCourse.description}
                collapsedLines={3}
                className="text-xs sm:text-sm text-slate-600 leading-relaxed"
              />
            </div>

            {/* Instructor Info */}
            <div className="p-3.5 sm:p-4 bg-sky-50 rounded-2xl border border-sky-100 flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 bg-sky-600 text-white rounded-xl flex items-center justify-center font-bold text-sm shrink-0">
                👨‍🏫
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">{selectedCourse.instructor}</h4>
                <p className="text-[11px] text-slate-600 truncate">{selectedCourse.instructorRole}</p>
              </div>
            </div>

            {/* What you will learn / Features */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">O que está incluído no curso:</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedCourse.features.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Footer */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-500 font-medium tabular-nums">
                📚 <b>{selectedCourse.episodesCount}</b> videoaulas práticas
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() => setSelectedCourse(null)}
                  className="w-full sm:w-auto px-4 min-h-[44px] py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  Voltar
                </button>
                <button
                  onClick={() => {
                    const course = selectedCourse;
                    setSelectedCourse(null);
                    handleStartCourse(course);
                  }}
                  className="w-full sm:w-auto px-6 min-h-[44px] py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>Iniciar Curso Agora</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* CLEAN MINIMALIST FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-8 px-4 sm:px-6 lg:px-8 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">Teclado do Zero</span>
            <span>— Todos os direitos reservados.</span>
          </div>
          <p className="font-medium">
            Plataforma educacional desenvolvida para o ensino musical prático e adoração.
          </p>
        </div>
      </footer>

    </div>
  );
};
