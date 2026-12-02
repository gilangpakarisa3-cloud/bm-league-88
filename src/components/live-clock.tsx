'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { Zap, Activity, Scan, Binary } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TISeasonTheme } from '@/lib/season-theme';

export function LiveClock({ className, theme }: { className?: string; theme?: TISeasonTheme }) {
  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentTime(new Date());

    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, []);

  if (!currentTime) {
    return (
      <div className={cn('flex justify-center w-full h-full', className)}>
        <div className="h-11 md:h-full md:min-h-[160px] bg-white/5 rounded-2xl w-full animate-pulse border border-white/5" />
      </div>
    );
  }

  const formattedDate = format(currentTime, 'eeee, d MMMM yyyy', { locale: id });
  const formattedShortDate = format(currentTime, 'EEE, d MMM yyyy', { locale: id });
  const formattedTime = format(currentTime, 'HH:mm:ss');
  const [hours, minutes, seconds] = formattedTime.split(':');
  const primaryColor = theme?.primaryHex || '#CCFD01';

  return (
    <div className={cn('flex flex-col items-center justify-center w-full h-full', className)}>
      {/* MOBILE COMPACT APPLE SPORTS LIVE STATUS PILL (< md) */}
      <div className="md:hidden w-full liquid-glass-pill rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5 relative overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 w-1 rounded-r-full"
          style={{
            backgroundColor: primaryColor,
            boxShadow: `0 0 10px ${primaryColor}`,
          }}
          aria-hidden="true"
        />

        <div className="flex items-center gap-2 pl-1.5 min-w-0">
          <span
            className="w-2 h-2 rounded-full animate-pulse shrink-0"
            style={{ backgroundColor: primaryColor, boxShadow: `0 0 8px ${primaryColor}` }}
          />
          <div className="flex items-baseline font-headline font-black tracking-tight tabular-nums leading-none">
            <span className="text-lg text-white" suppressHydrationWarning>
              {hours}
            </span>
            <span
              className="text-lg animate-pulse px-0.5 select-none"
              style={{ color: primaryColor }}
            >
              :
            </span>
            <span className="text-lg text-white" suppressHydrationWarning>
              {minutes}
            </span>
            <span
              className="text-xs font-bold ml-1 opacity-85"
              style={{ color: primaryColor }}
              suppressHydrationWarning
            >
              {seconds}
            </span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 hidden xs:inline">
            WIB
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/10 shrink-0 max-w-[56%]">
          <Activity className="w-3 h-3 shrink-0" style={{ color: primaryColor }} />
          <span
            className="text-[11px] font-bold tracking-tight text-white/85 truncate"
            suppressHydrationWarning
          >
            {formattedShortDate}
          </span>
        </div>
      </div>

      {/* DESKTOP AERODYNAMIC COCKPIT CLOCK CARD (md: and up — 100% Preserved) */}
      <div className="hidden md:flex relative group w-full h-full flex-col">
        <div className="relative flex flex-col justify-between flex-1 h-full bg-[#0a0d14]/90 border border-white/10 rounded-2xl sm:rounded-3xl shadow-[0_15px_45px_rgba(0,0,0,0.7)] backdrop-blur-3xl overflow-hidden hover:border-white/20 transition-all duration-500">
          {/* Aerodynamic Cockpit Header */}
          <div className="px-3.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between relative z-10 border-b border-white/10 bg-white/[0.02] shrink-0">
            <div className="flex items-center gap-1.5">
              <div
                className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ backgroundColor: primaryColor }}
              />
              <span
                className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-1.5"
                style={{ color: primaryColor }}
              >
                <Zap className="w-3 h-3" style={{ fill: primaryColor, color: primaryColor }} />
                Matchday Clock
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[8px] font-black uppercase tracking-wider text-white/40 bg-white/5 border border-white/10 rounded-full px-2 py-0.5 flex items-center gap-1 font-mono">
                <Scan className="w-2.5 h-2.5" style={{ color: primaryColor }} />
                STADIUM_CLOCK_88
              </span>
            </div>
          </div>

          <div className="p-3 sm:p-5 flex-1 flex flex-col items-center justify-center relative z-10">
            {/* Main Time Display - High Performance Clean Style */}
            <div className="flex flex-col items-center relative mb-1.5 sm:mb-2">
              <div className="flex items-baseline justify-center">
                <span
                  className="text-4xl sm:text-6xl font-black tracking-normal text-white uppercase font-headline tabular-nums leading-none transition-colors duration-500 pr-0.5"
                  suppressHydrationWarning
                >
                  {hours}
                </span>
                <span
                  className="text-4xl sm:text-6xl font-black font-headline leading-none animate-pulse px-0.5 select-none"
                  style={{ color: primaryColor }}
                >
                  :
                </span>
                <span
                  className="text-4xl sm:text-6xl font-black tracking-normal text-white uppercase font-headline tabular-nums leading-none transition-colors duration-500 pl-0.5"
                  suppressHydrationWarning
                >
                  {minutes}
                </span>
                <span
                  className="text-base sm:text-2xl font-black tabular-nums leading-none ml-1 opacity-80"
                  style={{ color: primaryColor }}
                  suppressHydrationWarning
                >
                  {seconds}
                </span>
              </div>
            </div>

            {/* HUD Tactical Separator */}
            <div className="flex items-center gap-2 w-full my-1 sm:my-1.5">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              <div
                className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border backdrop-blur-sm"
                style={{ borderColor: `${primaryColor}44`, backgroundColor: `${primaryColor}12` }}
              >
                <Binary className="w-2.5 h-2.5" style={{ color: primaryColor }} />
                <span
                  className="text-[8px] font-black uppercase tracking-[0.2em]"
                  style={{ color: primaryColor }}
                >
                  UPLINK_SECURE
                </span>
              </div>
              <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-white/20 to-transparent" />
            </div>

            {/* Date Display Section */}
            <div className="mt-1 sm:mt-1.5 flex flex-col items-center w-full">
              <div className="flex items-center justify-center gap-2 bg-white/[0.03] border border-white/10 hover:border-white/30 rounded-lg sm:rounded-xl px-2.5 sm:px-4 py-1 sm:py-1.5 w-full transition-all duration-300 group/date shadow-inner">
                <Activity className="w-3 h-3 shrink-0 animate-pulse" style={{ color: primaryColor }} />
                <span
                  className="text-xs font-black tracking-normal uppercase text-white/90 text-center truncate group-hover/date:text-white"
                  suppressHydrationWarning
                >
                  {formattedDate}
                </span>
              </div>

              {/* Dynamic Progress Bar Tracer */}
              <div className="h-0.5 w-full max-w-[160px] bg-white/5 rounded-full mt-2.5 overflow-hidden border border-white/5 relative">
                <div
                  className="absolute inset-y-0 left-0 rounded-full w-1/3 animate-[marquee_2.5s_linear_infinite]"
                  style={{ backgroundColor: primaryColor }}
                />
              </div>
            </div>
          </div>

          {/* HUD Footer Telemetry */}
          <div className="px-4 py-2 bg-black/40 border-t border-white/5 flex items-center justify-between text-[8px] font-black tracking-wider text-white/30 uppercase mt-auto shrink-0 font-mono">
            <span className="flex items-center gap-1">
              <span
                className="w-1.5 h-1.5 rounded-full inline-block animate-ping"
                style={{ backgroundColor: primaryColor }}
              />
              LIVE STATUS: OK
            </span>
            <span style={{ color: primaryColor }}>LATENCY: 0.0MS</span>
          </div>
        </div>
      </div>
    </div>
  );
}
