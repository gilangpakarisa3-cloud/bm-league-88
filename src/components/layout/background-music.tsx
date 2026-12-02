"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { useGlobalSeasonTheme } from '@/context/season-theme-context';
import { useFirestore } from '@/firebase';
import { triggerHaptic } from '@/lib/haptics';
import { cn } from '@/lib/utils';
import {
  BGM_SETTINGS_COLLECTION,
  BGM_SETTINGS_DOC_ID,
  DEFAULT_BGM_URL,
  type BgmSettings,
} from '@/lib/bgm';

export function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentSrcRef = useRef<string>(DEFAULT_BGM_URL);
  const isManuallyPausedRef = useRef<boolean>(false);

  const [activeUrl, setActiveUrl] = useState<string>(DEFAULT_BGM_URL);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const { theme } = useGlobalSeasonTheme();
  const firestore = useFirestore();

  // Listen to active BGM selection in Firestore
  useEffect(() => {
    if (!firestore) return;

    const settingsRef = doc(firestore, BGM_SETTINGS_COLLECTION, BGM_SETTINGS_DOC_ID);
    const unsubscribe = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as BgmSettings;
          setActiveUrl(data.activeUrl || DEFAULT_BGM_URL);
        } else {
          setActiveUrl(DEFAULT_BGM_URL);
        }
      },
      (err) => {
        console.error('BGM settings listener error:', err);
      }
    );

    return () => unsubscribe();
  }, [firestore]);

  // Initialize audio element once and handle autoplay fallback
  useEffect(() => {
    const audio = new Audio(currentSrcRef.current);
    audio.loop = true;
    audio.volume = 0.35; // Default comfortable volume
    audioRef.current = audio;

    let interactionListenersAttached = false;

    const enableAudioOnInteraction = () => {
      if (audioRef.current && audioRef.current.paused && !isManuallyPausedRef.current) {
        audioRef.current
          .play()
          .then(() => {
            setIsPlaying(true);
          })
          .catch(() => {});
      }
      removeInteractionListeners();
    };

    const removeInteractionListeners = () => {
      if (!interactionListenersAttached) return;
      window.removeEventListener('click', enableAudioOnInteraction);
      window.removeEventListener('keydown', enableAudioOnInteraction);
      window.removeEventListener('touchstart', enableAudioOnInteraction);
      interactionListenersAttached = false;
    };

    const promise = audio.play();
    if (promise !== undefined) {
      promise
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
          interactionListenersAttached = true;
          window.addEventListener('click', enableAudioOnInteraction, { once: true });
          window.addEventListener('keydown', enableAudioOnInteraction, { once: true });
          window.addEventListener('touchstart', enableAudioOnInteraction, { once: true });
        });
    }

    return () => {
      removeInteractionListeners();
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, []);

  // Dynamically switch audio source when activeUrl changes in Firestore
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || currentSrcRef.current === activeUrl) return;

    const wasPlaying = !audio.paused;
    currentSrcRef.current = activeUrl;

    audio.pause();
    audio.src = activeUrl;
    audio.load();

    if (wasPlaying && !isManuallyPausedRef.current) {
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    }
  }, [activeUrl]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHaptic('light');
    if (!audioRef.current) return;

    if (isPlaying) {
      isManuallyPausedRef.current = true;
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      isManuallyPausedRef.current = false;
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.error('Playback error:', err);
        });
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={togglePlay}
      title={isPlaying ? 'Mute Background Music' : 'Play Background Music'}
      aria-label={isPlaying ? 'Mute Background Music' : 'Play Background Music'}
      style={
        isPlaying
          ? {
              backgroundColor: `${theme.primaryHex}22`,
              borderColor: `${theme.primaryHex}66`,
              color: theme.primaryHex,
              boxShadow: `0 0 14px ${theme.primaryHex}2e, inset 0 1px 0 rgba(255,255,255,0.2)`,
            }
          : undefined
      }
      className={cn(
        'h-9 w-9 md:h-11 md:w-11 rounded-full md:rounded-2xl border transition-all duration-200 ios-spring active:scale-90 hover:brightness-125 group/music relative overflow-hidden shrink-0',
        isPlaying
          ? ''
          : 'border-transparent bg-transparent text-white/70 hover:text-white hover:bg-white/[0.08] md:bg-white/[0.03] md:border-white/10 md:hover:border-white/30'
      )}
    >
      <div className="flex flex-col items-center justify-center">
        {isPlaying ? (
          <Volume2 className="h-[17px] w-[17px] md:h-5 md:w-5 transition-transform duration-300 group-hover/music:scale-110" />
        ) : (
          <VolumeX className="h-[17px] w-[17px] md:h-5 md:w-5 opacity-65 transition-transform duration-300 group-hover/music:scale-110" />
        )}
        <span className="hidden md:block text-[6px] font-black uppercase tracking-widest leading-none mt-0.5">
          {isPlaying ? 'BGM' : 'OFF'}
        </span>
      </div>
    </Button>
  );
}
