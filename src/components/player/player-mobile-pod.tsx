'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
  const gpg = played > 0 ? (goalsFor / played).toFixed(2) : '0.00';
  const careerPoints = (wins * 3) + draws;

  // Stacked win rate bar percentages
  const winBarPercent = played > 0 ? (wins / played) * 100 : 0;
  const drawBarPercent = played > 0 ? (draws / played) * 100 : 0;
  const lossBarPercent = played > 0 ? (losses / played) * 100 : 0;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border transition-all duration-300 p-4 backdrop-blur-xl shadow-lg font-body",
        isPodium1 ? "bg-gradient-to-br from-yellow-500/[0.12] via-black/80 to-[#0A192F]/90 border-yellow-400/50 shadow-[0_0_25px_rgba(250,204,21,0.15)]" :
          isPodium2 ? "bg-gradient-to-br from-slate-300/[0.1] via-black/80 to-[#0A192F]/90 border-slate-300/40 shadow-[0_0_20px_rgba(203,213,225,0.12)]" :
            isPodium3 ? "bg-gradient-to-br from-amber-600/[0.1] via-black/80 to-[#0A192F]/90 border-amber-500/40 shadow-[0_0_20px_rgba(217,119,6,0.12)]" :
              "bg-gradient-to-br from-white/[0.04] via-black/85 to-[#0A192F]/80 border-white/10 hover:border-white/20"
      )}
    >
      {/* Futuristic Top Glowing Laser Strip */}
      <div className={cn(
        "absolute top-0 left-0 right-0 h-1",
        isPodium1 ? "bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 shadow-[0_0_12px_rgba(250,204,21,0.8)]" :
          isPodium2 ? "bg-gradient-to-r from-slate-300 via-white to-slate-400 shadow-[0_0_12px_rgba(203,213,225,0.8)]" :
            isPodium3 ? "bg-gradient-to-r from-amber-500 via-orange-400 to-amber-600 shadow-[0_0_12px_rgba(217,119,6,0.8)]" :
              "bg-gradient-to-r from-transparent via-white/20 to-transparent"
      )} />

      {/* Header Row: Rank Badge + Athlete Info + MMR Pod */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0">
            {player.isCalibrated && playerRank ? (
              <div className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center font-headline font-bold text-xs tracking-wider shadow-md tabular-nums",
                isPodium1 ? "bg-gradient-to-br from-yellow-300 via-yellow-400 to-amber-500 text-black shadow-[0_0_15px_rgba(250,204,21,0.6)]" :
                  isPodium2 ? "bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400 text-black shadow-[0_0_12px_rgba(203,213,225,0.5)]" :
                    isPodium3 ? "bg-gradient-to-br from-amber-500 via-amber-600 to-amber-700 text-white shadow-[0_0_12px_rgba(217,119,6,0.5)]" :
                      "bg-white/10 text-white/80 border border-white/15"
              )}>
                {isPodium1 ? <Crown className="w-4 h-4 fill-black" /> : `#${playerRank}`}
              </div>
            ) : (
              <div className="w-9 h-9 rounded-xl flex items-center justify-center font-headline font-bold text-xs bg-slate-500/15 text-slate-400 border border-slate-500/20">
                -
              </div>
            )}
          </div>

          <div className="relative shrink-0">
            <Avatar className={cn(
              "h-11 w-11 rounded-2xl border-2 shadow-md",
              isTopPodium && player.isCalibrated ? "border-primary/60 shadow-[0_0_15px_rgba(204,253,1,0.3)]" : "border-white/15"
            )}>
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
              <span className={cn(
                "uppercase tracking-wide truncate drop-shadow-sm text-sm text-white",
                isLegendTier ? "font-ti font-bold" : "font-body font-bold"
              )}>
                {player.name}
              </span>
                {wonSeasons.length >= 2 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-ti font-semibold tracking-tight shrink-0 border border-amber-400/40">
                  DYNASTY
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] font-body font-semibold uppercase tracking-[0.12em] text-white/55 truncate">
                {team?.name || 'Free Agent'}
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0 flex flex-col items-end">
          {player.isCalibrated ? (
            <div className={cn(
              "px-3 py-1.5 rounded-xl bg-black/80 border font-headline font-bold tabular-nums text-base tracking-wider flex items-baseline gap-1 shadow-inner",
              tier.color.includes('yellow') ? "border-yellow-400/50 text-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.25)]" :
                tier.color.includes('primary') ? "border-primary/50 text-primary shadow-[0_0_15px_rgba(204,253,1,0.25)]" :
                  tier.color.includes('accent') ? "border-accent/50 text-accent shadow-[0_0_15px_rgba(100,255,218,0.25)]" :
                    "border-white/15 text-white/80"
            )}>
              <span>{player.mmrRating || player.mmr || 800}</span>
              <span className="text-[10px] font-body font-semibold opacity-70 not-italic tracking-normal">MMR</span>
            </div>
          ) : (
            <div className="px-2.5 py-1 rounded-xl bg-black/60 border border-slate-500/25 font-bold text-[10px] uppercase text-slate-400 tracking-wider font-body">
              N/C
            </div>
          )}
          <div className="mt-1">
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] font-body font-bold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full border whitespace-nowrap",
                tier.bgPill
              )}
            >
              {tier.title}
            </Badge>
          </div>
        </div>
      </div>

      {/* Telemetry Stats Grid: Played, Win, Draw, Loss, Goals, GD */}
      <div className="grid grid-cols-6 gap-1 mt-3 pt-3 border-t border-white/10 text-center">
        <div className="bg-white/[0.03] border border-white/5 rounded-xl p-1.5">
          <span className="block text-[10px] font-body font-semibold text-white/45 uppercase tracking-wider">MAIN</span>
          <span className="font-headline font-bold text-xs text-white tabular-nums tracking-wider">{played}</span>
        </div>
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-1.5">
          <span className="block text-[10px] font-body font-semibold text-emerald-400/80 uppercase tracking-wider">W</span>
          <span className="font-headline font-bold text-xs text-emerald-400 tabular-nums tracking-wider">{wins}</span>
        </div>
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-1.5">
          <span className="block text-[10px] font-body font-semibold text-yellow-400/80 uppercase tracking-wider">D</span>
          <span className="font-headline font-bold text-xs text-yellow-400 tabular-nums tracking-wider">{draws}</span>
        </div>
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-1.5">
          <span className="block text-[10px] font-body font-semibold text-rose-400/80 uppercase tracking-wider">L</span>
          <span className="font-headline font-bold text-xs text-rose-400 tabular-nums tracking-wider">{losses}</span>
        </div>
        <div className="bg-primary/10 border border-primary/25 rounded-xl p-1.5">
          <span className="block text-[10px] font-body font-semibold text-primary/80 uppercase tracking-wider">GOL</span>
          <span className="font-headline font-bold text-xs text-primary tabular-nums tracking-wider">{goalsFor}</span>
        </div>
        <div className="bg-sky-500/10 border border-sky-500/20 rounded-xl p-1.5">
          <span className="block text-[10px] font-body font-semibold text-sky-400/80 uppercase tracking-wider">SG</span>
          <span className={cn(
            "font-headline font-bold text-xs tabular-nums tracking-wider",
            gd > 0 ? "text-sky-300" : gd < 0 ? "text-rose-400" : "text-white/60"
          )}>
            {gd > 0 ? `+${gd}` : gd}
          </span>
        </div>
      </div>

      {/* Win Rate Stacked Bar & Career Points Pod */}
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-headline font-bold tabular-nums tracking-wider">
            <span className="text-white/50 uppercase font-body text-[10px]">
              WIN RATE {player.legacyOvrRating ? `• OVR ${player.legacyOvrRating.toFixed(0)}` : ''}
            </span>
            <span className={cn(
              winPercent >= 60 ? "text-primary" :
                winPercent >= 45 ? "text-accent" : "text-white/75"
            )}>
              {winPercent.toFixed(1)}% ({gpg}/g)
            </span>
          </div>
          <div className="h-2 w-full bg-black/80 border border-white/10 rounded-full overflow-hidden flex p-[0.5px]">
            <div style={{ width: `${winBarPercent}%` }} className="bg-emerald-400 h-full rounded-l-full" title={`Menang: ${wins}`} />
            <div style={{ width: `${drawBarPercent}%` }} className="bg-amber-400 h-full" title={`Seri: ${draws}`} />
            <div style={{ width: `${lossBarPercent}%` }} className="bg-rose-500/80 h-full rounded-r-full" title={`Kalah: ${losses}`} />
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-1.5">
          <div className="inline-flex items-center justify-center min-w-[70px] h-8 px-2.5 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 font-headline font-bold text-xs shadow-inner tabular-nums tracking-wider whitespace-nowrap">
            <span>{careerPoints}</span>
            <span className="ml-1 text-[10px] font-body font-bold opacity-80 tracking-normal">PTS</span>
          </div>
          {wonSeasons.length > 0 ? (
            <div className="inline-flex items-center gap-1 h-8 bg-yellow-400/15 border border-yellow-400/40 text-yellow-400 px-2.5 rounded-xl shadow-[0_0_10px_rgba(250,204,21,0.2)] font-ti font-semibold text-[10px] whitespace-nowrap">
              <Trophy className="w-3.5 h-3.5 fill-yellow-400/20" />
              <span>{wonSeasons.length}x</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Legacy OVR & Peak MMR Footer Strip */}
      <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-body text-white/45 uppercase tracking-wider">
        <span>PEAK MMR: <strong className="text-white font-headline font-bold tabular-nums tracking-wider">{player.peakMmrRating || player.mmrRating || player.mmr || 800}</strong></span>
        <span>GOL RATIO: <strong className="text-emerald-400 font-headline font-bold tabular-nums tracking-wider">{gpg} / GAME</strong></span>
      </div>

      {/* Admin Action Buttons */}
      {isAdmin && (
        <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(player)}
            className="h-9 px-3.5 text-[10px] font-body font-semibold uppercase tracking-wider text-white/80 hover:text-primary hover:bg-primary/10 rounded-xl border border-white/10"
          >
            <Pencil className="w-3.5 h-3.5 mr-1.5" />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(player)}
            className="h-9 px-3.5 text-[10px] font-body font-semibold uppercase tracking-wider text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl border border-rose-500/20"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            Hapus
          </Button>
        </div>
      )}
    </div>
  );
};
