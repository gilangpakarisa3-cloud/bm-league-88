"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Languages, Settings, Activity, Download, Check } from 'lucide-react';
import { UclStarballIcon } from '@/components/icons/ucl-crest';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLanguage } from '@/context/language-context';
import { useTranslation } from '@/hooks/use-translation';
import { usePwa } from '@/context/pwa-context';
import { useGlobalSeasonTheme } from '@/context/season-theme-context';
import { BackgroundMusic } from '@/components/layout/background-music';
import { triggerHaptic } from '@/lib/haptics';

export function Header() {
  const pathname = usePathname();
  const { language, setLanguage } = useLanguage();
  const { t } = useTranslation();
  const { isStandalone, installApp } = usePwa();
  const { theme } = useGlobalSeasonTheme();

  const navLinks = [
    { href: '/league', label: t('header_league') },
    { href: '/fixtures', label: t('header_fixtures') },
    { href: '/players', label: t('header_players') },
    { href: '/teams', label: t('header_teams') },
    { href: '/hall-of-fame', label: t('header_hall_of_fame') },
  ];

  const isSettingsActive = pathname === '/settings';

  return (
    <header className="sticky top-0 z-50 w-full pt-[env(safe-area-inset-top)] liquid-glass-bar md:bg-black/80 md:backdrop-blur-3xl md:shadow-[0_15px_50px_rgba(0,0,0,0.9)]">
      {/* Top Specular Aero Signal Bar (Razor-thin 2px on mobile, 6px on desktop) */}
      <div className="h-[2px] md:h-1.5 w-full bg-black/90 relative overflow-hidden">
        <div
          className="absolute inset-0 animate-pulse opacity-85"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${theme.primaryHex} 50%, transparent 100%)`,
          }}
        />
        <div
          className="absolute inset-0 bg-[length:200%_100%] animate-marquee opacity-40"
          style={{
            backgroundImage: `linear-gradient(90deg, transparent 0%, ${theme.secondaryHex || theme.primaryHex} 50%, transparent 100%)`,
          }}
        />
      </div>

      <div className="max-w-[94rem] mx-auto flex h-[54px] sm:h-16 md:h-20 items-center justify-between px-3.5 sm:px-8 gap-2 sm:gap-6">
        {/* Brand / Logo Section */}
        <Link
          href="/"
          onClick={() => triggerHaptic('light')}
          className="flex items-center gap-2.5 sm:gap-3 group relative shrink-0 min-w-0 active:scale-[0.98] transition-transform ios-spring"
        >
          <div className="relative shrink-0">
            <div
              className="absolute -inset-2 sm:-inset-3 rounded-xl sm:rounded-2xl blur-lg sm:blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
              style={{ backgroundColor: `${theme.primaryHex}33` }}
            />
            <div
              className="h-8 w-8 sm:h-10 sm:w-10 rounded-[11px] sm:rounded-2xl transition-all duration-500 border border-white/20 relative z-10 group-hover:scale-105 flex items-center justify-center shadow-md"
              style={{
                background: `linear-gradient(135deg, ${theme.secondaryHex || theme.primaryHex}, ${theme.primaryHex})`,
                boxShadow: `0 0 18px ${theme.glowRgba || `${theme.primaryHex}66`}, inset 0 1px 0 rgba(255,255,255,0.45)`,
              }}
            >
              <UclStarballIcon
                size={24}
                starFill="#000000"
                className="h-4 w-4 sm:h-6 sm:w-6 transition-transform duration-700 group-hover:rotate-45"
              />
            </div>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-black text-[15px] sm:text-2xl tracking-tight sm:tracking-tighter uppercase text-white leading-none truncate">
              BM{' '}
              <span
                style={{
                  color: theme.primaryHex,
                  textShadow: `0 0 12px ${theme.glowRgba || theme.primaryHex}`,
                }}
              >
                LEAGUE 88
              </span>
            </span>
            <span className="text-[9px] md:text-[8px] font-bold md:font-black uppercase tracking-[0.14em] md:tracking-[0.25em] text-white/45 md:text-white/30 mt-0.5 leading-none truncate">
              ENGINEERING HUD
            </span>
          </div>
        </Link>

        {/* AERODYNAMIC COCKPIT NAVIGATION DOCK (VISIBLE ON TABLET & DESKTOP) */}
        <div className="hidden md:flex flex-1 justify-center items-center h-full min-w-0 px-2 max-w-3xl">
          <div className="relative bg-black/60 border border-white/10 w-full h-11 sm:h-12 flex items-center p-1 shadow-[inset_0_2px_15px_rgba(0,0,0,0.8)] rounded-full backdrop-blur-xl">
            {/* HUD Scanning Layer */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none opacity-30 rounded-full overflow-hidden" />

            <nav className="flex items-center justify-between w-full h-full relative z-10 gap-0.5 sm:gap-1">
              {navLinks.map((link) => {
                const isActive = pathname ? pathname.startsWith(link.href) : false;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    style={
                      isActive
                        ? {
                            backgroundColor: theme.primaryHex,
                            color: '#000000',
                            boxShadow: `0 0 25px ${theme.glowRgba || theme.primaryHex}`,
                          }
                        : undefined
                    }
                    className={cn(
                      "relative flex-1 flex items-center justify-center text-[10px] lg:text-[11px] xl:text-xs font-black uppercase tracking-tight sm:tracking-normal transition-all duration-300 rounded-full h-full px-2 lg:px-3 whitespace-nowrap min-w-max",
                      isActive
                        ? "font-black"
                        : "text-white/50 hover:text-white hover:bg-white/[0.05]"
                    )}
                  >
                    <span className="relative z-10 flex items-center gap-1 min-w-0 pr-0.5">
                      {isActive && <Activity className="w-3 h-3 animate-pulse shrink-0 hidden xl:block" />}
                      <span className="inline-block">{link.label}</span>
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Action Tools Section — Unified iOS 18 Control Center Pill on Mobile, Classic Buttons on Desktop */}
        <div className="flex items-center gap-0.5 md:gap-3 p-1 md:p-0 rounded-full md:rounded-none liquid-glass-pill md:bg-transparent md:border-0 md:shadow-none md:backdrop-blur-none shrink-0">
          {/* Background Music Toggle (Single Mounted Instance) */}
          <BackgroundMusic />

          {/* Install / Download App PWA Button — Automatically hidden when running as installed standalone PWA */}
          {!isStandalone && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                triggerHaptic('light');
                installApp();
              }}
              title="Install / Download BM LEAGUE 88 App"
              aria-label="Install BM LEAGUE 88 App"
              style={{
                backgroundColor: `${theme.primaryHex}1c`,
                borderColor: `${theme.primaryHex}66`,
                color: theme.primaryHex,
                boxShadow: `0 0 12px ${theme.primaryHex}26`,
              }}
              className="h-9 w-9 md:h-11 md:w-11 rounded-full md:rounded-2xl border transition-all duration-200 ios-spring active:scale-90 hover:brightness-125 group/install relative overflow-hidden shrink-0"
            >
              <div className="flex flex-col items-center justify-center">
                <Download className="h-[16px] w-[16px] md:h-5 md:w-5 transition-transform duration-300 group-hover/install:scale-110" />
                <span className="hidden md:block text-[6px] font-black uppercase tracking-widest leading-none mt-0.5">
                  APP
                </span>
              </div>
            </Button>
          )}

          {/* Language Switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => triggerHaptic('light')}
                aria-label="Switch Language"
                className="h-9 w-9 md:h-11 md:w-11 rounded-full md:rounded-2xl border border-transparent md:border-white/10 bg-transparent md:bg-white/[0.03] hover:bg-white/[0.08] md:hover:border-white/30 transition-all duration-200 ios-spring active:scale-90 md:shadow-lg group/lang relative overflow-hidden"
              >
                <div className="flex flex-col items-center justify-center">
                  <span className="md:hidden text-[10px] font-extrabold uppercase tracking-wider text-white/85">
                    {language.toUpperCase()}
                  </span>
                  <Languages className="hidden md:block h-5 w-5" />
                  <span className="hidden md:block text-[6px] font-black opacity-30 group-hover/lang:opacity-100 uppercase tracking-widest">
                    LNG
                  </span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              style={{ borderColor: `${theme.primaryHex}4d` }}
              className="liquid-glass rounded-2xl p-1.5 min-w-[168px] text-white"
            >
              <DropdownMenuItem
                onClick={() => {
                  triggerHaptic('selection');
                  setLanguage('id');
                }}
                className="font-bold text-xs uppercase tracking-wider py-2.5 px-3.5 cursor-pointer rounded-xl transition-colors focus:bg-white/10 focus:text-white flex items-center justify-between"
              >
                <span>Indonesia (ID)</span>
                {language === 'id' && (
                  <Check className="h-3.5 w-3.5" style={{ color: theme.primaryHex }} />
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  triggerHaptic('selection');
                  setLanguage('en');
                }}
                className="font-bold text-xs uppercase tracking-wider py-2.5 px-3.5 cursor-pointer rounded-xl transition-colors focus:bg-white/10 focus:text-white flex items-center justify-between"
              >
                <span>English (EN)</span>
                {language === 'en' && (
                  <Check className="h-3.5 w-3.5" style={{ color: theme.primaryHex }} />
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Settings Link */}
          <Button
            asChild
            variant="ghost"
            size="icon"
            style={
              isSettingsActive
                ? {
                    backgroundColor: `${theme.primaryHex}26`,
                    color: theme.primaryHex,
                    borderColor: `${theme.primaryHex}70`,
                    boxShadow: `0 0 16px ${theme.primaryHex}33, inset 0 1px 0 rgba(255,255,255,0.22)`,
                  }
                : undefined
            }
            className={cn(
              "h-9 w-9 md:h-11 md:w-11 rounded-full md:rounded-2xl transition-all duration-200 ios-spring active:scale-90 border md:shadow-lg group/settings relative overflow-hidden",
              isSettingsActive
                ? ""
                : "border-transparent bg-transparent text-white/75 hover:text-white hover:bg-white/[0.08] md:bg-white/[0.03] md:border-white/10 md:hover:border-white/30"
            )}
          >
            <Link
              href="/settings"
              onClick={() => triggerHaptic('selection')}
              aria-label={t('header_settings')}
            >
              <div className="flex flex-col items-center justify-center">
                <Settings
                  className={cn(
                    "h-[17px] w-[17px] md:h-5 md:w-5",
                    isSettingsActive
                      ? "animate-spin-slow"
                      : "group-hover/settings:rotate-90 transition-transform duration-500"
                  )}
                />
                <span
                  className={cn(
                    "hidden md:block text-[6px] font-black uppercase tracking-widest",
                    isSettingsActive ? "opacity-80" : "opacity-30"
                  )}
                >
                  CFG
                </span>
              </div>
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
