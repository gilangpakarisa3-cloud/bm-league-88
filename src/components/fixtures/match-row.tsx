'use client';

import { useMemo, memo } from 'react';
import { Button } from '@/components/ui/button';
import {
  Undo2,
  Zap,
  Shield,
  CheckCircle2,
  Radio,
  Plus,
  Minus,
  Crown,
  Share2,
  Calendar,
  Binary,
  Pencil,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { resolveLogo } from '@/lib/logo-utils';
import { getSeasonTheme } from '@/lib/season-theme';
import { triggerHaptic } from '@/lib/haptics';
import type { WithId, Match, Season, Team } from '@/lib/types';

export const MatchRow = memo(function MatchRow({
  match,
  onEditMatch,
  onRevertMatch,
  onQuickUpdate,
  onShareMatch,
  isAdmin,
  activeSeason,
  hasPlayoffs,
}: {
  match: any;
  onEditMatch: (match: any) => void;
  onRevertMatch: (match: WithId<Match>) => void;
  onQuickUpdate: (matchId: string, field: string, delta: number) => void;
  onShareMatch: (match: any) => void;
  isAdmin: boolean;
  activeSeason: WithId<Season> | null;
  hasPlayoffs: boolean;
}) {
  const displayDate = format(match.matchDate.toDate(), 'd MMM, HH:mm', { locale: localeId });
  const isSeasonCoop = activeSeason?.type === 'Co-Op' || activeSeason?.type === 'Co-Op Hybrid';
  const isMatchBo3 = isSeasonCoop
    ? Boolean(match.round && match.round !== 'Group')
    : Boolean(match.round && match.round !== 'Group');

  const isEditDisabled =
    activeSeason?.status !== 'In Progress' ||
    (match.isCompleted && !isAdmin) ||
    match.player1Id === 'TBD' ||
    match.player2Id === 'TBD' ||
    (hasPlayoffs && (match.round === 'Group' || !match.round) && !isAdmin);

  const score1 = match.player1Score ?? 0;
  const score2 = match.player2Score ?? 0;
  const wins1 = match.player1Wins ?? 0;
  const wins2 = match.player2Wins ?? 0;

  const hasValidScore =
    (match.isCompleted || match.status === 'Live') &&
    (score1 !== null || match.player1Score !== null);
  const isW1 = match.isCompleted && (isMatchBo3 ? wins1 > wins2 : score1 > score2);
  const isW2 = match.isCompleted && (isMatchBo3 ? wins2 > wins1 : score2 > score1);
  const isL1 = match.isCompleted && (isMatchBo3 ? wins1 < wins2 : score1 < score2);
  const isL2 = match.isCompleted && (isMatchBo3 ? wins2 < wins1 : score2 < score1);

  const gameIdx = isMatchBo3 ? wins1 + wins2 + 1 : 1;
  const theme = useMemo(() => getSeasonTheme(activeSeason), [activeSeason]);
  const primaryHex = theme.primaryHex;
  const secondaryHex = theme.secondaryHex;
  const glowRgba = theme.glowRgba;

  const logo1 = resolveLogo(
    match.team1?.logoUrl,
    match.teamId1 || match.player1Id,
    match.player1?.name || 'TBD'
  );
  const logo2 = resolveLogo(
    match.team2?.logoUrl,
    match.teamId2 || match.player2Id,
    match.player2?.name || 'TBD'
  );

  // Desktop Combatant Pod (md: and up — 100% Preserved)
  const PlayerCombatantPod = ({
    name,
    team,
    teamId,
    alignment = 'left',
    isWinner,
    isLoser,
    wins,
    subPlayer1,
    subPlayer2,
  }: {
    name: string;
    team: WithId<Team> | null;
    teamId: string;
    alignment?: 'left' | 'right';
    isWinner: boolean;
    isLoser: boolean;
    wins?: number | null;
    subPlayer1?: string;
    subPlayer2?: string;
  }) => {
    const logoUrl = resolveLogo(team?.logoUrl, teamId, name);
    const isRight = alignment === 'right';

    return (
      <div
        className={cn(
          'flex items-center gap-5 w-full min-w-0 transition-all duration-500',
          isRight ? 'flex-row-reverse text-right' : 'flex-row text-left'
        )}
      >
        <div className="relative shrink-0 group/crest">
          <div
            className={cn(
              'absolute -inset-1.5 rounded-3xl blur-md transition-all duration-700 pointer-events-none',
              isWinner
                ? 'opacity-100 animate-pulse'
                : isLoser
                ? 'opacity-0'
                : 'opacity-40 group-hover/crest:opacity-80'
            )}
            style={
              isWinner
                ? {
                    backgroundColor: `${primaryHex}60`,
                    boxShadow: `0 0 25px ${glowRgba}`,
                  }
                : isLoser
                ? undefined
                : {
                    backgroundColor: `${primaryHex}20`,
                  }
            }
          />

          <div
            className={cn(
              'relative z-10 h-20 w-20 rounded-3xl p-1 transition-all duration-500 flex items-center justify-center overflow-hidden border',
              isWinner
                ? 'scale-105'
                : isLoser
                ? 'border-white/5 bg-black/60 opacity-60 grayscale'
                : 'border-white/15 bg-gradient-to-b from-white/10 via-black/80 to-black/90 shadow-xl'
            )}
            style={
              isWinner
                ? {
                    borderColor: primaryHex,
                    background: `linear-gradient(to bottom, ${primaryHex}35, #000000 80%)`,
                    boxShadow: `0 0 30px ${glowRgba}`,
                  }
                : undefined
            }
          >
            <Avatar className="h-full w-full rounded-2xl bg-black/60 overflow-hidden">
              <AvatarImage
                key={logoUrl}
                src={logoUrl}
                alt={team?.name || name}
                className="object-contain w-full h-full p-1"
                referrerPolicy="no-referrer"
              />
              <AvatarFallback className="bg-black/60 font-black text-xs text-white/50 flex items-center justify-center">
                {name.substring(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            {isWinner && (
              <div
                className="absolute top-1 right-1 p-0.5 rounded-full shadow-md animate-bounce"
                style={{
                  backgroundColor: primaryHex,
                  color: theme.themeKey === 'crimson' ? '#ffffff' : '#000000',
                  boxShadow: `0 0 10px ${glowRgba}`,
                }}
              >
                <Crown className="w-3 h-3 fill-current text-current" />
              </div>
            )}
          </div>

          {isMatchBo3 && wins !== undefined && wins !== null && (
            <div
              className={cn(
                'absolute -bottom-1 z-20 flex items-center justify-center h-6 px-2 rounded-full border border-black font-black text-[10px] tracking-wider shadow-lg',
                isRight ? '-right-1' : '-left-1',
                wins > 0 ? '' : 'bg-white/10 text-white/40 border-white/20'
              )}
              style={
                wins > 0
                  ? {
                      backgroundColor: primaryHex,
                      color: theme.themeKey === 'crimson' ? '#ffffff' : '#000000',
                      boxShadow: `0 0 15px ${glowRgba}`,
                    }
                  : undefined
              }
            >
              {wins} W
            </div>
          )}
        </div>

        <div className={cn('flex flex-col min-w-0 flex-1', isRight ? 'items-end' : 'items-start')}>
          <div
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border mb-1 max-w-full transition-all duration-300',
              isWinner ? '' : 'bg-white/[0.04] border-white/10 text-white/50'
            )}
            style={
              isWinner
                ? {
                    backgroundColor: `${primaryHex}18`,
                    borderColor: `${primaryHex}40`,
                    color: primaryHex,
                  }
                : undefined
            }
          >
            <Shield className="w-2.5 h-2.5 shrink-0 opacity-70" />
            <span className="text-[9px] font-black uppercase tracking-wider truncate inline-block pr-0.5">
              {team?.name || 'ATHLETE UNIT'}
            </span>
          </div>

          <h4
            title={name}
            className={cn(
              'font-headline text-2xl font-black uppercase tracking-tight truncate max-w-full leading-none transition-colors duration-500 inline-block pr-1.5 py-0.5',
              isWinner
                ? 'drop-shadow-md'
                : isLoser
                ? 'text-white/40'
                : 'text-white hover:text-white/90'
            )}
            style={
              isWinner
                ? {
                    color: primaryHex,
                    textShadow: `0 0 18px ${glowRgba}`,
                  }
                : undefined
            }
          >
            {name}
          </h4>

          {(subPlayer1 || subPlayer2) && (
            <div
              className={cn(
                'flex items-center gap-1 mt-1 text-[9px] font-bold text-white/40 tracking-wider truncate uppercase',
                isRight ? 'justify-end' : 'justify-start'
              )}
            >
              <span className="truncate">{subPlayer1}</span>
              <span className="font-black" style={{ color: `${primaryHex}B3` }}>
                +
              </span>
              <span className="truncate">{subPlayer2}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Mobile Stacked Row Renderer (Opsi B — FotMob / SofaScore / Apple Sports)
  const renderMobileStackedSide = (side: 1 | 2) => {
    const isOne = side === 1;
    const name = isOne ? match.player1?.name || 'TBD' : match.player2?.name || 'TBD';
    const team = isOne ? match.team1 : match.team2;
    const logoUrl = isOne ? logo1 : logo2;
    const isWinner = isOne ? isW1 : isW2;
    const isLoser = isOne ? isL1 : isL2;
    const scoreVal = isOne ? score1 : score2;
    const winsVal = isOne ? wins1 : wins2;
    const subP1 = isOne ? match.p1n1 : match.p2n1;
    const subP2 = isOne ? match.p1n2 : match.p2n2;
    const quickField = isOne
      ? isMatchBo3
        ? 'player1Wins'
        : 'player1Score'
      : isMatchBo3
      ? 'player2Wins'
      : 'player2Score';

    return (
      <div
        className={cn(
          'relative flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-2xl transition-all duration-200 min-h-[50px]',
          isWinner
            ? 'border border-white/10'
            : isLoser
            ? 'opacity-60'
            : 'bg-white/[0.02] border border-transparent'
        )}
        style={
          isWinner
            ? {
                backgroundColor: `${primaryHex}14`,
                borderColor: `${primaryHex}40`,
              }
            : undefined
        }
      >
        {/* Left Winner Laser Spine */}
        {isWinner && (
          <div
            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full"
            style={{
              backgroundColor: primaryHex,
              boxShadow: `0 0 10px ${primaryHex}`,
            }}
          />
        )}

        {/* Left: Crest + Full Player/Pair Name + Club Subtitle */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1 pl-0.5">
          <div className="relative shrink-0">
            <Avatar
              className={cn(
                'h-9 w-9 rounded-xl bg-black/70 border p-0.5',
                isWinner ? 'border-white/30 shadow-md' : 'border-white/12'
              )}
              style={isWinner ? { borderColor: primaryHex } : undefined}
            >
              <AvatarImage
                key={logoUrl}
                src={logoUrl}
                alt={team?.name || name}
                className="object-contain w-full h-full"
                referrerPolicy="no-referrer"
              />
              <AvatarFallback className="bg-black/70 font-black text-[10px] text-white/50 rounded-xl">
                {name.substring(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            {isWinner && (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border border-black shadow-sm"
                style={{
                  backgroundColor: primaryHex,
                  color: theme.themeKey === 'crimson' ? '#ffffff' : '#000000',
                }}
              >
                <Crown className="w-2.5 h-2.5 fill-current" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div
              className={cn(
                'font-headline text-[15px] font-black uppercase tracking-tight leading-snug line-clamp-1 break-words',
                isWinner ? '' : isLoser ? 'text-white/65' : 'text-white'
              )}
              style={isWinner ? { color: primaryHex } : undefined}
              title={name}
            >
              {name}
            </div>
            <div className="text-[10.5px] font-semibold text-white/50 truncate flex items-center gap-1 leading-tight">
              <span className="truncate">{team?.name || 'Independent'}</span>
              {(subP1 || subP2) && (
                <span className="text-white/35 truncate">
                  · {subP1} + {subP2}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Quick Live Controls (Admin) + Vertically Aligned Tabular Score */}
        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && match.status === 'Live' && (
            <div
              className="flex items-center gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  onQuickUpdate(match.id, quickField, -1);
                }}
                className="h-8 w-8 rounded-xl bg-white/[0.06] border border-white/15 flex items-center justify-center text-white/80 active:scale-90 transition-transform"
                aria-label="Kurangi skor"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  onQuickUpdate(match.id, quickField, 1);
                }}
                style={{
                  backgroundColor: `${primaryHex}22`,
                  borderColor: `${primaryHex}55`,
                  color: primaryHex,
                }}
                className="h-8 w-8 rounded-xl border flex items-center justify-center active:scale-90 transition-transform"
                aria-label="Tambah skor"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {hasValidScore ? (
            <div className="flex items-center gap-1.5 min-w-[30px] justify-end">
              {isMatchBo3 && (
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold tabular-nums border',
                    winsVal > 0
                      ? 'border-transparent'
                      : 'bg-white/[0.05] text-white/40 border-white/10'
                  )}
                  style={
                    winsVal > 0
                      ? {
                          backgroundColor: `${primaryHex}24`,
                          color: primaryHex,
                          borderColor: `${primaryHex}50`,
                        }
                      : undefined
                  }
                >
                  {winsVal}W
                </span>
              )}
              <span
                className={cn(
                  'font-headline text-[22px] font-black tabular-nums leading-none min-w-[22px] text-right',
                  isWinner
                    ? ''
                    : match.status === 'Live'
                    ? 'text-white'
                    : isLoser
                    ? 'text-white/45'
                    : 'text-white/90'
                )}
                style={
                  isWinner
                    ? {
                        color: primaryHex,
                        textShadow: `0 0 14px ${glowRgba}`,
                      }
                    : undefined
                }
              >
                {scoreVal}
              </span>
            </div>
          ) : (
            <span className="font-mono text-xs font-bold text-white/25 min-w-[24px] text-right pr-1">
              —
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* ============================================================ */}
      {/* MOBILE OPSI B: FOTMOB / APPLE SPORTS STACKED TWO-ROW CARD    */}
      {/* ============================================================ */}
      <div
        onClick={() => {
          if (!isEditDisabled) {
            triggerHaptic('selection');
            onEditMatch(match);
          }
        }}
        className={cn(
          'md:hidden relative overflow-hidden rounded-[22px] border backdrop-blur-2xl transition-all duration-200 ios-spring',
          !isEditDisabled && 'cursor-pointer active:scale-[0.99]',
          match.status === 'Live'
            ? 'border-red-500/70 bg-gradient-to-br from-[#1b0507]/95 via-[#070b14]/95 to-[#120406]/95 shadow-[0_10px_30px_rgba(239,68,68,0.22)]'
            : 'border-white/[0.11] bg-[#080d18]/92 shadow-[0_10px_28px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)]'
        )}
      >
        {/* Top Specular Laser Accent */}
        <div
          className={cn(
            'absolute top-0 left-4 right-4 h-[1.5px] z-20 pointer-events-none',
            match.status === 'Live'
              ? 'bg-gradient-to-r from-transparent via-red-500 to-transparent'
              : 'opacity-70'
          )}
          style={
            match.status !== 'Live'
              ? {
                  background: `linear-gradient(to right, transparent, ${primaryHex}, transparent)`,
                }
              : undefined
          }
        />

        {/* Thin Card Header Bar */}
        <div className="px-3 py-2 border-b border-white/[0.06] bg-white/[0.02] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
            {match.status === 'Live' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black uppercase tracking-wider animate-pulse shrink-0">
                <Radio className="w-2.5 h-2.5" />
                LIVE{isMatchBo3 ? ` · G${gameIdx}` : ''}
              </span>
            ) : match.isCompleted ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[10px] font-black uppercase tracking-wider shrink-0">
                FT
              </span>
            ) : (
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: primaryHex }}
              />
            )}

            <span
              className="text-[11px] font-semibold text-white/65 truncate tabular-nums"
              suppressHydrationWarning
            >
              {displayDate}
            </span>

            {activeSeason?.hasDivisions && match.division && (
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider border shrink-0',
                  match.division === 'div-2'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                )}
              >
                {match.division === 'div-2'
                  ? activeSeason.division2Name || 'Div 2'
                  : activeSeason.division1Name || 'Div 1'}
              </span>
            )}

            {isMatchBo3 && match.status !== 'Live' && (
              <span
                className="px-1.5 py-0.5 rounded text-[9.5px] font-black uppercase border shrink-0"
                style={{
                  backgroundColor: `${primaryHex}15`,
                  borderColor: `${primaryHex}35`,
                  color: primaryHex,
                }}
              >
                BO3
              </span>
            )}
          </div>

          {/* Compact Action Controls */}
          <div
            className="flex items-center gap-1.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onShareMatch(match);
              }}
              title="Bagikan Kartu Pertandingan"
              aria-label="Share Match"
              className="relative h-8 w-8 rounded-full bg-white/[0.06] border border-white/12 flex items-center justify-center text-white/75 active:scale-90 transition-transform after:absolute after:-inset-1"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>

            {isAdmin && match.isCompleted && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('warning');
                  onRevertMatch(match);
                }}
                title="Reset Skor"
                aria-label="Revert Match"
                className="relative h-8 w-8 rounded-full bg-amber-500/12 border border-amber-500/35 flex items-center justify-center text-amber-400 active:scale-90 transition-transform after:absolute after:-inset-1"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
            )}

            {!isEditDisabled && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  onEditMatch(match);
                }}
                style={
                  !hasValidScore
                    ? {
                        backgroundColor: primaryHex,
                        color: theme.themeKey === 'crimson' ? '#ffffff' : '#000000',
                      }
                    : undefined
                }
                className={cn(
                  'h-8 px-2.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-transform',
                  hasValidScore
                    ? 'bg-white/[0.07] border border-white/15 text-white/85'
                    : 'shadow-sm'
                )}
              >
                {match.isCompleted ? (
                  <>
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3 h-3 fill-current" />
                    <span>Skor</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Stacked Two-Row Matchup Body */}
        <div className="p-2 space-y-1">
          {renderMobileStackedSide(1)}
          {renderMobileStackedSide(2)}
        </div>
      </div>

      {/* ============================================================ */}
      {/* DESKTOP HORIZONTAL BATTLE ARENA CARD (md: and up — Intact)   */}
      {/* ============================================================ */}
      <div
        className={cn(
          'hidden md:block group relative overflow-hidden transition-all duration-500 rounded-3xl border backdrop-blur-3xl shadow-[0_15px_40px_rgba(0,0,0,0.75)]',
          match.status === 'Live'
            ? 'border-red-500/80 bg-gradient-to-br from-[#1c0404]/90 via-black/95 to-[#150404]/90 shadow-[0_0_35px_rgba(239,68,68,0.25)]'
            : match.isCompleted
            ? 'border-white/10 bg-gradient-to-br from-black/90 via-[#060913]/90 to-black/95 hover:border-white/20'
            : 'border-white/10 bg-gradient-to-br from-black/90 via-[#070D18]/90 to-black/95 hover:scale-[1.008]'
        )}
      >
        <div
          className={cn(
            'absolute top-0 left-0 right-0 h-[2px] transition-all duration-500 z-20',
            match.status === 'Live'
              ? 'bg-gradient-to-r from-red-500 via-rose-400 to-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)]'
              : match.isCompleted
              ? 'opacity-50 group-hover:opacity-100'
              : 'opacity-40 group-hover:opacity-100'
          )}
          style={
            match.status !== 'Live'
              ? {
                  background: `linear-gradient(to right, transparent, ${primaryHex}, transparent)`,
                  boxShadow: `0 0 15px ${glowRgba}`,
                }
              : undefined
          }
        />

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-[0.025] group-hover:opacity-[0.045] transition-opacity duration-700 overflow-hidden">
          <span className="text-[180px] font-black text-white uppercase tracking-tighter transform -skew-x-12 select-none whitespace-nowrap">
            {match.isCompleted
              ? isW1 || isW2
                ? 'VICTORY'
                : 'RESULT'
              : match.status === 'Live'
              ? 'LIVE COMBAT'
              : 'CHAMPIONSHIP'}
          </span>
        </div>

        <div className="relative z-10 flex items-center justify-between px-8 pt-4 pb-1">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-white/50 text-[10px] font-mono tracking-wider">
              <Calendar className="w-2.5 h-2.5" style={{ color: `${primaryHex}B3` }} />
              <span suppressHydrationWarning>{displayDate}</span>
            </div>

            {activeSeason?.hasDivisions && match.division && (
              <Badge
                className={cn(
                  'text-[9px] h-5 font-black px-2.5 rounded-full uppercase tracking-wider border shadow-sm',
                  match.division === 'div-2'
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                    : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                )}
              >
                {match.division === 'div-2'
                  ? activeSeason.division2Name || 'Divisi 2'
                  : activeSeason.division1Name || 'Divisi 1'}
              </Badge>
            )}

            {match.round && match.round !== 'Group' && (
              <Badge
                className="text-[9px] h-5 font-black px-2.5 rounded-full uppercase tracking-wider border shadow-sm"
                style={{
                  backgroundColor: `${primaryHex}18`,
                  color: primaryHex,
                  borderColor: `${primaryHex}40`,
                }}
              >
                {match.round}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {match.status === 'Live' ? (
              <Badge className="bg-red-500 text-white font-black text-[9px] h-5 px-3 uppercase tracking-widest rounded-full shadow-[0_0_15px_rgba(239,68,68,0.5)] animate-pulse flex items-center gap-1.5">
                <Radio className="w-2.5 h-2.5 animate-ping" />
                LIVE COMBAT
              </Badge>
            ) : match.isCompleted ? (
              <Badge
                variant="outline"
                className="border-cyan-500/20 text-cyan-400/80 font-mono text-[9px] uppercase tracking-wider px-3 h-5 rounded-full bg-cyan-500/[0.04] flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-2.5 h-2.5 text-cyan-400" />
                FINAL RESULT
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-white/10 text-white/40 font-mono text-[9px] uppercase tracking-wider px-3 h-5 rounded-full bg-white/[0.02] flex items-center gap-1.5"
              >
                <span
                  className="w-1.5 h-1.5 rounded-full animate-pulse"
                  style={{ backgroundColor: primaryHex }}
                />
                QUEUED
              </Badge>
            )}
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-6 px-8 py-5">
          <div className="w-full flex items-center gap-2 min-w-0">
            {isAdmin && match.status === 'Live' && (
              <div className="flex flex-col gap-1.5 shrink-0 animate-in fade-in duration-300">
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-xl active:scale-90 transition-transform"
                  style={{
                    borderColor: `${primaryHex}40`,
                    backgroundColor: `${primaryHex}15`,
                    color: primaryHex,
                  }}
                  onClick={() =>
                    onQuickUpdate(match.id, isMatchBo3 ? 'player1Wins' : 'player1Score', 1)
                  }
                >
                  <Plus className="h-3 w-3" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-xl border-white/10 bg-white/5 hover:bg-red-500 hover:text-white active:scale-90 transition-transform"
                  onClick={() =>
                    onQuickUpdate(match.id, isMatchBo3 ? 'player1Wins' : 'player1Score', -1)
                  }
                >
                  <Minus className="h-3 w-3" />
                </Button>
              </div>
            )}
            <PlayerCombatantPod
              name={match.player1?.name || 'TBD'}
              team={match.team1}
              teamId={match.teamId1 || match.player1Id}
              alignment="right"
              isWinner={isW1}
              isLoser={isL1}
              wins={isMatchBo3 ? wins1 : undefined}
              subPlayer1={match.p1n1}
              subPlayer2={match.p1n2}
            />
          </div>

          <div className="flex flex-col items-center justify-center shrink-0 relative px-4">
            {hasValidScore ? (
              <div className="flex flex-col items-center gap-1">
                <div
                  className={cn(
                    'relative overflow-hidden flex items-center justify-center gap-6 px-7 py-3 rounded-3xl border transition-all duration-500 shadow-xl',
                    match.status === 'Live'
                      ? 'bg-gradient-to-b from-[#2a0808] to-black border-red-500 shadow-[0_0_35px_rgba(239,68,68,0.4)] animate-pulse'
                      : 'bg-gradient-to-b from-black/95 via-black/80 to-[#0A101D] border-white/15 shadow-[0_15px_35px_rgba(0,0,0,0.9)]'
                  )}
                >
                  <span
                    className={cn(
                      'text-5xl font-black tabular-nums font-headline leading-none transition-all duration-500',
                      isW1 ? 'scale-110' : match.status === 'Live' ? 'text-white' : 'text-white/40'
                    )}
                    style={
                      isW1
                        ? {
                            color: primaryHex,
                            filter: `drop-shadow(0 0 18px ${glowRgba})`,
                          }
                        : undefined
                    }
                  >
                    {score1}
                  </span>

                  <div className="flex flex-col items-center gap-1">
                    <div
                      className={cn(
                        'w-1 h-1 rounded-full',
                        match.status === 'Live' ? 'bg-red-500 animate-ping' : 'bg-white/20'
                      )}
                    />
                    <div className="w-px h-8 bg-gradient-to-b from-transparent via-white/20 to-transparent" />
                    <div
                      className={cn(
                        'w-1 h-1 rounded-full',
                        match.status === 'Live' ? 'bg-red-500 animate-ping' : 'bg-white/20'
                      )}
                    />
                  </div>

                  <span
                    className={cn(
                      'text-5xl font-black tabular-nums font-headline leading-none transition-all duration-500',
                      isW2 ? 'scale-110' : match.status === 'Live' ? 'text-white' : 'text-white/40'
                    )}
                    style={
                      isW2
                        ? {
                            color: primaryHex,
                            filter: `drop-shadow(0 0 18px ${glowRgba})`,
                          }
                        : undefined
                    }
                  >
                    {score2}
                  </span>
                </div>

                {match.status === 'Live' && isMatchBo3 && (
                  <Badge
                    variant="outline"
                    className="text-[8px] h-5 px-2 font-black rounded-full border"
                    style={{
                      backgroundColor: `${primaryHex}15`,
                      borderColor: `${primaryHex}35`,
                      color: primaryHex,
                    }}
                  >
                    GAME {gameIdx}
                  </Badge>
                )}
                {match.status !== 'Live' && isMatchBo3 && (
                  <span
                    className="text-[8px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded-full border shadow-sm"
                    style={{
                      backgroundColor: `${primaryHex}15`,
                      borderColor: `${primaryHex}35`,
                      color: primaryHex,
                    }}
                  >
                    BO3 SERIES
                  </span>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1 group/vscore">
                <div className="relative">
                  <div
                    className="absolute -inset-2 rounded-2xl blur-md opacity-0 group-hover/vscore:opacity-100 transition-opacity duration-500 pointer-events-none"
                    style={{ backgroundColor: `${primaryHex}30` }}
                  />
                  <div
                    className="relative z-10 border px-6 py-2 rounded-2xl flex items-center justify-center transition-all duration-300"
                    style={{
                      background: `linear-gradient(to bottom, ${primaryHex}20, rgba(0,0,0,0.95), ${primaryHex}10)`,
                      borderColor: `${primaryHex}40`,
                      boxShadow: `0 0 25px ${glowRgba}`,
                    }}
                  >
                    <span
                      className="font-headline text-base font-black tracking-widest uppercase"
                      style={{
                        color: primaryHex,
                        textShadow: `0 0 10px ${glowRgba}`,
                      }}
                    >
                      VS
                    </span>
                  </div>
                </div>

                {isMatchBo3 ? (
                  <Badge
                    variant="outline"
                    className="text-[8px] font-black uppercase tracking-[0.15em] px-2 h-4 rounded-full border"
                    style={{
                      backgroundColor: `${primaryHex}15`,
                      borderColor: `${primaryHex}35`,
                      color: primaryHex,
                    }}
                  >
                    BO3
                  </Badge>
                ) : (
                  <span className="text-[8px] font-black uppercase tracking-[0.2em] text-white/30">
                    DUEL
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="w-full flex items-center gap-2 min-w-0">
            <PlayerCombatantPod
              name={match.player2?.name || 'TBD'}
              team={match.team2}
              teamId={match.teamId2 || match.player2Id}
              alignment="left"
              isWinner={isW2}
              isLoser={isL2}
              wins={isMatchBo3 ? wins2 : undefined}
              subPlayer1={match.p2n1}
              subPlayer2={match.p2n2}
            />
            {isAdmin && match.status === 'Live' && (
              <div className="flex flex-col gap-1.5 shrink-0 animate-in fade-in duration-300">
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-xl active:scale-90 transition-transform"
                  style={{
                    borderColor: `${primaryHex}40`,
                    backgroundColor: `${primaryHex}15`,
                    color: primaryHex,
                  }}
                  onClick={() =>
                    onQuickUpdate(match.id, isMatchBo3 ? 'player2Wins' : 'player2Score', 1)
                  }
                >
                  <Plus className="h-3 w-3" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-xl border-white/10 bg-white/5 hover:bg-red-500 hover:text-white active:scale-90 transition-transform"
                  onClick={() =>
                    onQuickUpdate(match.id, isMatchBo3 ? 'player2Wins' : 'player2Score', -1)
                  }
                >
                  <Minus className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 px-8 py-3 bg-black/60 border-t border-white/5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-white/30">
              STADIUM PITCH // FIXTURE-{match.id.substring(0, 4).toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <Button
              variant="ghost"
              size="icon"
              title="Bagikan Kartu Pertandingan ke WhatsApp"
              className="h-10 w-10 text-white/70 hover:text-white border border-white/15 hover:border-white/30 bg-white/5 hover:bg-white/10 rounded-full transition-all group/share active:scale-95"
              onClick={() => onShareMatch(match)}
            >
              <Share2 className="h-4 w-4 group-hover/share:scale-110 transition-transform" />
            </Button>

            <Button
              variant="ghost"
              className={cn(
                'h-10 px-7 text-[11px] font-black uppercase tracking-wider transition-all duration-300 rounded-full active:scale-95',
                hasValidScore
                  ? 'text-white/80 border border-white/20 bg-white/5 hover:border-white/30 hover:text-white hover:bg-white/10'
                  : 'font-black border-none hover:scale-105'
              )}
              style={
                !hasValidScore
                  ? {
                      background: `linear-gradient(to right, ${primaryHex}, ${secondaryHex})`,
                      color: theme.themeKey === 'crimson' ? '#ffffff' : '#000000',
                      boxShadow: `0 0 25px ${glowRgba}`,
                    }
                  : undefined
              }
              onClick={() => onEditMatch(match)}
              disabled={isEditDisabled}
            >
              <span className="flex items-center gap-2">
                {match.isCompleted ? (
                  <>
                    <Binary className="w-3.5 h-3.5" />
                    <span>ANALYSIS</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    <span>UPDATE SCORE</span>
                  </>
                )}
              </span>
            </Button>

            {isAdmin && match.isCompleted && (
              <Button
                variant="ghost"
                size="icon"
                title="Revert match result"
                className="h-10 w-10 text-amber-400 hover:text-amber-300 border border-amber-500/30 hover:border-amber-500/60 bg-amber-500/10 hover:bg-amber-500/20 rounded-full transition-all active:scale-95"
                onClick={() => onRevertMatch(match)}
              >
                <Undo2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
});
