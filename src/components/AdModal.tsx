import React, { useState, useEffect } from 'react';
import { AdVideoItem } from '../types';
import { Play, SkipForward, Sparkles, HeartHandshake, KeyRound, X, Volume2 } from 'lucide-react';
import { getYouTubeEmbedUrl } from '../utils/youtube';

interface AdModalProps {
  isOpen: boolean;
  adVideo: AdVideoItem;
  onSkipAd: () => void;
  onOpenOfferingModal: () => void;
  onOpenCodeModal: () => void;
  onAdClick?: () => void;
  disableContributionMessages?: boolean;
}

export const AdModal: React.FC<AdModalProps> = ({
  isOpen,
  adVideo,
  onSkipAd,
  onOpenOfferingModal,
  onOpenCodeModal,
  onAdClick,
  disableContributionMessages = false
}) => {
  const [countdown, setCountdown] = useState<number>(adVideo.skipAfterSeconds || 5);
  const [canSkip, setCanSkip] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setCountdown(adVideo.skipAfterSeconds || 5);
      setCanSkip(false);
      return;
    }

    setCountdown(adVideo.skipAfterSeconds || 5);
    setCanSkip(false);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanSkip(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, adVideo]);

  if (!isOpen) return null;

  const embedUrl = getYouTubeEmbedUrl(adVideo.youtubeVideoId || adVideo.youtubeUrl, true);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl border border-sky-200 shadow-2xl overflow-y-auto max-h-[96vh] flex flex-col">
        
        {/* Header Bar - Highly Compact and Responsive */}
        <div className="px-3 py-2.5 sm:px-4 sm:py-3 bg-sky-50 border-b border-sky-200 flex flex-col xs:flex-row xs:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase bg-sky-600 text-white shrink-0">
              Apoio à Obra
            </span>
            <span className="text-[11px] sm:text-xs font-bold text-slate-900 truncate">
              {adVideo.title || 'Manter o Canal de Pé'}
            </span>
          </div>
 
          <div className="flex items-center justify-between xs:justify-end gap-2 shrink-0">
            {/* Voluntary Donation Button */}
            {!disableContributionMessages && (
              <button
                onClick={() => {
                  if (onAdClick) onAdClick();
                  onSkipAd();
                  onOpenOfferingModal();
                }}
                className="px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] sm:text-xs rounded-lg shadow-xs transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>Ajuda Voluntária</span>
              </button>
            )}
 
            {canSkip ? (
              <button
                onClick={onSkipAd}
                className="px-2.5 py-1 bg-white hover:bg-sky-100 text-slate-800 border border-sky-200 font-bold text-[10px] sm:text-xs rounded-lg shadow-xs transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>Avançar Aula</span>
                <SkipForward className="w-3 h-3 sm:w-4 sm:h-4" />
              </button>
            ) : (
              <div className="px-2.5 py-1 bg-white text-slate-700 font-bold text-[10px] sm:text-xs rounded-lg border border-sky-200 flex items-center gap-1 shrink-0">
                <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-600 animate-bounce" />
                <span>Pular em {countdown}s</span>
              </div>
            )}
          </div>
        </div>
 
        {/* Video Player Box */}
        <div className="relative aspect-video w-full bg-slate-900">
          {embedUrl ? (
            <iframe
              src={`${embedUrl}?autoplay=1&mute=0`}
              title={adVideo.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300 text-xs sm:text-sm">
              Carregando mensagem de apoio...
            </div>
          )}
        </div>
 
        {/* Bottom Banner: How to support */}
        {!disableContributionMessages && (
          <div className="p-3.5 sm:p-4 bg-sky-50 border-t border-sky-200 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 text-center md:text-left">
              <p className="font-extrabold text-sky-900 text-[11px] sm:text-xs flex items-center justify-center md:justify-start gap-1.5">
                <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Deseja apoiar nosso ministério e remover as mensagens?</span>
              </p>
              <p className="text-slate-600 text-[10px] sm:text-[11px] font-medium leading-relaxed">
                Sua ajuda voluntária mantém este projeto de pé! Insira o código do seu pastor ou faça uma pequena oferta solidária a partir de <strong>R$ 0,10</strong> para isenção.
              </p>
            </div>
 
            <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-center md:justify-end">
              <button
                onClick={() => {
                  if (onAdClick) onAdClick();
                  onSkipAd();
                  onOpenCodeModal();
                }}
                className="px-3 py-1.5 bg-white hover:bg-sky-100 text-slate-800 font-bold text-[10px] sm:text-[11px] rounded-lg border border-sky-200 transition-colors flex items-center gap-1 cursor-pointer w-1/2 md:w-auto justify-center whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                <span>Código Pastor</span>
              </button>
 
              <button
                onClick={() => {
                  if (onAdClick) onAdClick();
                  onSkipAd();
                  onOpenOfferingModal();
                }}
                className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] sm:text-[11px] rounded-lg shadow-xs transition-colors flex items-center gap-1 cursor-pointer w-1/2 md:w-auto justify-center whitespace-nowrap"
              >
                <HeartHandshake className="w-3.5 h-3.5" />
                <span>Ofertar p/ Isentar</span>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
