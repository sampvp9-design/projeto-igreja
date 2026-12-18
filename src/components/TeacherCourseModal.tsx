import React, { useState, useEffect } from 'react';
import { CourseModule, CourseThemeId, User } from '../types';
import {
  X, Save, Palette, Sparkles, Tag, DollarSign,
  BookOpen, Film, Layers, CheckCircle2, AlertCircle
} from 'lucide-react';
import { COURSE_THEMES, getCourseTheme } from '../utils/courseThemes';
import { extractYouTubeVideoId } from '../utils/youtube';
import { PhotoUploader } from './PhotoUploader';
import { HorizontalScrollContainer } from './HorizontalScrollContainer';

interface TeacherCourseModalProps {
  isOpen: boolean;
  editingCourse?: CourseModule | null;
  professorName: string;
  professorId?: string;
  allUsers?: User[];
  onClose: () => void;
  onSave: (courseData: Partial<CourseModule>) => void;
}

const COVER_PRESETS = [
  {
    label: 'Teclado & Piano Worship',
    cover: 'https://images.unsplash.com/photo-1520523839898-507127053c37?w=800&auto=format&fit=crop&q=80',
    backdrop: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1600&auto=format&fit=crop&q=80'
  },
  {
    label: 'Guitarra Worship',
    cover: 'https://images.unsplash.com/photo-1550291652-6ea9114a47b1?w=800&auto=format&fit=crop&q=80',
    backdrop: 'https://images.unsplash.com/photo-1550291652-6ea9114a47b1?w=1600&auto=format&fit=crop&q=80'
  },
  {
    label: 'Bateria Congregacional',
    cover: 'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=800&auto=format&fit=crop&q=80',
    backdrop: 'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=1600&auto=format&fit=crop&q=80'
  },
  {
    label: 'Louvor & Adoração ao Vivo',
    cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&auto=format&fit=crop&q=80',
    backdrop: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=1600&auto=format&fit=crop&q=80'
  }
];

export const TeacherCourseModal: React.FC<TeacherCourseModalProps> = ({
  isOpen,
  editingCourse,
  professorName,
  professorId,
  onClose,
  onSave
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'appearance' | 'catalog' | 'pricing'>('general');

  // General Fields
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<'Iniciante' | 'Intermediário' | 'Avançado'>('Iniciante');
  const [category, setCategory] = useState<'Louvor & Adoração' | 'Harmonia & Teoria' | 'Hinos da Harpa' | 'Worship Contemporâneo' | 'Ministério de Louvor'>('Louvor & Adoração');

  // Theme & Appearance
  const [colorPaletteId, setColorPaletteId] = useState<CourseThemeId>('nordic_slate');

  // Catalog Media & Highlights
  const [coverImage, setCoverImage] = useState('');
  const [backdropImage, setBackdropImage] = useState('');
  const [trailerVideoId, setTrailerVideoId] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [isOriginal, setIsOriginal] = useState(false);
  const [isComingSoon, setIsComingSoon] = useState(false);
  const [tagsStr, setTagsStr] = useState('');
  const [featuresStr, setFeaturesStr] = useState('');

  // Pricing
  const [isFree, setIsFree] = useState(false);
  const [price, setPrice] = useState<number>(0);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setValidationError(null);
    if (editingCourse) {
      setTitle(editingCourse.title || '');
      setTagline(editingCourse.tagline || '');
      setDescription(editingCourse.description || '');
      setLevel((editingCourse.level as any) || 'Iniciante');
      setCategory((editingCourse.category as any) || 'Louvor & Adoração');
      setColorPaletteId(editingCourse.colorPaletteId || 'nordic_slate');

      setCoverImage(editingCourse.coverImage || '');
      setBackdropImage(editingCourse.backdropImage || '');
      setTrailerVideoId(editingCourse.trailerVideoId || '');
      setBadgeText(editingCourse.badgeText || '');
      setIsOriginal(editingCourse.isOriginal || false);
      setIsComingSoon(editingCourse.isComingSoon || false);
      setTagsStr(editingCourse.tags ? editingCourse.tags.join(', ') : '');
      setFeaturesStr(editingCourse.features ? editingCourse.features.join('\n') : '');

      setIsFree(editingCourse.isFree || false);
      setPrice(editingCourse.price || 0);
    } else {
      setTitle('');
      setTagline('');
      setDescription('');
      setLevel('Iniciante');
      setCategory('Louvor & Adoração');
      setColorPaletteId('nordic_slate');

      setCoverImage('https://images.unsplash.com/photo-1520523839898-507127053c37?w=800&auto=format&fit=crop&q=80');
      setBackdropImage('https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1600&auto=format&fit=crop&q=80');
      setTrailerVideoId('');
      setBadgeText('NOVO');
      setIsOriginal(false);
      setIsComingSoon(false);
      setTagsStr('#Teclado, #Louvor, #Adoração, #Worship');
      setFeaturesStr('Aprenda do zero ao avançado\nDomínio de acordes e inversões\nPrática congregacional ao vivo');

      setIsFree(false);
      setPrice(0);
    }
  }, [editingCourse, isOpen]);

  if (!isOpen) return null;

  const currentSelectedTheme = getCourseTheme(colorPaletteId);

  const handleApplyCoverPreset = (preset: typeof COVER_PRESETS[0]) => {
    setCoverImage(preset.cover);
    setBackdropImage(preset.backdrop);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setValidationError('Por favor, informe o título do curso na aba 1. Informações Gerais.');
      setActiveTab('general');
      return;
    }
    setValidationError(null);

    const cleanTrailerId = extractYouTubeVideoId(trailerVideoId) || trailerVideoId.trim();

    const courseData: Partial<CourseModule> = {
      title: title.trim(),
      tagline: tagline.trim() || undefined,
      description: description.trim() || 'Descrição do curso',
      level,
      category,
      colorPaletteId,
      professorName,
      professorId,
      coProfessorIds: editingCourse?.coProfessorIds || [],
      coProfessorNames: editingCourse?.coProfessorNames || [],
      coverImage: coverImage.trim() || undefined,
      backdropImage: backdropImage.trim() || undefined,
      trailerVideoId: cleanTrailerId || undefined,
      badgeText: badgeText.trim() || undefined,
      isOriginal,
      isComingSoon,
      tags: tagsStr ? tagsStr.split(',').map(t => t.trim()).filter(Boolean) : undefined,
      features: featuresStr ? featuresStr.split('\n').map(f => f.trim()).filter(Boolean) : undefined,
      isFree,
      price: isFree ? 0 : Number(price)
    };

    onSave(courseData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-900 animate-in fade-in zoom-in-95">

        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                {editingCourse ? `Personalizar Curso: ${editingCourse.title}` : 'Criar Novo Curso Completo'}
              </h2>
              <p className="text-xs text-slate-500">
                Professor: <span className="font-bold text-sky-700">{professorName}</span> · Personalize capa, paleta visual, tags e acesso.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Validation Error Banner */}
        {validationError && (
          <div className="p-3.5 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between gap-2 px-6">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationError(null)}
              className="text-rose-500 hover:text-rose-800 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <HorizontalScrollContainer
          ariaLabel="Abas de configuração do curso"
          className="border-b border-slate-200 bg-white px-4 sm:px-6 pb-1.5 shrink-0"
          scrollClassName="flex gap-2"
          variant="compact"
        >
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'general'
                ? 'border-sky-600 text-sky-700 bg-sky-50/70 rounded-t-xl'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>1. Informações Gerais</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('appearance')}
            className={`py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'appearance'
                ? 'border-sky-600 text-sky-700 bg-sky-50/70 rounded-t-xl'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Palette className="w-4 h-4 text-sky-600" />
            <span>2. Tema & Paleta</span>
            <span className="text-[11px] text-slate-500 font-medium">({currentSelectedTheme.name})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'catalog'
                ? 'border-sky-600 text-sky-700 bg-sky-50/70 rounded-t-xl'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4 text-sky-600" />
            <span>3. Capas & Vitrine</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pricing')}
            className={`py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'pricing'
                ? 'border-sky-600 text-sky-700 bg-sky-50/70 rounded-t-xl'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <DollarSign className="w-4 h-4 text-emerald-600" />
            <span>4. Preço & Acesso</span>
          </button>
        </HorizontalScrollContainer>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 bg-white">

          {/* TAB 1: GENERAL */}
          {activeTab === 'general' && (
            <div className="space-y-5 animate-in fade-in">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Título do Curso *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Curso de Teclado no Louvor - Módulo Essencial"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Slogan / Chamada de Apresentação</label>
                <input
                  type="text"
                  placeholder="Ex: Do zero à ministração ao vivo no teclado com segurança e clareza"
                  value={tagline}
                  onChange={e => setTagline(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Nível do Curso</label>
                  <select
                    value={level}
                    onChange={e => setLevel(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="Iniciante">Iniciante (Começando do Zero)</option>
                    <option value="Intermediário">Intermediário (Já Toca na Igreja)</option>
                    <option value="Avançado">Avançado (Rearmonização & Worship)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Categoria Principal</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="Louvor & Adoração">Louvor & Adoração</option>
                    <option value="Harmonia & Teoria">Harmonia & Teoria</option>
                    <option value="Hinos da Harpa">Hinos da Harpa</option>
                    <option value="Worship Contemporâneo">Worship Contemporâneo</option>
                    <option value="Ministério de Louvor">Ministério de Louvor</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Descrição Completa do Curso</label>
                <textarea
                  rows={4}
                  placeholder="Descreva detalhadamente a metodologia, os módulos e o que os alunos serão capazes de realizar ao final do curso."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                />
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-sky-600" />
                  <span>Destaques & O que o Aluno vai Aprender (1 por linha)</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Formação de acordes com sétima e nona&#10;Condução rítmica congregacional&#10;Ambiência e timbres de pads"
                  value={featuresStr}
                  onChange={e => setFeaturesStr(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                />
              </div>
            </div>
          )}

          {/* TAB 2: APPEARANCE & THEMES */}
          {activeTab === 'appearance' && (
            <div className="space-y-5 animate-in fade-in">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Palette className="w-4 h-4 text-sky-600" />
                  <span>Identidade Visual & Paleta de Cores do Curso</span>
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Selecione a paleta de referência para este curso. O ambiente do aluno segue o padrão claro e legível da plataforma.
                </p>
              </div>

              {/* Themes Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {COURSE_THEMES.map(theme => {
                  const isSelected = colorPaletteId === theme.id;
                  return (
                    <div
                      key={theme.id}
                      onClick={() => setColorPaletteId(theme.id)}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-3 text-left ${
                        isSelected
                          ? 'border-sky-600 bg-sky-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                            <span>{theme.name}</span>
                            {isSelected && <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />}
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 block mt-0.5">
                            {theme.tone}
                          </span>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-600 line-clamp-2">{theme.description}</p>

                      {/* Swatches Bar */}
                      <div className="flex items-center gap-1.5 pt-1">
                        {theme.swatches.map((colorHex, idx) => (
                          <div
                            key={idx}
                            className="w-5 h-5 rounded-full border border-slate-300"
                            style={{ backgroundColor: colorHex }}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: CATALOG PRESENTATION & COVERS */}
          {activeTab === 'catalog' && (
            <div className="space-y-5 animate-in fade-in">
              {/* Presets Gallery */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Film className="w-4 h-4 text-sky-600" />
                  <span>Modelos de Capas Prontas para o Catálogo:</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {COVER_PRESETS.map(p => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => handleApplyCoverPreset(p)}
                      className="text-left p-2.5 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-400 transition-all text-xs group cursor-pointer"
                    >
                      <img src={p.cover} alt={p.label} className="w-full h-20 object-cover rounded-lg mb-1.5" />
                      <div className="font-bold text-slate-800 group-hover:text-sky-700 truncate">{p.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Cover & Backdrop Photo Uploaders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <PhotoUploader
                    value={coverImage}
                    onChange={(val) => setCoverImage(val)}
                    onRemove={() => setCoverImage('')}
                    label="Capa do Curso"
                    description="Upload do celular ou computador para exibição no catálogo."
                    aspectRatio="16:9"
                    helperBadge="celular/câmera"
                  />
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <PhotoUploader
                    value={backdropImage}
                    onChange={(val) => setBackdropImage(val)}
                    onRemove={() => setBackdropImage('')}
                    label="Banner de Apresentação"
                    description="Imagem ampla em alta resolução para o cabeçalho do curso."
                    aspectRatio="21:9"
                    helperBadge="banner amplo"
                  />
                </div>
              </div>

              {/* Badges & Intro Video */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Vídeo de Apresentação (YouTube)</label>
                  <input
                    type="text"
                    placeholder="Ex: J---aiyznGQ ou link do YouTube"
                    value={trailerVideoId}
                    onChange={e => setTrailerVideoId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Texto do Selo na Vitrine</label>
                  <input
                    type="text"
                    placeholder="Ex: NOVO, ESSENCIAL, RECOMENDADO"
                    value={badgeText}
                    onChange={e => setBadgeText(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Clean Highlight Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
                  <div>
                    <h5 className="font-bold text-xs text-slate-900">Curso em Destaque</h5>
                    <p className="text-[11px] text-slate-500">Exibe selo de destaque limpo na listagem de cursos</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isOriginal}
                    onChange={e => setIsOriginal(e.target.checked)}
                    className="w-5 h-5 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
                  <div>
                    <h5 className="font-bold text-xs text-slate-900">Marcar como "Em Breve"</h5>
                    <p className="text-[11px] text-slate-500">Sinaliza o curso como lançamento futuro no catálogo</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isComingSoon}
                    onChange={e => setIsComingSoon(e.target.checked)}
                    className="w-5 h-5 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Tags do Catálogo (Separadas por vírgula)</label>
                <input
                  type="text"
                  placeholder="#Teclado, #Worship, #Acordes, #Harmonia, #Igreja"
                  value={tagsStr}
                  onChange={e => setTagsStr(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          )}

          {/* TAB 4: PRICING & ACCESS */}
          {activeTab === 'pricing' && (
            <div className="space-y-5 animate-in fade-in">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">Disponibilizar Curso Gratuitamente</h4>
                      <p className="text-xs text-slate-500">Todos os alunos cadastrados terão acesso liberado imediatamente.</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={isFree}
                    onChange={e => setIsFree(e.target.checked)}
                    className="w-5 h-5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </label>
              </div>

              {!isFree && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Preço de Venda / Adesão (R$)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={price}
                    onChange={e => setPrice(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <p className="text-[11px] text-slate-500">
                    Defina 0 se o acesso for exclusivo via autorização do pastor ou código de acesso da igreja.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Save className="w-4 h-4" />
              <span>{editingCourse ? 'Salvar Configurações do Curso' : 'Criar Curso'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
