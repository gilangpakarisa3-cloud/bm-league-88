"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Trophy, Swords, Users, Shield, Crown } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { useGlobalSeasonTheme } from '@/context/season-theme-context';
import { triggerHaptic } from '@/lib/haptics';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useTranslation();
  const { theme } = useGlobalSeasonTheme();

  const navItems = [
    {
      href: '/',
      label: t('nav_home'),
      icon: Home,
      exact: true,
    },
    {
      href: '/league',
      label: t('nav_league'),
      icon: Trophy,
    },
    {
      href: '/fixtures',
      label: t('nav_fixtures'),
      icon: Swords,
    },
    {
      href: '/players',
      label: t('nav_players'),
      icon: Users,
    },
    {
      href: '/teams',
      label: t('nav_teams'),
      icon: Shield,
    },
    {
      href: '/hall-of-fame',
      label: t('nav_hof'),
      icon: Crown,
    },
  ];

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-50 px-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-3 pointer-events-none">
      {/* Subtle Bottom Scrim for Seamless Glass Contrast Over Scrolling Content */}
      <div
        className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#04070e]/90 via-[#04070e]/35 to-transparent -z-10 pointer-events-none"
        aria-hidden="true"
      />

      {/* Apple iOS 18 Liquid Glass Floating Capsule Dock */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="pointer-events-auto max-w-[26.5rem] mx-auto relative rounded-[28px] liquid-glass p-1.5 flex items-center justify-between gap-0.5 overflow-hidden"
      >
        {/* Top Specular Refraction Rim Tinted by Active Season Theme */}
        <div
          className="absolute inset-x-6 top-0 h-[1px] pointer-events-none opacity-85"
          style={{
            background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.3) 25%, ${theme.primaryHex}99 50%, rgba(255,255,255,0.3) 75%, transparent 100%)`,
          }}
          aria-hidden="true"
        />

        {/* Ambient Inner Theme Aura */}
        <div
          className="absolute inset-x-12 -top-6 h-10 rounded-full blur-2xl opacity-15 pointer-events-none"
          style={{ backgroundColor: theme.primaryHex }}
          aria-hidden="true"
        />

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || Boolean(pathname?.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => triggerHaptic('selection')}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                "relative flex-1 min-h-[50px] flex flex-col items-center justify-center py-1.5 px-0.5 rounded-[22px] transition-all duration-250 ios-spring group min-w-0 active:scale-[0.92] touch-manipulation select-none",
                isActive
                  ? "text-white"
                  : "text-white/55 hover:text-white/85 active:bg-white/[0.05]"
              )}
            >
              {/* Active Luminous Liquid Glass Pill */}
              {isActive && (
                <div
                  style={{
                    backgroundColor: `${theme.primaryHex}22`,
                    borderColor: `${theme.primaryHex}59`,
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.26), 0 4px 14px rgba(0,0,0,0.4), 0 0 18px ${theme.primaryHex}26`,
                  }}
                  className="absolute inset-0 rounded-[21px] border z-0 animate-in fade-in zoom-in-95 duration-200 ios-spring"
                  aria-hidden="true"
                />
              )}

              {/* Icon & Crisp Label */}
              <div className="relative z-10 flex flex-col items-center justify-center gap-1 min-w-0 w-full px-0.5">
                <Icon
                  style={
                    isActive
                      ? {
                          color: theme.primaryHex,
                          filter: `drop-shadow(0 0 8px ${theme.primaryHex}80)`,
                        }
                      : undefined
                  }
                  className={cn(
                    "w-[19px] h-[19px] transition-transform duration-250 ios-spring shrink-0",
                    isActive
                      ? "scale-105 -translate-y-[0.5px]"
                      : "text-white/60 group-hover:text-white/85"
                  )}
                />
                <span
                  className={cn(
                    "text-[10px] tracking-tight leading-none truncate w-full text-center transition-colors duration-200",
                    isActive ? "font-bold text-white" : "font-semibold text-white/55"
                  )}
                >
                  {item.label}
                </span>
              </div>

              {/* Luminous Micro-Dot Indicator Under Active Tab */}
              {isActive && (
                <span
                  style={{
                    backgroundColor: theme.primaryHex,
                    boxShadow: `0 0 8px ${theme.primaryHex}`,
                  }}
                  className="absolute bottom-1 h-[2.5px] w-3.5 rounded-full z-10"
                  aria-hidden="true"
                />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
