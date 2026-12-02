"use client";

import { usePwa } from '@/context/pwa-context';
import { Download, X, Share } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';

export function PwaRegister() {
  const { canInstall, isStandalone, isIos, installApp, showIosInstruction, setShowIosInstruction, showInstallHelp, setShowInstallHelp } = usePwa();
  const [showAutoBanner, setShowAutoBanner] = useState(false);

  useEffect(() => {
    if (isStandalone) return;
    const hasSeenPrompt = sessionStorage.getItem('pwa_prompt_dismissed');
    if (!hasSeenPrompt && canInstall) {
      const timer = setTimeout(() => {
        setShowAutoBanner(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [canInstall, isStandalone]);

  const handleDismiss = () => {
    setShowAutoBanner(false);
    setShowIosInstruction(false);
    setShowInstallHelp(false);
    sessionStorage.setItem('pwa_prompt_dismissed', 'true');
  };

  const handleInstallClick = async () => {
    await installApp();
    setShowAutoBanner(false);
  };

  return (
    <>
      {/* Auto prompt Banner for Android / Chrome */}
      {showAutoBanner && !isIos && (
        <div className="fixed bottom-[calc(5.65rem+env(safe-area-inset-bottom))] md:bottom-6 left-3.5 right-3.5 sm:left-auto sm:right-6 sm:w-96 z-50 liquid-glass p-4 rounded-[24px] flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-5 duration-300 ios-spring">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary to-yellow-400 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(204,253,1,0.35)]">
              <Download className="w-5 h-5 text-black" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white leading-tight truncate">Install BM LEAGUE 88</p>
              <p className="text-xs text-white/65 leading-snug">Pasang di perangkat agar lebih cepat dibuka</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              onClick={handleInstallClick}
              className="bg-primary text-black font-bold hover:bg-primary/90 active:scale-95 transition-transform text-xs px-4 h-9 rounded-full shadow-sm"
            >
              Install
            </Button>
            <button
              onClick={handleDismiss}
              className="h-9 w-9 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 active:scale-90 transition-all"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* iOS Safari Instructions Modal / Banner */}
      {(showIosInstruction || (showAutoBanner && isIos)) && (
        <div className="fixed bottom-[calc(5.65rem+env(safe-area-inset-bottom))] md:bottom-6 left-3.5 right-3.5 sm:left-auto sm:right-6 sm:w-96 z-50 liquid-glass p-4 rounded-[24px] animate-in fade-in slide-in-from-bottom-5 duration-300 ios-spring">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-yellow-400 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(204,253,1,0.3)]">
                <Share className="w-4 h-4 text-black" />
              </div>
              <p className="text-sm font-bold text-white">Pasang di iPhone / iPad</p>
            </div>
            <button
              onClick={handleDismiss}
              className="h-9 w-9 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 active:scale-90 transition-all"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-white/80 leading-relaxed">
            Tekan tombol <span className="font-semibold text-primary underline">Share / Bagikan</span> (ikon kotak panah ke atas) di menu Safari, lalu pilih <span className="font-semibold text-white">&quot;Add to Home Screen&quot;</span> (Tambah ke Layar Utama).
          </p>
        </div>
      )}

      {/* Manual Browser Install Guide Sheet (Mobile Bottom Sheet / Desktop Modal) */}
      {showInstallHelp && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setShowInstallHelp(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-sheet sm:liquid-glass rounded-t-[28px] sm:rounded-[28px] border-x border-white/[0.14] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 max-w-md w-full relative animate-in slide-in-from-bottom sm:zoom-in-95 duration-300 ios-spring"
          >
            <div className="w-11 h-1.5 rounded-full bg-white/25 mx-auto mb-4 sm:hidden" />
            <button
              onClick={() => setShowInstallHelp(false)}
              className="absolute top-4 right-4 h-9 w-9 rounded-full bg-white/[0.08] border border-white/[0.14] flex items-center justify-center text-white/70 hover:text-white active:scale-90 transition-all"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3 mb-4 pr-10">
              <div className="w-11 h-11 rounded-2xl bg-primary flex items-center justify-center text-black font-black shrink-0 shadow-[0_0_18px_rgba(204,253,1,0.3)]">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white uppercase">Install BM LEAGUE 88</h3>
                <p className="text-xs text-white/55">Panduan Pemasangan Aplikasi Web (PWA)</p>
              </div>
            </div>
            <div className="space-y-3 text-xs text-white/80 leading-relaxed">
              <p>
                Aplikasi ini mendukung teknologi <strong>Progressive Web App (PWA)</strong>:
              </p>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
                <p className="font-semibold text-primary">Untuk HP Android (Chrome):</p>
                <p>Ketuk menu titik tiga (⋮) di pojok kanan atas browser, lalu pilih <strong>&quot;Tambahkan ke Layar Utama&quot;</strong> atau <strong>&quot;Install Aplikasi&quot;</strong>.</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
                <p className="font-semibold text-primary">Untuk Komputer / Laptop (Chrome, Edge, Brave):</p>
                <p>Klik ikon <strong>Install / Komputer dengan panah ke bawah</strong> di bagian paling kanan address bar browser Anda.</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <Button
                onClick={() => setShowInstallHelp(false)}
                className="w-full sm:w-auto bg-primary text-black font-bold text-xs px-5 h-11 sm:h-9 rounded-xl active:scale-[0.98] transition-transform"
              >
                Mengerti
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
