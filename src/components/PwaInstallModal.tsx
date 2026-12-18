import React, { useState, useEffect } from 'react';
import { Download, Smartphone, CheckCircle2, X, Globe, Share, PlusSquare, Monitor } from 'lucide-react';

interface PwaInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  deferredPrompt?: any;
  onClearPrompt?: () => void;
}

export function PwaInstallModal({ isOpen, onClose, deferredPrompt: propDeferredPrompt, onClearPrompt }: PwaInstallModalProps) {
  const [localDeferredPrompt, setLocalDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [iosTipVisible, setIosTipVisible] = useState(false);

  // Use either the prop from root or local captured prompt
  const activePrompt = propDeferredPrompt || localDeferredPrompt;

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setLocalDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (activePrompt) {
      try {
        activePrompt.prompt();
        const choiceResult = await activePrompt.userChoice;
        if (choiceResult.outcome === 'accepted') {
          setIsInstalled(true);
        }
        if (onClearPrompt) {
          onClearPrompt();
        }
        setLocalDeferredPrompt(null);
      } catch (err) {
        console.error(err);
      }
    } else {
      // Check if iOS
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
      if (isIOS) {
        setIosTipVisible(true);
      } else {
        // Download a desktop/browser shortcut file (.url) for instant access
        try {
          const shortcutContent = `[InternetShortcut]\nURL=${window.location.href}\nIDList=\nIconIndex=0`;
          const blob = new Blob([shortcutContent], { type: 'text/plain;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'Teclado_na_Igreja.url';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        } catch (e) {
          console.error(e);
        }
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-sky-100 max-h-[90vh] overflow-y-auto space-y-6">
        <div className="flex items-center justify-between border-b border-sky-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-sky-100 text-sky-700 rounded-2xl">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-lg sm:text-xl">Baixar App no Celular ou PC</h3>
              <p className="text-xs text-slate-500">Instale como aplicativo nativo (PWA) para acesso rápido</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isInstalled ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center space-y-2">
            <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="font-extrabold text-emerald-950 text-base">Aplicativo Instalado!</h4>
            <p className="text-xs text-emerald-800">
              O Teclado na Igreja já está configurado como aplicativo no seu dispositivo. Você pode abri-lo diretamente pela tela inicial.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Keyboard Illustration Banner */}
            <div className="bg-sky-50 rounded-2xl p-4 border border-sky-200 text-center space-y-2 overflow-hidden relative">
              <div className="flex items-center justify-center gap-1 py-2">
                {[...Array(14)].map((_, i) => {
                  const isBlack = [1, 3, 6, 8, 10, 13].includes(i % 14);
                  return (
                    <div
                      key={i}
                      className={`h-12 rounded-b-md transition-all ${
                        isBlack
                          ? 'w-3.5 bg-slate-900 -mx-1.5 z-10 h-7 border border-slate-700 shadow'
                          : 'w-6 bg-white border border-sky-200'
                      }`}
                    />
                  );
                })}
              </div>
              <p className="text-[11px] font-bold text-sky-700 tracking-wider uppercase">
                Teclado do Zero &bull; App Oficial no seu Dispositivo
              </p>
            </div>

            {iosTipVisible && (
              <div className="p-3.5 bg-sky-50 border border-sky-300 rounded-2xl text-xs text-sky-900 font-medium">
                No iPhone/iPad, toque no botão <strong>Compartilhar</strong> no Safari e escolha <strong>"Adicionar à Tela de Início"</strong>.
              </div>
            )}

            {/* Direct Download / Install Action Button */}
            <div className="p-5 bg-gradient-to-r from-sky-600 to-sky-500 text-white rounded-2xl shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <h4 className="font-black text-base flex items-center justify-center sm:justify-start gap-2">
                  <Download className="w-5 h-5 text-white animate-bounce" />
                  <span>{activePrompt ? 'Instalação Rápida Disponível' : 'Baixar / Instalar Agora'}</span>
                </h4>
                <p className="text-xs text-sky-100">
                  {activePrompt ? 'Seu navegador suporta instalação direta com 1 clique.' : 'Instale o aplicativo na sua tela inicial para acesso instantâneo e offline.'}
                </p>
              </div>
              <button
                onClick={handleInstallClick}
                className="w-full sm:w-auto px-6 py-3 bg-white hover:bg-sky-50 text-sky-700 font-black text-xs uppercase tracking-wider rounded-xl shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5 shrink-0 flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>{activePrompt ? 'Instalar Agora' : 'Iniciar Download'}</span>
              </button>
            </div>

            <div className="space-y-4">
              <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-sky-600" />
                <span>Instruções Manuais por Dispositivo:</span>
              </h4>

              {/* Android / Chrome */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-xs">
                  <Globe className="w-4 h-4 text-emerald-600" />
                  <span>Android (Google Chrome / Samsung Internet)</span>
                </div>
                <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1 pl-1">
                  <li>Toque no menu do navegador (três pontinhos no canto superior direito).</li>
                  <li>Selecione <strong>"Adicionar à tela inicial"</strong> ou <strong>"Instalar aplicativo"</strong>.</li>
                  <li>Confirme o nome e toque em <strong>Instalar</strong>. O ícone aparecerá no seu celular!</li>
                </ol>
              </div>

              {/* iPhone / Safari */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-xs">
                  <Share className="w-4 h-4 text-sky-600" />
                  <span>iPhone / iPad (Safari)</span>
                </div>
                <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1 pl-1">
                  <li>Abra este site no navegador <strong>Safari</strong>.</li>
                  <li>Toque no botão de <strong>Compartilhar</strong> na barra inferior.</li>
                  <li>Role para baixo e selecione <strong>"Adicionar à Tela de Início"</strong> <PlusSquare className="w-3.5 h-3.5 inline text-slate-700" />.</li>
                  <li>Toque em <strong>Adicionar</strong> no canto superior direito.</li>
                </ol>
              </div>

              {/* Computador */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-xs">
                  <Monitor className="w-4 h-4 text-sky-600" />
                  <span>Computador (Windows / Mac - Chrome / Edge)</span>
                </div>
                <p className="text-xs text-slate-600">
                  Clique no ícone de instalação <Download className="w-3.5 h-3.5 inline text-sky-600" /> na barra de endereços do navegador (à direita) ou acesse o menu de opções e clique em <strong>"Instalar Teclado na Igreja..."</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end pt-3 border-t border-slate-100">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
