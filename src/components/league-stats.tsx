'use client';

import * as React from 'react';
import { useMemo, useState, useEffect } from 'react';
import type { LeagueEntry, Player, Team, WithId, Season, Match } from '@/lib/types';
import { Card } from './ui/card';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import {
  ShieldCheck,
  ShieldAlert,
  Handshake,
  Flame,
  Target,
  Zap,
  Radio,
  Gauge,
  Trophy,
  Activity,
  TrendingUp,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '@/context/language-context';
import { cn } from '@/lib/utils';
import { resolveLogo } from '@/lib/logo-utils';
import { triggerHaptic } from '@/lib/haptics';
import {
  enrichPlayersWithMmrData,
  calculateMmrDelta,
  type PlayerWithMmr,
} from '@/lib/mmr';

// Preserve existing exports for backwards compatibility across the codebase
export { StatCard, StatCardSkeleton } from './stats/stat-card';
export type { StatVariant, VariantConfig } from './stats/stat-card';

export interface LeagueStatsProps {
  tableData: (WithId<LeagueEntry> & {
    player?: WithId<Player>;
    team?: WithId<Team>;
    logoUrl?: string;
    [key: string]: any;
  })[];
  matches?: WithId<Match>[];
  allPlayers?: WithId<Player>[];
  teamsById?: Record<string, WithId<Team>>;
  isLoading?: boolean;
  seasonType?: Season['type'];
  isSeasonCoop?: boolean;
}

interface EnrichedInsightPlayer {
  id: string;
  playerId: string;
  playerName: string;
  teamId?: string;
  teamName?: string;
  teamLogoUrl?: string;
  logoUrl?: string;
  team?: WithId<Team>;
  player?: WithId<Player>;
  rank?: number;
  played: number;
  win: number;
  draw: number;
  loss: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  playoffMatchesCount: number;
  seasonMmrGain: number;
  currentMmr: number | null;
  pointsBehind?: number;
}

interface EditorialRecordItem {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  players: EnrichedInsightPlayer[];
  displayValue: string;
  unit: string;
  accentHex: string;
  intensity: number;
  metricFocus: 'win' | 'attack' | 'mmr' | 'gd' | 'defense' | 'draw' | 'breach' | 'unbeaten' | 'contender';
}

function EditorialListSkeleton() {
  return (
    <div className="space-y-3.5 animate-pulse">
      {/* Dynamic Island Skeleton */}
      <div className="h-10 w-full max-w-md mx-auto rounded-full bg-white/[0.06] border border-white/10" />

      {/* Editorial List Container Skeleton */}
      <div className="rounded-[1.75rem] bg-[#0D111A]/90 border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
        <div className="px-5 py-3 flex items-center justify-between">
          <div className="h-4 w-28 bg-white/10 rounded-md" />
          <div className="h-3.5 w-24 bg-white/[0.06] rounded-md" />
        </div>
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-white/10 shrink-0" />
              <div className="space-y-1.5 flex-1 max-w-[180px]">
                <div className="h-3 w-24 bg-white/[0.07] rounded" />
                <div className="h-4 w-32 bg-white/10 rounded" />
              </div>
            </div>
            <div className="h-6 w-16 bg-white/10 rounded-lg shrink-0" />
          </div>
        ))}
      </div>

      {/* Inspector Drawer Skeleton */}
      <div className="h-36 rounded-[1.75rem] bg-[#0D111A]/80 border border-white/[0.08] p-5 space-y-3">
        <div className="h-4 w-40 bg-white/10 rounded" />
        <div className="h-16 w-full bg-white/[0.05] rounded-2xl" />
      </div>
    </div>
  );
}

export function LeagueStats({
  tableData,
  matches,
  allPlayers,
  teamsById,
  isLoading,
  seasonType,
  isSeasonCoop,
}: LeagueStatsProps) {
  const { t, language } = useLanguage();
  const isId = language === 'id';

  const isCoop = Boolean(
    isSeasonCoop || seasonType === 'Co-Op' || seasonType === 'Co-Op Hybrid'
  );

  const { records, hasCompletedPlayoffs, highlightStats } = useMemo(() => {
    if (!tableData || tableData.length === 0) {
      return {
        records: [] as EditorialRecordItem[],
        hasCompletedPlayoffs: false,
        highlightStats: {
          topWinPlayer: null as EnrichedInsightPlayer | null,
          topMmrPlayer: null as EnrichedInsightPlayer | null,
          topGoalPlayer: null as EnrichedInsightPlayer | null,
        },
      };
    }

    const allCompletedMatches = (matches || []).filter((m) => m.isCompleted);
    const completedPlayoffMatches = allCompletedMatches.filter(
      (m) => m.round && m.round !== 'Group'
    );
    const hasPlayoffs = completedPlayoffMatches.length > 0;

    // Prepare MMR lookup map for 1v1 formats (consistent with PlayerPerformanceDialog)
    const seasonDivisionMap: Record<string, 'div-1' | 'div-2'> = {};
    tableData.forEach((entry) => {
      if (entry.playerId && (entry.division === 'div-1' || entry.division === 'div-2')) {
        seasonDivisionMap[entry.playerId] = entry.division;
      }
    });

    let rankedById: Record<string, PlayerWithMmr> = {};
    if (!isCoop) {
      const fallbackPlayers = tableData
        .map((e) => e.player)
        .filter((p): p is WithId<Player> => Boolean(p));
      const sourcePlayers =
        allPlayers && allPlayers.length > 0 ? allPlayers : fallbackPlayers;

      const masterRanked = enrichPlayersWithMmrData(
        sourcePlayers,
        null,
        seasonDivisionMap
      );
      rankedById = masterRanked.reduce((acc, p) => {
        acc[p.id] = p;
        return acc;
      }, {} as Record<string, PlayerWithMmr>);
    }

    // Build cumulative table (Group/League + Playoff + Net Season MMR Gain)
    const cumulativeTable: EnrichedInsightPlayer[] = tableData.map((entry) => {
      const pId = isCoop ? entry.id : entry.playerId || entry.id;

      const pPlayoffMatches = completedPlayoffMatches.filter(
        (m) => m.player1Id === pId || m.player2Id === pId
      );

      let playoffPlayed = 0;
      let playoffWin = 0;
      let playoffDraw = 0;
      let playoffLoss = 0;
      let playoffGoalsFor = 0;
      let playoffGoalsAgainst = 0;

      pPlayoffMatches.forEach((m) => {
        const isP1 = m.player1Id === pId;
        const isBo3 = Boolean(m.round && m.round !== 'Group');

        let s1 = 0;
        let s2 = 0;
        if (
          isBo3 &&
          ((m.player1Wins !== null && m.player1Wins !== undefined) ||
            (m.player2Wins !== null && m.player2Wins !== undefined))
        ) {
          s1 = m.player1Wins ?? 0;
          s2 = m.player2Wins ?? 0;
        } else {
          s1 = m.player1Score ?? 0;
          s2 = m.player2Score ?? 0;
        }

        const myScore = isP1 ? s1 : s2;
        const oppScore = isP1 ? s2 : s1;

        playoffPlayed++;
        if (myScore > oppScore) playoffWin++;
        else if (myScore < oppScore) playoffLoss++;
        else playoffDraw++;

        const myGf = isP1 ? (m.player1Score ?? 0) : (m.player2Score ?? 0);
        const myGa = isP1 ? (m.player2Score ?? 0) : (m.player1Score ?? 0);
        playoffGoalsFor += myGf;
        playoffGoalsAgainst += myGa;
      });

      // Net Season MMR Gain Calculation (Active for Single, Single Hybrid, Hybrid)
      let seasonMmrGain = 0;
      let currentMmr: number | null = null;

      if (!isCoop) {
        const m1 = rankedById[pId];
        const effectiveDiv =
          entry.division || seasonDivisionMap[pId] || m1?.division || 'div-1';
        const resolvedCurrentMmr =
          m1?.mmrRating ??
          (typeof entry.player?.mmr === 'number' && entry.player.mmr !== 700
            ? entry.player.mmr
            : effectiveDiv === 'div-2'
            ? 600
            : 800);

        currentMmr = Math.round(resolvedCurrentMmr);

        const pCompletedMatches = allCompletedMatches
          .filter((m) => m.player1Id === pId || m.player2Id === pId)
          .sort((a, b) => {
            const timeA = a.matchDate?.toMillis ? a.matchDate.toMillis() : 0;
            const timeB = b.matchDate?.toMillis ? b.matchDate.toMillis() : 0;
            return timeA - timeB;
          });

        seasonMmrGain = Math.round(
          pCompletedMatches.reduce((sum, m) => {
            const isPlayer1 = m.player1Id === pId;
            const opponentId = isPlayer1 ? m.player2Id : m.player1Id;

            let delta: number | null = null;
            if (isPlayer1 && typeof m.player1MmrDelta === 'number') {
              delta = m.player1MmrDelta;
            } else if (!isPlayer1 && typeof m.player2MmrDelta === 'number') {
              delta = m.player2MmrDelta;
            }

            if (
              delta === null &&
              opponentId &&
              opponentId !== 'TBD' &&
              !opponentId.includes('TBD')
            ) {
              const opp = rankedById[opponentId];
              const oppDiv =
                opp?.division || seasonDivisionMap[opponentId] || 'div-1';
              const oppMmr =
                opp?.mmrRating ?? (oppDiv === 'div-2' ? 600 : 800);
              const isBo3 =
                Boolean(m.round && m.round !== 'Group') &&
                ((m.player1Wins !== null && m.player1Wins !== undefined) ||
                  (m.player2Wins !== null && m.player2Wins !== undefined));
              const s1 = isBo3 ? (m.player1Wins ?? 0) : (m.player1Score ?? 0);
              const s2 = isBo3 ? (m.player2Wins ?? 0) : (m.player2Score ?? 0);
              const playerResult = isPlayer1 ? s1 : s2;
              const opponentResult = isPlayer1 ? s2 : s1;

              let res: 'W' | 'L' | 'D' = 'D';
              if (playerResult > opponentResult) res = 'W';
              else if (playerResult < opponentResult) res = 'L';

              delta = calculateMmrDelta(resolvedCurrentMmr, oppMmr, res).delta1;
            }

            return sum + (delta ?? 0);
          }, 0)
        );
      }

      const totalPlayed = (entry.played || 0) + playoffPlayed;
      const totalWin = (entry.win || 0) + playoffWin;
      const totalDraw = (entry.draw || 0) + playoffDraw;
      const totalLoss = (entry.loss || 0) + playoffLoss;
      const totalGoalsFor = (entry.goalsFor || 0) + playoffGoalsFor;
      const totalGoalsAgainst = (entry.goalsAgainst || 0) + playoffGoalsAgainst;
      const totalGoalDifference = totalGoalsFor - totalGoalsAgainst;

      return {
        ...entry,
        playerId: pId,
        played: totalPlayed,
        win: totalWin,
        draw: totalDraw,
        loss: totalLoss,
        goalsFor: totalGoalsFor,
        goalsAgainst: totalGoalsAgainst,
        goalDifference: totalGoalDifference,
        points: entry.points || 0,
        playoffMatchesCount: playoffPlayed,
        seasonMmrGain,
        currentMmr,
      };
    });

    const playersWhoPlayed = cumulativeTable.filter((p) => p.played > 0);
    if (playersWhoPlayed.length === 0) {
      return {
        records: [] as EditorialRecordItem[],
        hasCompletedPlayoffs: hasPlayoffs,
        highlightStats: {
          topWinPlayer: null,
          topMmrPlayer: null,
          topGoalPlayer: null,
        },
      };
    }

    const clamp = (val: number, min = 35, max = 100) =>
      Math.max(min, Math.min(max, Math.round(val)));

    const maxWins = Math.max(...playersWhoPlayed.map((p) => p.win));
    const mostWins =
      maxWins > 0 ? playersWhoPlayed.filter((p) => p.win === maxWins) : [];

    const unbeaten = playersWhoPlayed.filter(
      (p) => p.loss === 0 && p.played > 0
    );

    let bestAttacker: EnrichedInsightPlayer[] = [];
    let bestMmrGainer: EnrichedInsightPlayer[] = [];
    let bestDefense: EnrichedInsightPlayer[] = [];
    let bestGD: EnrichedInsightPlayer[] = [];
    let worstDefender: EnrichedInsightPlayer[] = [];
    let kingOfDraws: EnrichedInsightPlayer[] = [];
    let championshipContenders: EnrichedInsightPlayer[] = [];
    const leaderPoints = tableData.length > 0 ? tableData[0].points || 0 : 0;

    if (!isCoop) {
      const maxMmrGain = Math.max(
        ...playersWhoPlayed.map((p) => p.seasonMmrGain || 0)
      );
      if (maxMmrGain > 0) {
        bestMmrGainer = playersWhoPlayed.filter(
          (p) => p.seasonMmrGain === maxMmrGain
        );
      }
    }

    if (seasonType !== 'Co-Op') {
      const maxGoalsFor = Math.max(
        ...playersWhoPlayed.map((p) => p.goalsFor || 0)
      );
      if (maxGoalsFor > 0) {
        bestAttacker = playersWhoPlayed.filter(
          (p) => p.goalsFor === maxGoalsFor
        );
      }

      const maxGoalDiff = Math.max(
        ...playersWhoPlayed.map((p) => p.goalDifference || 0)
      );
      if (maxGoalDiff > 0) {
        bestGD = playersWhoPlayed.filter(
          (p) => p.goalDifference === maxGoalDiff
        );
      }

      const qualifiedForDefense = playersWhoPlayed.filter((p) => p.played >= 3);
      if (qualifiedForDefense.length > 0) {
        const minGoalsAgainst = Math.min(
          ...qualifiedForDefense.map((p) => p.goalsAgainst || 0)
        );
        bestDefense = qualifiedForDefense.filter(
          (p) => p.goalsAgainst === minGoalsAgainst
        );
      }

      const maxGoalsAgainst = Math.max(
        ...playersWhoPlayed.map((p) => p.goalsAgainst || 0)
      );
      if (maxGoalsAgainst > 0) {
        worstDefender = playersWhoPlayed.filter(
          (p) => p.goalsAgainst === maxGoalsAgainst
        );
      }

      const maxDraws = Math.max(...playersWhoPlayed.map((p) => p.draw || 0));
      if (maxDraws > 0) {
        kingOfDraws = playersWhoPlayed.filter((p) => p.draw === maxDraws);
      }

      if (seasonType === 'Single') {
        championshipContenders = cumulativeTable
          .filter((p) => p.played > 0 && (p.rank === 2 || p.rank === 3))
          .map((p) => ({
            ...p,
            pointsBehind: Math.max(0, leaderPoints - p.points),
          }));
      }
    }

    const builtRecords: EditorialRecordItem[] = [];

    if (mostWins.length > 0) {
      const lead = mostWins[0];
      const wr = lead.played > 0 ? (lead.win / lead.played) * 100 : 70;
      builtRecords.push({
        id: 'mostWins',
        title: t('fun_stats_most_wins'),
        description: t('fun_stats_most_wins_desc'),
        icon: Trophy,
        players: mostWins,
        displayValue: `${lead.win}`,
        unit: 'W',
        accentHex: '#CCFD01',
        intensity: clamp(wr, 42, 100),
        metricFocus: 'win',
      });
    }

    if (bestAttacker.length > 0) {
      const lead = bestAttacker[0];
      const gpm = lead.played > 0 ? lead.goalsFor / lead.played : 2;
      builtRecords.push({
        id: 'bestAttacker',
        title: t('fun_stats_best_attacker'),
        description: t('fun_stats_best_attacker_desc'),
        icon: Target,
        players: bestAttacker,
        displayValue: `${lead.goalsFor}`,
        unit: 'GLS',
        accentHex: '#FBBF24',
        intensity: clamp((gpm / 3.4) * 100, 48, 100),
        metricFocus: 'attack',
      });
    }

    if (bestMmrGainer.length > 0) {
      const lead = bestMmrGainer[0];
      builtRecords.push({
        id: 'bestMmrGainer',
        title: t('fun_stats_best_mmr_gainer'),
        description: t('fun_stats_best_mmr_gainer_desc'),
        icon: TrendingUp,
        players: bestMmrGainer,
        displayValue: `+${lead.seasonMmrGain}`,
        unit: 'MMR',
        accentHex: '#30D158',
        intensity: clamp((lead.seasonMmrGain / 110) * 100, 48, 100),
        metricFocus: 'mmr',
      });
    }

    if (bestGD.length > 0) {
      const lead = bestGD[0];
      const gdPerMatch = lead.played > 0 ? lead.goalDifference / lead.played : 1;
      builtRecords.push({
        id: 'bestGD',
        title: t('fun_stats_best_gd'),
        description: t('fun_stats_best_gd_desc'),
        icon: Gauge,
        players: bestGD,
        displayValue: `+${lead.goalDifference}`,
        unit: 'GD',
        accentHex: '#2DD4BF',
        intensity: clamp((gdPerMatch / 2.4) * 100, 44, 100),
        metricFocus: 'gd',
      });
    }

    if (bestDefense.length > 0) {
      const lead = bestDefense[0];
      const gaPerMatch = lead.played > 0 ? lead.goalsAgainst / lead.played : 1;
      const fortressRatio = Math.max(0.4, 1 - Math.min(gaPerMatch / 3, 0.65));
      builtRecords.push({
        id: 'bestDefense',
        title: t('fun_stats_best_defense'),
        description: t('fun_stats_best_defense_desc'),
        icon: ShieldCheck,
        players: bestDefense,
        displayValue: `${lead.goalsAgainst}`,
        unit: 'GA',
        accentHex: '#38BDF8',
        intensity: clamp(fortressRatio * 100, 45, 100),
        metricFocus: 'defense',
      });
    }

    if (kingOfDraws.length > 0) {
      const lead = kingOfDraws[0];
      const drawShare = lead.played > 0 ? (lead.draw / lead.played) * 135 : 55;
      builtRecords.push({
        id: 'kingOfDraws',
        title: t('fun_stats_king_of_draws'),
        description: t('fun_stats_king_of_draws_desc'),
        icon: Handshake,
        players: kingOfDraws,
        displayValue: `${lead.draw}`,
        unit: 'DRW',
        accentHex: '#C084FC',
        intensity: clamp(drawShare, 40, 95),
        metricFocus: 'draw',
      });
    }

    if (worstDefender.length > 0) {
      const lead = worstDefender[0];
      const gaPerMatch = lead.played > 0 ? lead.goalsAgainst / lead.played : 2;
      builtRecords.push({
        id: 'worstDefender',
        title: t('fun_stats_worst_defense'),
        description: t('fun_stats_worst_defense_desc'),
        icon: ShieldAlert,
        players: worstDefender,
        displayValue: `${lead.goalsAgainst}`,
        unit: 'GA',
        accentHex: '#FB7185',
        intensity: clamp((gaPerMatch / 3.4) * 100, 46, 100),
        metricFocus: 'breach',
      });
    }

    if (unbeaten.length > 0) {
      const lead = unbeaten[0];
      builtRecords.push({
        id: 'unbeaten',
        title: t('fun_stats_unbeaten'),
        description: t('fun_stats_unbeaten_desc'),
        icon: Zap,
        players: unbeaten,
        displayValue: `${lead.played}`,
        unit: 'M',
        accentHex: '#FACC15',
        intensity: 100,
        metricFocus: 'unbeaten',
      });
    }

    if (championshipContenders.length > 0) {
      const lead = championshipContenders[0];
      const gap = lead.pointsBehind ?? 0;
      builtRecords.push({
        id: 'championshipContenders',
        title: t('fun_stats_championship_contender'),
        description: t('fun_stats_championship_contender_desc'),
        icon: Flame,
        players: championshipContenders,
        displayValue: `${lead.points}`,
        unit: 'PTS',
        accentHex: '#FB923C',
        intensity: clamp(95 - gap * 7, 50, 95),
        metricFocus: 'contender',
      });
    }

    return {
      records: builtRecords,
      hasCompletedPlayoffs: hasPlayoffs,
      highlightStats: {
        topWinPlayer: mostWins[0] || null,
        topMmrPlayer: bestMmrGainer[0] || null,
        topGoalPlayer: bestAttacker[0] || null,
      },
    };
  }, [tableData, matches, allPlayers, seasonType, isCoop, t]);

  const [selectedId, setSelectedId] = useState<string>('');

  // Keep selectedId synced to first valid record whenever records list updates
  useEffect(() => {
    if (records.length === 0) return;
    if (!selectedId || !records.some((r) => r.id === selectedId)) {
      setSelectedId(records[0].id);
    }
  }, [records, selectedId]);

  const getPlayerLogo = (player: EnrichedInsightPlayer) => {
    const teamObj =
      player.team ||
      (player.teamId && teamsById ? teamsById[player.teamId] : undefined);
    return resolveLogo(
      teamObj?.logoUrl ||
        player.teamLogoUrl ||
        player.logoUrl ||
        player.player?.teamLogoUrl,
      player.teamId || teamObj?.id,
      player.teamName || player.playerName
    );
  };

  const getPlayerTeamName = (player: EnrichedInsightPlayer) => {
    const teamObj =
      player.team ||
      (player.teamId && teamsById ? teamsById[player.teamId] : undefined);
    return teamObj?.name || player.teamName || 'Independent';
  };

  if (isLoading) {
    return <EditorialListSkeleton />;
  }

  if (records.length === 0) {
    return (
      <Card className="border border-white/10 bg-[#0D111A]/85 backdrop-blur-2xl w-full rounded-[2rem] p-10 sm:p-14 flex flex-col items-center justify-center gap-3 text-center shadow-[0_20px_60px_rgba(0,0,0,0.75)]">
        <div className="p-3.5 rounded-2xl bg-primary/10 border border-primary/20">
          <Radio className="w-7 h-7 text-primary animate-pulse" />
        </div>
        <h3 className="text-sm sm:text-base font-bold tracking-tight text-white">
          {isId ? 'Menunggu Data Pertandingan' : 'Awaiting Match Telemetry'}
        </h3>
        <p className="text-white/45 text-xs max-w-sm leading-relaxed">
          {isId
            ? 'Rekor musim dan analitik performa akan otomatis muncul setelah pertandingan pertama selesai.'
            : 'Season records and live performance analytics will populate once the first match is completed.'}
        </p>
      </Card>
    );
  }

  const activeRecord =
    records.find((r) => r.id === selectedId) || records[0];
  const ActiveIcon = activeRecord.icon;

  const handleSelectRow = (id: string) => {
    triggerHaptic('selection');
    setSelectedId(id);
  };

  const topWinWr =
    highlightStats.topWinPlayer && highlightStats.topWinPlayer.played > 0
      ? Math.round(
          (highlightStats.topWinPlayer.win /
            highlightStats.topWinPlayer.played) *
            100
        )
      : null;

  return (
    <div className="space-y-3.5 sm:space-y-4 min-w-0">
      {/* 1. DYNAMIC ISLAND LIVE PILL */}
      <div className="w-full flex justify-center">
        <div
          className={cn(
            'w-full sm:w-auto sm:min-w-[360px] max-w-full px-3.5 sm:px-4 py-2 rounded-full',
            'bg-black/90 backdrop-blur-2xl border border-white/[0.14]',
            'shadow-[0_14px_35px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)]',
            'flex items-center justify-between gap-2.5 sm:gap-4 transition-all duration-300'
          )}
        >
          {/* Left Pulse & Top Pace */}
          <button
            type="button"
            onClick={() =>
              handleSelectRow(
                highlightStats.topWinPlayer ? 'mostWins' : records[0].id
              )
            }
            className="flex items-center gap-2.5 min-w-0 text-left group focus:outline-none"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#CCFD01] opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#CCFD01] shadow-[0_0_8px_#CCFD01]" />
            </span>

            {highlightStats.topWinPlayer ? (
              <span className="text-xs text-white/80 truncate">
                <span className="text-white/45 font-medium">Top Pace: </span>
                <strong className="font-bold text-white group-hover:text-[#CCFD01] transition-colors">
                  {highlightStats.topWinPlayer.playerName}
                </strong>
                {topWinWr !== null && (
                  <span className="text-white/55 font-mono text-[11px] ml-1">
                    ({topWinWr}% WR)
                  </span>
                )}
              </span>
            ) : (
              <span className="text-xs font-semibold text-white truncate">
                {records[0].title}: {records[0].players[0]?.playerName}
              </span>
            )}
          </button>

          {/* Right Quick Telemetry Pills */}
          <div className="flex items-center gap-1.5 shrink-0">
            {highlightStats.topMmrPlayer && (
              <button
                type="button"
                onClick={() => handleSelectRow('bestMmrGainer')}
                className={cn(
                  'px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums transition-all',
                  'bg-[#30D158]/15 border border-[#30D158]/35 text-[#30D158] hover:bg-[#30D158]/25',
                  activeRecord.id === 'bestMmrGainer' &&
                    'ring-1 ring-[#30D158]/60'
                )}
                title={t('fun_stats_best_mmr_gainer')}
              >
                ▲ +{highlightStats.topMmrPlayer.seasonMmrGain} MMR
              </button>
            )}

            {highlightStats.topGoalPlayer && (
              <button
                type="button"
                onClick={() => handleSelectRow('bestAttacker')}
                className={cn(
                  'px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums transition-all',
                  'bg-amber-400/15 border border-amber-400/30 text-amber-300 hover:bg-amber-400/25',
                  highlightStats.topMmrPlayer ? 'hidden sm:inline-flex' : 'inline-flex',
                  activeRecord.id === 'bestAttacker' &&
                    'ring-1 ring-amber-400/60'
                )}
                title={t('fun_stats_best_attacker')}
              >
                {highlightStats.topGoalPlayer.goalsFor} GLS Peak
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. CUPERTINO EDITORIAL RECORDS LIST CONTAINER */}
      <div
        className={cn(
          'rounded-[1.75rem] bg-[#0D111A]/90 backdrop-blur-2xl border border-white/[0.08]',
          'shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.06)]',
          'overflow-hidden'
        )}
      >
        {/* Editorial List Subheader */}
        <div className="px-4 sm:px-5 py-3 border-b border-white/[0.06] bg-white/[0.015] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs sm:text-[13px] font-semibold tracking-tight text-white/90">
              {isId ? 'Daftar Rekor Musim' : 'Season Records'}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-[10px] font-mono font-semibold text-white/55 tabular-nums">
              {records.length}
            </span>
            {hasCompletedPlayoffs && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/12 border border-primary/25 text-[10px] font-semibold text-primary">
                <Activity className="w-2.5 h-2.5 animate-pulse shrink-0" />
                <span>{isId ? 'Liga + Playoff' : 'League + Playoff'}</span>
              </span>
            )}
          </div>

          <span className="text-[11px] text-white/40 hidden min-[400px]:inline">
            {isId ? 'Ketuk baris untuk inspeksi' : 'Tap row to inspect'}
          </span>
        </div>

        {/* Single-Row High-Efficiency List */}
        <div className="divide-y divide-white/[0.06]">
          {records.map((item) => {
            const Icon = item.icon;
            const isSelected = activeRecord.id === item.id;
            const leadPlayer = item.players[0];
            const leadLogo = getPlayerLogo(leadPlayer);
            const leadClub = getPlayerTeamName(leadPlayer);
            const tiedCount = item.players.length;

            const barHeights = [
              Math.max(25, Math.round(item.intensity * 0.36)),
              Math.max(35, Math.round(item.intensity * 0.56)),
              Math.max(48, Math.round(item.intensity * 0.78)),
              item.intensity,
            ];

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectRow(item.id)}
                aria-pressed={isSelected}
                className={cn(
                  'w-full text-left px-3.5 sm:px-5 py-3 sm:py-3.5 flex items-center justify-between gap-2.5 sm:gap-4 relative transition-all duration-200 focus:outline-none',
                  isSelected
                    ? 'bg-white/[0.065]'
                    : 'hover:bg-white/[0.035] active:bg-white/[0.05]'
                )}
              >
                {/* Left Active Accent Pill */}
                <span
                  className={cn(
                    'absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full transition-opacity duration-200',
                    isSelected ? 'opacity-100' : 'opacity-0'
                  )}
                  style={{
                    backgroundColor: item.accentHex,
                    boxShadow: `0 0 12px ${item.accentHex}`,
                  }}
                />

                {/* Left Identity Cluster: Club Crest + Category + Player */}
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                  <div className="relative shrink-0">
                    <Avatar
                      className={cn(
                        'h-10 w-10 sm:h-11 sm:w-11 rounded-2xl border bg-black/50 transition-transform duration-200',
                        isSelected
                          ? 'border-white/30 scale-[1.03]'
                          : 'border-white/12'
                      )}
                    >
                      <AvatarImage
                        src={leadLogo}
                        alt={leadPlayer.playerName}
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <AvatarFallback className="bg-black/70 text-[11px] font-bold text-white/60 rounded-2xl">
                        {leadPlayer.playerName
                          ? leadPlayer.playerName.slice(0, 2).toUpperCase()
                          : 'P'}
                      </AvatarFallback>
                    </Avatar>

                    {/* Micro Category Icon Chip */}
                    <span
                      className="absolute -bottom-1 -right-1 h-5 w-5 rounded-lg bg-[#0B0F18] border border-white/15 flex items-center justify-center shadow-md"
                      style={{ color: item.accentHex }}
                    >
                      <Icon className="w-2.5 h-2.5" />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] sm:text-xs font-medium text-white/50 truncate">
                        {item.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0 mt-0.5">
                      <span className="text-sm sm:text-[15px] font-bold tracking-tight text-white truncate">
                        {leadPlayer.playerName}
                      </span>
                      {tiedCount > 1 && (
                        <Badge
                          variant="outline"
                          className="px-1.5 py-0 h-4 rounded-md bg-white/[0.07] border-white/15 text-[9.5px] font-mono font-semibold text-white/75 shrink-0"
                        >
                          {tiedCount} TIED
                        </Badge>
                      )}
                    </div>

                    <div className="text-[10.5px] text-white/38 truncate mt-0.5">
                      {tiedCount > 1
                        ? `${leadClub} +${tiedCount - 1} ${isId ? 'lainnya' : 'more'}`
                        : leadClub}
                    </div>
                  </div>
                </div>

                {/* Right Telemetry Cluster: Proportional Spark-Bar + Tabular Value */}
                <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
                  {/* Apple Stocks / Charts Proportional Spark-Bar */}
                  <div
                    className="hidden min-[380px]:flex items-end gap-[3px] h-5 px-1"
                    aria-hidden="true"
                  >
                    {barHeights.map((h, bIdx) => {
                      const isPeak = bIdx === barHeights.length - 1;
                      return (
                        <span
                          key={bIdx}
                          className="w-[3px] rounded-full transition-all duration-300"
                          style={{
                            height: `${Math.round((h / 100) * 20)}px`,
                            backgroundColor: isPeak
                              ? item.accentHex
                              : isSelected
                              ? 'rgba(255,255,255,0.32)'
                              : 'rgba(255,255,255,0.16)',
                            boxShadow:
                              isPeak && isSelected
                                ? `0 0 8px ${item.accentHex}`
                                : undefined,
                          }}
                        />
                      );
                    })}
                  </div>

                  {/* Metric Readout */}
                  <div className="text-right min-w-[62px] sm:min-w-[78px]">
                    <div className="flex items-baseline justify-end gap-1">
                      <span
                        className="text-base sm:text-xl font-bold tracking-tight tabular-nums leading-none"
                        style={{ color: item.accentHex }}
                      >
                        {item.displayValue}
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-semibold uppercase text-white/45 font-mono">
                        {item.unit}
                      </span>
                    </div>
                  </div>

                  <ChevronRight
                    className={cn(
                      'w-4 h-4 transition-all duration-200 shrink-0',
                      isSelected
                        ? 'text-white/85 rotate-90'
                        : 'text-white/25'
                    )}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. INTERACTIVE INSPECTOR DRAWER / CONTEXTUAL CARD */}
      <div
        className={cn(
          'rounded-[1.75rem] bg-gradient-to-br from-[#141A28]/95 via-[#0E131F]/95 to-[#090C14]/95',
          'backdrop-blur-2xl border border-white/[0.12] p-4 sm:p-5',
          'shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.08)]',
          'relative overflow-hidden transition-all duration-300'
        )}
      >
        {/* Subtle Specular Ambient Glow */}
        <div
          className="absolute -top-14 -right-10 w-44 h-44 rounded-full blur-3xl opacity-20 pointer-events-none transition-colors duration-500"
          style={{ backgroundColor: activeRecord.accentHex }}
        />

        {/* Inspector Header */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-7 w-7 rounded-xl flex items-center justify-center border border-white/15 bg-white/[0.05] shrink-0"
              style={{ color: activeRecord.accentHex }}
            >
              <ActiveIcon className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles
                  className="w-3 h-3 shrink-0"
                  style={{ color: activeRecord.accentHex }}
                />
                <h4 className="text-xs sm:text-sm font-bold tracking-tight text-white truncate">
                  {activeRecord.title}
                </h4>
              </div>
            </div>
          </div>

          <div
            className="px-2.5 py-1 rounded-full text-xs font-mono font-bold tabular-nums border bg-black/40 shrink-0"
            style={{
              color: activeRecord.accentHex,
              borderColor: `${activeRecord.accentHex}45`,
            }}
          >
            {activeRecord.displayValue} {activeRecord.unit}
          </div>
        </div>

        {/* Editorial Context Description */}
        <p className="relative z-10 text-xs text-white/60 leading-relaxed mt-2.5">
          {activeRecord.description}
          {hasCompletedPlayoffs && (
            <span className="text-white/40">
              {' '}
              •{' '}
              {isId
                ? 'Termasuk akumulasi laga fase liga & babak playoff.'
                : 'Includes cumulative league & playoff stage matches.'}
            </span>
          )}
        </p>

        {/* Full Record Holders Breakdown (Single or Multi-Tied Players) */}
        <div className="relative z-10 mt-3.5 space-y-2.5">
          {activeRecord.players.map((player, idx) => {
            const pLogo = getPlayerLogo(player);
            const pClub = getPlayerTeamName(player);
            const winRate =
              player.played > 0
                ? Math.round((player.win / player.played) * 100)
                : 0;
            const goalsPerMatch =
              player.played > 0
                ? (player.goalsFor / player.played).toFixed(2)
                : '0.00';
            const gaPerMatch =
              player.played > 0
                ? (player.goalsAgainst / player.played).toFixed(2)
                : '0.00';

            const isDefenseMetric =
              activeRecord.metricFocus === 'defense' ||
              activeRecord.metricFocus === 'breach';

            return (
              <div
                key={player.id || idx}
                className="rounded-2xl bg-black/35 border border-white/[0.07] p-3 sm:p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="h-10 w-10 rounded-xl border border-white/15 bg-black/50 shrink-0">
                      <AvatarImage
                        src={pLogo}
                        alt={player.playerName}
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <AvatarFallback className="bg-black/70 text-xs font-bold text-white/60 rounded-xl">
                        {player.playerName
                          ? player.playerName.slice(0, 2).toUpperCase()
                          : 'P'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {player.playerName}
                      </div>
                      <div className="text-[11px] text-white/45 truncate">
                        {pClub}
                        {!isCoop && player.currentMmr !== null && (
                          <span className="text-white/35 font-mono">
                            {' '}
                            • {player.currentMmr} MMR
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {activeRecord.metricFocus === 'contender' &&
                  typeof player.pointsBehind === 'number' ? (
                    <span className="px-2.5 py-1 rounded-xl bg-orange-400/15 border border-orange-400/30 text-[11px] font-mono font-bold text-orange-300 shrink-0">
                      {player.pointsBehind === 0
                        ? isId
                          ? 'Poin Sama'
                          : 'Level Pts'
                        : `-${player.pointsBehind} PTS`}
                    </span>
                  ) : (
                    <span className="text-xs font-mono font-semibold text-white/45 shrink-0">
                      {player.win}W • {player.draw}D • {player.loss}L
                    </span>
                  )}
                </div>

                {/* 4 Crisp Cupertino Telemetry Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-2.5 py-2">
                    <div className="text-[10px] text-white/40 font-medium">
                      Win Rate
                    </div>
                    <div className="text-xs sm:text-[13px] font-bold tabular-nums text-white mt-0.5">
                      {winRate}%
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-2.5 py-2">
                    <div className="text-[10px] text-white/40 font-medium">
                      {isDefenseMetric
                        ? isId
                          ? 'Kebobolan / Laga'
                          : 'GA / Match'
                        : isId
                        ? 'Rasio Gol / Laga'
                        : 'Goals / Match'}
                    </div>
                    <div className="text-xs sm:text-[13px] font-bold tabular-nums text-white mt-0.5">
                      {isDefenseMetric ? gaPerMatch : goalsPerMatch}
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-2.5 py-2">
                    <div className="text-[10px] text-white/40 font-medium">
                      {isId ? 'Dimainkan' : 'Matches'}
                    </div>
                    <div className="text-xs sm:text-[13px] font-bold tabular-nums text-white mt-0.5">
                      {player.played} {isId ? 'Laga' : 'Played'}
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-2.5 py-2">
                    <div className="text-[10px] text-white/40 font-medium">
                      {!isCoop
                        ? isId
                          ? 'Net MMR Musim'
                          : 'Season Net MMR'
                        : isId
                        ? 'Selisih Gol'
                        : 'Goal Diff'}
                    </div>
                    <div
                      className={cn(
                        'text-xs sm:text-[13px] font-bold tabular-nums mt-0.5',
                        !isCoop
                          ? player.seasonMmrGain > 0
                            ? 'text-[#30D158]'
                            : player.seasonMmrGain < 0
                            ? 'text-rose-400'
                            : 'text-white/70'
                          : player.goalDifference > 0
                          ? 'text-emerald-400'
                          : 'text-white'
                      )}
                    >
                      {!isCoop
                        ? `${player.seasonMmrGain > 0 ? '+' : ''}${player.seasonMmrGain} MMR`
                        : `${player.goalDifference > 0 ? '+' : ''}${player.goalDifference} GD`}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
