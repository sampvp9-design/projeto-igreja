import React, { useState, useRef } from 'react';
import { 
  Camera, Upload, Image as ImageIcon, Link as LinkIcon, 
  Trash2, RefreshCw, CheckCircle2, Sparkles, AlertCircle, Smartphone, Eye
} from 'lucide-react';
import { processImageFile, formatFileSize } from '../utils/imageUpload';

export interface PhotoPreset {
  label?: string;
  url: string;
}

interface PhotoUploaderProps {
  value?: string;
  onChange: (value: string) => void;
  onRemove?: () => void;
  label?: string;
  description?: string;
  aspectRatio?: 'avatar' | '16:9' | '21:9' | 'banner' | 'auto';
  maxWidth?: number;
  maxHeight?: number;
  maxSizeKb?: number;
  presets?: PhotoPreset[];
  showPresets?: boolean;
  allowUrlFallback?: boolean;
  placeholderText?: string;
  className?: string;
  helperBadge?: string;
}

export const PhotoUploader: React.FC<PhotoUploaderProps> = ({
  value = '',
  onChange,
  onRemove,
  label = 'Foto / Imagem de Capa',
  description = 'Envie uma foto do seu celular ou computador',
  aspectRatio = '16:9',
  maxWidth,
  maxHeight,
  maxSizeKb,
  presets = [],
  showPresets = true,
  allowUrlFallback = false,
  placeholderText = 'Nenhuma foto selecionada',
  className = '',
  helperBadge
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ orig: number; comp: number } | null>(null);
  const [isUrlMode, setIsUrlMode] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const isAvatar = aspectRatio === 'avatar';

  const handleFileSelect = async (file: File | undefined) => {
    if (!file) return;

    setErrorMessage(null);
    setSuccessInfo(null);
    setIsProcessing(true);

    try {
      const targetW = maxWidth ?? (isAvatar ? 360 : aspectRatio === '21:9' || aspectRatio === 'banner' ? 960 : 800);
      const targetH = maxHeight ?? (isAvatar ? 360 : aspectRatio === '21:9' || aspectRatio === 'banner' ? 420 : 480);
      const targetKb = maxSizeKb ?? (isAvatar ? 55 : aspectRatio === '21:9' || aspectRatio === 'banner' ? 95 : 75);

      const result = await processImageFile(file, {
        maxWidth: targetW,
        maxHeight: targetH,
        quality: 0.82,
        maxSizeKb: targetKb,
        squareCrop: isAvatar,
        targetMime: 'image/jpeg'
      });

      onChange(result.dataUrl);
      setSuccessInfo({
        orig: result.originalSizeKb,
        comp: result.sizeKb
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro ao processar e comprimir a foto.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleApplyUrl = () => {
    if (!urlInput.trim()) return;
    onChange(urlInput.trim());
    setUrlInput('');
    setIsUrlMode(false);
  };

  const handleClear = () => {
    if (onRemove) {
      onRemove();
    } else {
      onChange('');
    }
    setSuccessInfo(null);
    setErrorMessage(null);
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Hidden file inputs for Mobile & Desktop */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelect(file);
          e.target.value = '';
        }}
      />
      
      {/* Camera Capture Input for Mobile Devices */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelect(file);
          e.target.value = '';
        }}
      />

      {/* Header with Label and Status */}
      <div className="flex items-center justify-between gap-2">
        <div>
          {label && (
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-sky-600" />
              <span>{label}</span>
              {helperBadge && (
                <span className="text-[10px] lowercase font-semibold px-2 py-0.2 bg-sky-100 text-sky-800 rounded-full border border-sky-200">
                  {helperBadge}
                </span>
              )}
            </label>
          )}
          {description && (
            <p className="text-[11px] text-slate-500 mt-0.5">{description}</p>
          )}
        </div>

        {/* Optional URL Fallback Toggle (hidden by default so upload is the primary flow) */}
        {allowUrlFallback && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsUrlMode(!isUrlMode)}
              className={`px-2 py-1 text-[10px] font-bold rounded-lg border transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                isUrlMode 
                  ? 'bg-sky-600 text-white border-sky-600 shadow-xs' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <LinkIcon className="w-3 h-3" />
              <span className="hidden sm:inline">Colar Link</span>
            </button>
          </div>
        )}
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div className="p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* URL Input Box (only when explicitly enabled and toggled) */}
      {allowUrlFallback && isUrlMode && (
        <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-2xl space-y-2 animate-in fade-in">
          <label className="text-xs font-bold text-sky-950 flex items-center gap-1">
            <LinkIcon className="w-3 h-3 text-sky-600" /> Insira o link direto da imagem (URL):
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://exemplo.com/foto.jpg"
              className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="button"
              onClick={handleApplyUrl}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs shrink-0"
            >
              Aplicar
            </button>
          </div>
        </div>
      )}

      {/* Main Upload / Preview Area */}
      {value ? (
        /* Preview Card */
        <div className="relative group bg-sky-50 rounded-2xl overflow-hidden border border-sky-200 shadow-sm">
          {/* Image Container with Dynamic Aspect Ratio */}
          <div 
            className={`relative w-full flex items-center justify-center bg-sky-50 overflow-hidden ${
              isAvatar ? 'h-36 sm:h-44' : aspectRatio === '21:9' ? 'aspect-[21/9]' : 'aspect-video'
            }`}
          >
            <img
              src={value}
              alt="Prévia da foto"
              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                isAvatar ? 'w-32 h-32 rounded-full border-4 border-white shadow-xl mx-auto' : ''
              }`}
            />
            
            {/* Dark Overlay with Quick Actions */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="px-3 py-1.5 bg-white/95 hover:bg-white text-slate-900 text-xs font-black rounded-xl shadow-lg flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer backdrop-blur-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-sky-600" />
                  <span>Trocar Foto</span>
                </button>

                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-black rounded-xl shadow-lg flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
                  title="Tirar nova foto com a câmera"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Câmera</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleClear}
                className="p-2 bg-rose-600/90 hover:bg-rose-600 text-white rounded-xl shadow-lg transition-transform active:scale-95 cursor-pointer"
                title="Remover Foto"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bottom stats banner if optimized */}
          {successInfo && (
            <div className="px-3 py-1.5 bg-emerald-950 text-emerald-300 text-[10px] font-bold flex items-center justify-between border-t border-emerald-900/50">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Foto otimizada para celular: <strong>{formatFileSize(successInfo.comp)}</strong></span>
              </span>
              <span className="text-emerald-400 font-extrabold">
                {Math.round((1 - successInfo.comp / (successInfo.orig || 1)) * 100)}% mais leve
              </span>
            </div>
          )}
        </div>
      ) : (
        /* Empty Upload Dropzone */
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={`relative border-2 border-dashed rounded-2xl p-5 sm:p-6 text-center transition-all ${
            isDragOver 
              ? 'border-sky-500 bg-sky-50/60 scale-[1.01]' 
              : 'border-slate-300 bg-slate-50/50 hover:bg-slate-100/60'
          }`}
        >
          {isProcessing ? (
            <div className="py-6 flex flex-col items-center justify-center space-y-2">
              <RefreshCw className="w-8 h-8 text-sky-600 animate-spin" />
              <p className="text-xs font-black text-slate-800">Otimizando e comprimindo sua foto...</p>
              <p className="text-[10px] text-slate-500">Pronta para carregar rápido em qualquer celular.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-600 mx-auto flex items-center justify-center border border-sky-200 shadow-2xs">
                <ImageIcon className="w-6 h-6" />
              </div>

              <div>
                <h4 className="text-xs sm:text-sm font-black text-slate-800">
                  Faça o upload da sua foto
                </h4>
                <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                  Selecione da galeria do seu celular/PC ou tire uma foto na hora com a câmera.
                </p>
              </div>

              {/* Action Buttons: Gallery & Camera */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  id="btn-upload-gallery"
                  onClick={() => galleryInputRef.current?.click()}
                  className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-black rounded-xl shadow-md transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Escolher Foto do Celular / PC</span>
                </button>

                <button
                  type="button"
                  id="btn-upload-camera"
                  onClick={() => cameraInputRef.current?.click()}
                  className="px-4 py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-black rounded-xl shadow-xs transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-sky-600" />
                  <span>Tirar com a Câmera</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Preset Suggestions (if available and enabled) */}
      {showPresets && presets.length > 0 && (
        <div className="pt-1">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-sky-600" />
            <span>Ou escolha uma sugestão temática de capa:</span>
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {presets.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onChange(preset.url)}
                className={`group relative rounded-xl overflow-hidden border-2 text-left transition-all aspect-video ${
                  value === preset.url 
                    ? 'border-sky-600 ring-2 ring-sky-500/30' 
                    : 'border-slate-200 hover:border-sky-300 opacity-80 hover:opacity-100'
                }`}
              >
                <img
                  src={preset.url}
                  alt={preset.label || `Sugestão ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                {preset.label && (
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-1.5">
                    <span className="text-[9px] font-bold text-white leading-tight line-clamp-1">
                      {preset.label}
                    </span>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
