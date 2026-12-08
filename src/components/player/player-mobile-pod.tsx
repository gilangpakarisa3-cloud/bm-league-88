'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Crown, Sparkles, Trophy, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Player, Team, WithId, SeasonRecord } from "@/lib/types";
import type { PlayerTierConfig } from "./player-holo-card";

interface PlayerMobilePodProps {
  player: any;
  team: WithId<Team> | null | undefined;
  tier: PlayerTierConfig;
  wonSeasons: SeasonRecord[];
  isAdmin: boolean;
  onEdit: (player: WithId<Player>) => void;
  onDelete: (player: WithId<Player>) => void;
}

export const PlayerMobilePod = ({
  player,
  team,
  tier,
  wonSeasons,
  isAdmin,
  onEdit,
  onDelete
}: PlayerMobilePodProps) => {
  const playerRank = player.rank ?? player.ovrRank;
  const isPodium1 = playerRank === 1;
  const isPodium2 = playerRank === 2;
  const isPodium3 = playerRank === 3;
  const isTopPodium = playerRank !== null && playerRank <= 3;
  const isLegendTier = tier.id === 'LEGEND' || (playerRank !== null && playerRank <= 4);
  const winPercent = player.winRate || 0;

  const played = player.overallPlayed || 0;
  const wins = player.overallWin || 0;
  const draws = player.overallDraw || 0;
  const losses = player.overallLoss || 0;
  const goalsFor = player.overallGoalsFor || 0;
  const goalsAgainst = player.overallGoalsAgainst || 0;
  const gd = goalsFor - goalsAgainst;
  const mmrValue = player.mmrRating || player.mmr || 800;
  const peakMmrValue = player.peakMmrRating || mmrValue;

  const mmrColorClass = tier.color.includes('yellow')
    ? "text-yellow-400"
    : tier.color.includes('primary')
      ? "text-primary"
      : tier.color.includes('accent')
        ? "text-accent"
        : "text-white/90";

  const wrStrokeClass = winPercent >= 60
    ? "stroke-primary"
    : winPercent >= 45
      ? "stroke-accent"
      : "stroke-white/50";

  const wrTextClass = winPercent >= 60
    ? "text-primary"
    : winPercent >= 45
      ? "text-accent"
      : "text-white/75";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border transition-all duration-300 backdrop-blur-xl shadow-lg font-body",
        isPodium1
          ? "bg-gradient-to-br from-yellow-500/[0.12] via-black/90 to-[#091324] border-yellow-400/50 shadow-[0_0_25px_rgba(250,204,21,0.14)]"
          : isPodium2
            ? "bg-gradient-to-br from-slate-300/[0.1] via-black/90 to-[#091324] border-slate-300/40 shadow-[0_0_20px_rgba(203,213,225,0.1)]"
            : isPodium3
              ? "bg-gradient-to-br from-amber-600/[0.1] via-black/90 to-[#091324] border-amber-500/40 shadow-[0_0_20px_rgba(217,119,6,0.1)]"
              : "bg-gradient-to-br from-white/[0.04] via-black/90 to-[#091324] border-white/10 hover:border-white/20"
      )}
    >
      {/* Top Laser Strip */}
      <div
        className={cn(
          "absolute top-0 left-0 right-0 h-[2px]",
          isPodium1
            ? "bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 shadow-[0_0_12px_rgba(250,204,21,0.8)]"
            : isPodium2
              ? "bg-gradient-to-r from-slate-300 via-white to-slate-400 shadow-[0_0_12px_rgba(203,213,225,0.8)]"
              : isPodium3
                ? "bg-gradient-to-r from-amber-500 via-orange-400 to-amber-600 shadow-[0_0_12px_rgba(217,119,6,0.8)]"
                : "bg-gradient-to-r from-transparent via-white/20 to-transparent"
        )}
      />

      {/* Main Upper Telemetry Blade */}
      <div className="p-3.5 pt-4 flex items-center justify-between gap-2.5">
        {/* Left: Rank + Avatar + Identity */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="shrink-0">
            {player.isCalibrated && playerRank ? (
              <div
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center font-headline font-bold text-xs tracking-wider shadow-md tabular-nums",
                  isPodium1
                    ? "bg-gradient-to-br from-yellow-300 via-yellow-400 to-amber-500 text-black shadow-[0_0_14px_rgba(250,204,21,0.5)]"
                    : isPodium2
                      ? "bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400 text-black shadow-[0_0_10px_rgba(203,213,225,0.45)]"
                      : isPodium3
                        ? "bg-gradient-to-br from-amber-500 via-amber-600 to-amber-700 text-white shadow-[0_0_10px_rgba(217,119,6,0.45)]"
                        : "bg-white/10 text-white/80 border border-white/15"
                )}
              >
                {isPodium1 ? <Crown className="w-4 h-4 fill-black" /> : `#${playerRank}`}
              </div>
            ) : (
              <div className="w-8 h-8 rounded-xl flex items-center justify-center font-headline font-bold text-xs bg-slate-500/15 text-slate-400 border border-slate-500/20">
                -
              </div>
            )}
          </div>

          <div className="relative shrink-0">
            <Avatar
              className={cn(
                "h-10 w-10 rounded-xl border shadow-md",
                isTopPodium && player.isCalibrated
                  ? "border-primary/60 shadow-[0_0_12px_rgba(204,253,1,0.25)]"
                  : "border-white/15"
              )}
            >
              <AvatarImage src={team?.logoUrl} alt={player.name} className="object-cover" />
              <AvatarFallback className="bg-black/90 text-xs font-bold text-white">
                {player.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            {isTopPodium && player.isCalibrated && (
              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-primary flex items-center justify-center shadow-[0_0_8px_rgba(204,253,1,0.9)]">
                <Sparkles className="w-2 h-2 text-black" />
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "uppercase tracking-wide truncate drop-shadow-sm text-sm text-white",
                  isLegendTier ? "font-ti font-bold" : "font-body font-bold"
                )}
              >
                {player.name}
              </span>
              {wonSeasons.length >= 2 && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-ti font-semibold tracking-tight shrink-0 border border-amber-400/40">
                  DYNASTY
                </span>
              )}
            </div>
            <div className="text-[11px] font-body font-semibold uppercase tracking-[0.1em] text-white/50 truncate mt-0.5">
              {team?.name || 'Free Agent'}
            </div>
          </div>
        </div>

        {/* Right: MMR Value + Radial Win-Rate Gauge */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="text-right">
            {player.isCalibrated ? (
              <>
                <div className={cn("text-xl font-headline font-black leading-none tabular-nums tracking-tight", mmrColorClass)}>
                  {mmrValue}
                </div>
                <div className="text-[10px] font-mono font-bold text-white/45 mt-1 tabular-nums">
                  PEAK {peakMmrValue}
                </div>
              </>
            ) : (
              <>
                <div className="text-sm font-headline font-black text-slate-400 leading-none tracking-wider">
                  N/C
                </div>
                <div className="text-[10px] font-mono text-white/35 mt-1">
                  UNRANKED
                </div>
              </>
            )}
          </div>

          {/* Radial Win-Rate Gauge SVG */}
          <div className="relative w-10 h-10 shrink-0 flex items-center justify-center" title={`Win Rate: ${winPercent.toFixed(1)}%`}>
            <svg className="w-full h-full -rotate-90 drop-shadow-[0_0_6px_rgba(204,253,1,0.25)]" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="3" />
              <circle
                cx="18"
                cy="18"
                r="15"
                pathLength={100}
                fill="none"
                className={cn("transition-all duration-700", wrStrokeClass)}
                strokeWidth="3"
                strokeDasharray={`${Math.min(100, winPercent)} 100`}
                strokeLinecap="round"
              />
            </svg>
            <span className={cn("absolute text-[10px] font-mono font-black tabular-nums", wrTextClass)}>
              {Math.round(winPercent)}%
            </span>
          </div>
        </div>
      </div>

      {/* Unified Bottom Cockpit Telemetry Strip */}
      <div className="grid grid-cols-5 divide-x divide-white/10 border-t border-white/10 bg-white/[0.025] text-center py-2">
        <div className="px-1">
          <div className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-wider">MATCH</div>
          <div className="text-xs font-headline font-bold text-white tabular-nums mt-0.5">{played}</div>
        </div>
        <div className="px-1">
          <div className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-wider">W-D-L</div>
          <div className="text-[11px] font-headline font-bold tabular-nums mt-0.5 whitespace-nowrap">
            <span className="text-emerald-400">{wins}</span>
            <span className="text-white/25">-</span>
            <span className="text-amber-300">{draws}</span>
            <span className="text-white/25">-</span>
            <span className="text-rose-400">{losses}</span>
          </div>
        </div>
        <div className="px-1">
          <div className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-wider">GOL</div>
          <div className="text-xs font-headline font-bold text-primary tabular-nums mt-0.5">{goalsFor}</div>
        </div>
        <div className="px-1">
          <div className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-wider">SG</div>
          <div
            className={cn(
              "text-xs font-headline font-bold tabular-nums mt-0.5",
              gd > 0 ? "text-sky-300" : gd < 0 ? "text-rose-400" : "text-white/50"
            )}
          >
            {gd > 0 ? `+${gd}` : gd}
          </div>
        </div>
        <div className="px-1">
          <div className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-wider">TROFI</div>
          <div className="text-xs font-headline font-bold tabular-nums mt-0.5 flex items-center justify-center gap-0.5">
            {wonSeasons.length > 0 ? (
              <span className="text-yellow-400 inline-flex items-center gap-0.5">
                <Trophy className="w-3 h-3 fill-yellow-400/20" />
                {wonSeasons.length}x
              </span>
            ) : (
              <span className="text-white/30">—</span>
            )}
          </div>
        </div>
      </div>

      {/* Admin Action Buttons */}
      {isAdmin && (
        <div className="px-3.5 py-2 border-t border-white/10 bg-black/40 flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(player)}
            className="h-8 px-3 text-[10px] font-body font-semibold uppercase tracking-wider text-white/80 hover:text-primary hover:bg-primary/10 rounded-xl border border-white/10"
          >
            <Pencil className="w-3 h-3 mr-1.5" />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(player)}
            className="h-8 px-3 text-[10px] font-body font-semibold uppercase tracking-wider text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl border border-rose-500/20"
          >
            <Trash2 className="w-3 h-3 mr-1.5" />
            Hapus
          </Button>
        </div>
      )}
    </div>
  );
};
