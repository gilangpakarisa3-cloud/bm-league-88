'use client';

import React from 'react';
import type { LeagueEntry, WithId, Player, Team } from "@/lib/types";
import type { TISeasonTheme } from "@/lib/season-theme";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Crown, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveEffectivePlayerMmr } from "@/lib/mmr";
import { triggerHaptic } from "@/lib/haptics";

type PodiumEntry = WithId<LeagueEntry> & {
  player?: WithId<Player>;
  team?: WithId<Team>;
  rank: number;
  logoUrl?: string;
};

type FormItem = {
  result: 'W' | 'L' | 'D';
  opponentName?: string;
  scoreText?: string;
};

interface BroadcastPodiumProps {
  topEntries: PodiumEntry[];
  theme: TISeasonTheme;
  onSelectPlayer: (entry: WithId<LeagueEntry>) => void;
  playerFormsMap?: Record<string, FormItem[]>;
  enrichedGlobalPlayersMap?: Record<string, any>;
  playersById?: Record<string, WithId<Player>>;
  hasDivisions?: boolean;
  isDivision2?: boolean;
  defendingChampionId?: string;
}

export const BroadcastPodium = React.memo(({
  topEntries,
  theme,
  onSelectPlayer,
  playerFormsMap = {},
  enrichedGlobalPlayersMap = {},
  playersById = {},
  hasDivisions = false,
  isDivision2 = false,
  defendingChampionId,
}: BroadcastPodiumProps) => {
  if (!topEntries || topEntries.length === 0) return null;

  const rank1 = topEntries[0];
  const challengers = topEntries.slice(1, 3); // #2 and #3 (0, 1, or 2 entries)

  const getPlayerMmrInfo = (entry: PodiumEntry) => {
    const pId = entry.playerId || entry.id;
    const globalEnriched = pId ? enrichedGlobalPlayersMap[pId] : undefined;
    const playerObj = globalEnriched || entry.player || (pId ? playersById[pId] : undefined);
    const playerDivision = entry.division || (isDivision2 ? 'div-2' : (hasDivisions ? 'div-1' : playerObj?.division));

    const resolved = resolveEffectivePlayerMmr(playerObj, playerDivision, globalEnriched);
    return { mmr: resolved.mmr, tierId: resolved.tierId, style: resolved.tierStyle };
  };

  const checkDefendingChampion = (entry: PodiumEntry) =>
    Boolean(
      defendingChampionId && (
        entry.playerId === defendingChampionId ||
        entry.id === defendingChampionId ||
        (entry as any).player1Id === defendingChampionId ||
        (entry as any).player2Id === defendingChampionId
      )
    );

  const formatGd = (gd: number) => (gd > 0 ? `+${gd}` : `${gd}`);

  const rank1Mmr = getPlayerMmrInfo(rank1);
  const rank1IsChamp = checkDefendingChampion(rank1);
  const rank1Key = rank1.playerId || rank1.id;
  const rank1Forms = (rank1Key ? playerFormsMap[rank1Key] : undefined) || [];
  const rank1WinRate = rank1.played > 0 ? Math.round((rank1.win / rank1.played) * 100) : 0;
  const rank1TeamName = rank1.team?.name || rank1.teamName || 'Independent';
  const divisionBadgeText = hasDivisions
    ? (isDivision2 ? 'DIVISI 2 · LIVE RACE' : 'DIVISI 1 · LIVE RACE')
    : 'LEADERBOARD · LIVE RACE';

  const isCustomNonAmethyst = theme.themeKey && theme.themeKey !== 'amethyst';
  const accentHex = isCustomNonAmethyst ? theme.primaryHex : '#A855F7';

  return (
    <div
      className="w-full relative px-3 sm:px-6 xl:px-10 pt-5 pb-6 border-b border-white/10 overflow-hidden"
      style={{
        background: `radial-gradient(ellipse 70% 50% at 28% 0%, ${isCustomNonAmethyst ? `${accentHex}26` : 'rgba(168, 85, 247, 0.18)'}, transparent 65%), radial-gradient(ellipse 50% 40% at 85% 100%, rgba(56, 189, 248, 0.08), transparent 60%), #05050a`,
      }}
    >
      {/* Top Specular Edge */}
      <div
        className="absolute top-0 left-1/4 right-1/4 h-px pointer-events-none"
        style={{
          background: `linear-gradient(90deg, transparent, ${isCustomNonAmethyst ? `${accentHex}99` : 'rgba(192, 132, 252, 0.6)'}, transparent)`,
        }}
      />

      <div className="relative z-10 max-w-5xl xl:max-w-6xl 2xl:max-w-7xl mx-auto">
        {/* Broadcast Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 px-0.5">
          <div className="flex items-center gap-2.5">
            <div
              className="w-1 h-4 rounded-full"
              style={{
                background: isCustomNonAmethyst
                  ? `linear-gradient(180deg, #ffffff, ${accentHex})`
                  : 'linear-gradient(180deg, #d8b4fe, #d946ef)',
                boxShadow: `0 0 10px ${isCustomNonAmethyst ? `${accentHex}cc` : 'rgba(192, 132, 252, 0.8)'}`,
              }}
            />
            <span className="text-[11px] sm:text-xs font-black uppercase tracking-[0.22em] font-ti text-white">
              Top 3 Pemimpin Klasemen
            </span>
          </div>

          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[10px] sm:text-[11px] font-mono text-slate-300 tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
            <span>{divisionBadgeText}</span>
          </div>
        </div>

        {/* Asymmetric 12-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* #1 HERO SPOTLIGHT */}
          <div
            onClick={() => {
              triggerHaptic('selection');
              onSelectPlayer(rank1);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                triggerHaptic('selection');
                onSelectPlayer(rank1);
              }
            }}
            title={`Klik untuk melihat statistik lengkap ${rank1.playerName}`}
            className={cn(
              "group/hero p-[1px] rounded-2xl transition-all duration-300 ios-spring active:scale-[0.985] cursor-pointer select-none hover:-translate-y-0.5",
              challengers.length > 0 ? "lg:col-span-7" : "lg:col-span-12"
            )}
            style={{
              background: isCustomNonAmethyst
                ? `linear-gradient(135deg, rgba(255,255,255,0.55) 0%, ${accentHex}80 35%, ${accentHex}26 70%, ${accentHex}75 100%)`
                : 'linear-gradient(135deg, rgba(233, 213, 255, 0.7) 0%, rgba(168, 85, 247, 0.45) 35%, rgba(88, 28, 135, 0.15) 70%, rgba(217, 70, 239, 0.45) 100%)',
              boxShadow: isCustomNonAmethyst
                ? `0 12px 45px -10px ${theme.glowRgba || 'rgba(168,85,247,0.35)'}`
                : '0 12px 45px -10px rgba(168, 85, 247, 0.38)',
            }}
          >
            <div
              className="relative h-full rounded-[15px] fc-hero-mesh p-4 sm:p-5 overflow-hidden flex flex-col justify-between gap-4 sm:gap-5"
              style={{
                background: isCustomNonAmethyst
                  ? `radial-gradient(circle at 22% 18%, ${accentHex}40, transparent 48%), radial-gradient(circle at 82% 85%, ${accentHex}22, transparent 50%), linear-gradient(150deg, #121024 0%, #0a0915 55%, #07060d 100%)`
                  : 'radial-gradient(circle at 22% 18%, rgba(192, 132, 252, 0.30), transparent 48%), radial-gradient(circle at 82% 85%, rgba(217, 70, 239, 0.14), transparent 50%), linear-gradient(150deg, #160c2b 0%, #0b0816 55%, #07060d 100%)',
              }}
            >
              {/* Top Specular Rim */}
              <div
                className="absolute top-0 left-8 right-8 h-px pointer-events-none"
                style={{
                  background: `linear-gradient(90deg, transparent, ${isCustomNonAmethyst ? `${accentHex}cc` : 'rgba(233, 213, 255, 0.8)'}, transparent)`,
                }}
              />

              {/* Animated Broadcast Sheen */}
              <div className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent animate-fc-sheen pointer-events-none" />

              {/* Giant Ghost Rank Number 01 */}
              <div
                className="absolute -right-2 -top-5 text-[96px] sm:text-[116px] font-black italic leading-none select-none pointer-events-none font-headline"
                style={{
                  background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.13) 0%, rgba(255, 255, 255, 0.01) 82%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                01
              </div>

              {/* Row 1: Crown Pill, Tier, Champ & MMR */}
              <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-black tracking-wider uppercase"
                    style={
                      isCustomNonAmethyst
                        ? {
                            backgroundColor: accentHex,
                            color: theme.themeKey === 'crimson' ? '#ffffff' : '#05050a',
                            boxShadow: `0 0 18px ${accentHex}99`,
                          }
                        : {
                            background: 'linear-gradient(90deg, #a855f7, #d946ef)',
                            color: '#ffffff',
                            boxShadow: '0 0 18px rgba(168, 85, 247, 0.65)',
                          }
                    }
                  >
                    <Crown className="w-3 h-3 fill-current" />
                    <span>#1 LEADER</span>
                  </span>

                  {rank1Mmr.style && (
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold tracking-wider uppercase border",
                        rank1Mmr.tierId === 'LEGEND'
                          ? "bg-amber-400/10 border-amber-300/30 text-amber-200"
                          : rank1Mmr.tierId === 'TOP_PLAYER'
                          ? "bg-emerald-400/10 border-emerald-300/30 text-emerald-200"
                          : "bg-white/10 border-white/15 text-slate-200"
                      )}
                    >
                      {rank1Mmr.tierId === 'LEGEND' ? '★ LEGEND' : rank1Mmr.tierId === 'TOP_PLAYER' ? 'TOP PLAYER' : 'REGULER'}
                    </span>
                  )}

                  {rank1IsChamp && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-200 text-[10px] font-extrabold tracking-wider uppercase"
                      title="Defending Champion — Juara Bertahan"
                    >
                      <Crown className="w-2.5 h-2.5 text-amber-300 fill-amber-400" />
                      CHAMP
                    </span>
                  )}
                </div>

                <span
                  className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-[11px] font-mono text-slate-300 tabular-nums"
                  title={`MMR: ${rank1Mmr.mmr}`}
                >
                  MMR {rank1Mmr.mmr}
                </span>
              </div>

              {/* Row 2: Crest + Player Identity + Points Monument */}
              <div className="flex items-center gap-3.5 sm:gap-4 relative z-10">
                {/* Luminous Crest Pedestal */}
                <div className="relative shrink-0">
                  <div
                    className="absolute -inset-2.5 rounded-full blur-lg animate-fc-aura pointer-events-none"
                    style={{
                      backgroundColor: isCustomNonAmethyst ? `${accentHex}55` : 'rgba(168, 85, 247, 0.35)',
                    }}
                  />
                  <div className="relative w-14 h-14 sm:w-[70px] sm:h-[70px] rounded-2xl p-1.5 bg-gradient-to-b from-white/20 via-white/5 to-black/40 border border-white/25 shadow-xl flex items-center justify-center transition-transform duration-300 group-hover/hero:scale-105">
                    <Avatar className="w-full h-full rounded-xl">
                      <AvatarImage
                        src={rank1.logoUrl || undefined}
                        alt={rank1.playerName}
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <AvatarFallback className="bg-black/80 rounded-xl text-white/50">
                        <User className="w-6 h-6" />
                      </AvatarFallback>
                    </Avatar>
                  </div>
                </div>

                {/* Name & Club */}
                <div className="min-w-0 flex-1">
                  <h3 className="font-ti text-xl sm:text-3xl font-black uppercase tracking-tight text-white leading-none truncate">
                    {rank1.playerName}
                  </h3>
                  <p className="mt-1.5 text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase text-purple-200/80 truncate">
                    {rank1TeamName}
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span className="text-emerald-300 tabular-nums">{rank1WinRate}% Win Rate</span>
                    <span className="text-white/25">·</span>
                    <span
                      className={cn(
                        "tabular-nums",
                        rank1.goalDifference > 0
                          ? "text-emerald-300"
                          : rank1.goalDifference < 0
                          ? "text-rose-400"
                          : "text-slate-300"
                      )}
                    >
                      {formatGd(rank1.goalDifference)} GD
                    </span>
                  </div>
                </div>

                {/* Points Monument */}
                <div className="text-right shrink-0 pl-3 sm:pl-4 border-l border-white/10">
                  <div
                    className="font-headline text-4xl sm:text-5xl font-black leading-none tabular-nums"
                    style={{
                      background: isCustomNonAmethyst
                        ? `linear-gradient(180deg, #ffffff 15%, ${accentHex} 100%)`
                        : 'linear-gradient(180deg, #ffffff 15%, #e9d5ff 58%, #a855f7 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {rank1.points}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.25em] text-slate-400 mt-1">
                    POINTS
                  </div>
                </div>
              </div>

              {/* Row 3: Translucent Telemetry Inset Bar */}
              <div className="relative z-10 rounded-xl bg-black/45 border border-white/[0.08] px-3 sm:px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-3 sm:gap-4 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block leading-none tracking-wider uppercase">MAIN</span>
                    <span className="font-headline font-black text-white tabular-nums text-sm">{rank1.played}</span>
                  </div>
                  <div className="w-px h-5 bg-white/10" />
                  <div>
                    <span className="text-[10px] text-slate-500 block leading-none tracking-wider uppercase">REKOR</span>
                    <span className="font-headline font-black tabular-nums text-sm">
                      <span className="text-emerald-400">{rank1.win}</span>
                      <span className="text-slate-600">-</span>
                      <span className="text-amber-300">{rank1.draw}</span>
                      <span className="text-slate-600">-</span>
                      <span className="text-rose-400">{rank1.loss}</span>
                    </span>
                  </div>
                  <div className="w-px h-5 bg-white/10" />
                  <div>
                    <span className="text-[10px] text-slate-500 block leading-none tracking-wider uppercase">GOL</span>
                    <span className="font-headline font-black text-slate-200 tabular-nums text-sm">
                      {rank1.goalsFor} : {rank1.goalsAgainst}
                    </span>
                  </div>
                </div>

                {/* Last 5 Form Pills */}
                {rank1Forms.length > 0 && (
                  <div className="flex items-center gap-1">
                    {rank1Forms.map((f, idx) => {
                      const label = f.result === 'W' ? 'M' : f.result === 'D' ? 'S' : 'K';
                      const pillCls =
                        f.result === 'W'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                          : f.result === 'D'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                          : 'bg-rose-500/20 text-rose-300 border-rose-400/40';
                      return (
                        <span
                          key={idx}
                          title={f.opponentName ? `vs ${f.opponentName} (${f.scoreText || label})` : label}
                          className={cn(
                            "w-5 h-5 rounded-md border text-[10px] font-black inline-flex items-center justify-center",
                            pillCls
                          )}
                        >
                          {label}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* #2 & #3 CHALLENGER STACK — Symmetric 2-Column Grid on Mobile, Vertical Stack on Desktop */}
          {challengers.length > 0 && (
            <div
              className={cn(
                "lg:col-span-5",
                challengers.length >= 2
                  ? "grid grid-cols-2 lg:flex lg:flex-col gap-2.5 sm:gap-3.5"
                  : "flex flex-col gap-3.5"
              )}
            >
              {challengers.map((entry, index) => {
                const isSecond = index === 0;
                const ghostNum = isSecond ? '02' : '03';
                const mmrInfo = getPlayerMmrInfo(entry);
                const isChamp = checkDefendingChampion(entry);
                const teamName = entry.team?.name || entry.teamName || 'Independent';

                const gap = entry.points - rank1.points; // <= 0 normally
                const gapText = gap === 0 ? '0 PTS' : `${gap > 0 ? `+${gap}` : gap} PTS`;
                const chasePct =
                  rank1.points > 0
                    ? Math.min(100, Math.max(0, Math.round((entry.points / rank1.points) * 100)))
                    : 0;

                return (
                  <div
                    key={entry.id}
                    onClick={() => {
                      triggerHaptic('selection');
                      onSelectPlayer(entry);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        triggerHaptic('selection');
                        onSelectPlayer(entry);
                      }
                    }}
                    title={`Klik untuk melihat statistik lengkap ${entry.playerName}`}
                    className={cn(
                      "group/sub relative flex-1 rounded-2xl border border-white/10 transition-all duration-300 ios-spring active:scale-[0.98] p-3 sm:p-4 overflow-hidden flex flex-col justify-between gap-2.5 sm:gap-3 cursor-pointer select-none hover:-translate-y-0.5 backdrop-blur-md min-w-0",
                      isSecond ? "hover:border-cyan-400/50" : "hover:border-amber-400/50"
                    )}
                    style={{
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.012) 100%)',
                    }}
                  >
                    {/* Left Glowing Vertical Spine */}
                    <div
                      className={cn(
                        "absolute left-0 top-3 bottom-3 w-1 rounded-r-full",
                        isSecond
                          ? "bg-gradient-to-b from-cyan-300 to-blue-500 shadow-[0_0_12px_rgba(34,211,238,0.8)]"
                          : "bg-gradient-to-b from-amber-300 to-orange-500 shadow-[0_0_12px_rgba(251,191,36,0.8)]"
                      )}
                    />

                    {/* Ghost Rank Number (02 / 03) */}
                    <div
                      className="absolute right-2 -top-2 sm:right-2.5 sm:-top-3 text-5xl sm:text-6xl font-black italic select-none pointer-events-none font-headline"
                      style={{
                        background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.01) 82%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      {ghostNum}
                    </div>

                    {/* MOBILE COMPACT POD LAYOUT (< sm) — Designed for crisp 2-Column Symmetry */}
                    <div className="flex sm:hidden flex-col gap-2 pl-1.5 relative z-10 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <div className="relative w-9 h-9 rounded-xl p-0.5 bg-white/[0.06] border border-white/15 shrink-0 flex items-center justify-center">
                            <Avatar className="w-full h-full rounded-[9px]">
                              <AvatarImage
                                src={entry.logoUrl || undefined}
                                alt={entry.playerName}
                                className="object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <AvatarFallback className="bg-black/80 rounded-[9px] text-white/50">
                                <User className="w-3.5 h-3.5" />
                              </AvatarFallback>
                            </Avatar>
                            {isChamp && (
                              <div className="absolute -top-1 -left-1 w-3.5 h-3.5 rounded bg-gradient-to-br from-yellow-300 via-amber-500 to-yellow-600 p-[1px] flex items-center justify-center border border-black">
                                <div className="w-full h-full rounded-[2px] bg-black/85 flex items-center justify-center">
                                  <Crown className="w-2 h-2 text-amber-400 fill-amber-400" />
                                </div>
                              </div>
                            )}
                          </div>
                          <span
                            className={cn(
                              "px-1.5 py-0.5 rounded-md text-[10px] font-black font-headline tracking-wider border",
                              isSecond
                                ? "bg-cyan-400/15 text-cyan-300 border-cyan-400/35"
                                : "bg-amber-400/15 text-amber-300 border-amber-400/35"
                            )}
                          >
                            #{entry.rank}
                          </span>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-headline text-2xl font-black text-white leading-none tabular-nums">
                            {entry.points}
                          </div>
                          <div
                            className={cn(
                              "text-[10px] font-bold mt-0.5 tabular-nums",
                              gap === 0 ? "text-emerald-400" : "text-rose-400"
                            )}
                          >
                            {gapText}
                          </div>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <div className="font-ti text-[13px] font-black uppercase text-white tracking-tight truncate leading-snug">
                          {entry.playerName}
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold truncate">
                          {teamName}
                        </div>
                      </div>
                    </div>

                    {/* TABLET & DESKTOP HORIZONTAL ROW (sm: and up — 100% Preserved) */}
                    <div className="hidden sm:flex items-center gap-3 pl-2 relative z-10">
                      <div className="relative w-11 h-11 rounded-xl p-1 bg-white/[0.05] border border-white/10 shrink-0 flex items-center justify-center transition-transform duration-300 group-hover/sub:scale-105">
                        <Avatar className="w-full h-full rounded-lg">
                          <AvatarImage
                            src={entry.logoUrl || undefined}
                            alt={entry.playerName}
                            className="object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <AvatarFallback className="bg-black/80 rounded-lg text-white/50">
                            <User className="w-4 h-4" />
                          </AvatarFallback>
                        </Avatar>
                        {isChamp && (
                          <div
                            className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded bg-gradient-to-br from-yellow-300 via-amber-500 to-yellow-600 p-[1px] flex items-center justify-center border border-black"
                            title="Defending Champion — Juara Bertahan"
                          >
                            <div className="w-full h-full rounded-[3px] bg-black/85 flex items-center justify-center">
                              <Crown className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-ti text-sm sm:text-base font-black uppercase text-white tracking-tight truncate">
                            {entry.playerName}
                          </span>
                          {mmrInfo.style && (
                            <span
                              className={cn(
                                "px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border shrink-0",
                                mmrInfo.tierId === 'LEGEND'
                                  ? "bg-amber-400/10 border-amber-400/30 text-amber-300"
                                  : mmrInfo.tierId === 'TOP_PLAYER'
                                  ? "bg-emerald-400/10 border-emerald-400/25 text-emerald-300"
                                  : "bg-cyan-400/10 border-cyan-400/25 text-cyan-300"
                              )}
                            >
                              {mmrInfo.tierId === 'LEGEND' ? '★ LGD' : mmrInfo.tierId === 'TOP_PLAYER' ? 'TOP' : 'REG'}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 font-medium truncate">
                          {teamName} · {entry.win}W-{entry.draw}D-{entry.loss}L
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-headline text-2xl font-black text-white leading-none tabular-nums">
                          {entry.points}
                        </div>
                        <div
                          className={cn(
                            "text-[11px] font-bold mt-0.5 tabular-nums",
                            gap === 0 ? "text-emerald-400" : "text-rose-400"
                          )}
                        >
                          {gapText}
                        </div>
                      </div>
                    </div>

                    {/* Glowing Chase Progress Bar */}
                    <div className="pl-1.5 sm:pl-2 relative z-10 flex items-center gap-2">
                      <div className="h-1.5 flex-1 rounded-full bg-white/[0.07] overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-500",
                            isSecond
                              ? "bg-gradient-to-r from-blue-500 via-cyan-400 to-sky-200 shadow-[0_0_10px_rgba(34,211,238,0.6)]"
                              : "bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-200 shadow-[0_0_10px_rgba(251,191,36,0.6)]"
                          )}
                          style={{ width: `${chasePct}%` }}
                        />
                      </div>
                      <span
                        className={cn(
                          "text-[10px] sm:text-[11px] font-mono font-bold tabular-nums shrink-0",
                          entry.goalDifference > 0
                            ? "text-emerald-400"
                            : entry.goalDifference < 0
                            ? "text-rose-400/90"
                            : "text-slate-400"
                        )}
                      >
                        SG {formatGd(entry.goalDifference)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

BroadcastPodium.displayName = 'BroadcastPodium';
