'use client';

import { memo, useMemo, useState, useCallback } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { LeagueEntry, Season, WithId, Player, Team, Match } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Trash2,
  User,
  Crown,
  ArrowUpRight,
  ArrowLeftRight,
  Activity,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useTranslation } from '@/hooks/use-translation';
import { Badge } from '@/components/ui/badge';
import { resolveLogo } from '@/lib/logo-utils';
import { getSeasonTheme, type TISeasonTheme } from '@/lib/season-theme';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import { enrichPlayersWithMmrData, resolveEffectivePlayerMmr } from '@/lib/mmr';
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
} from '@/components/ui/responsive-modal';
import { useIsMobile } from '@/hooks/use-mobile';
import { triggerHaptic } from '@/lib/haptics';
import { BroadcastPodium } from './broadcast-podium';

type EnrichedTableEntry = WithId<LeagueEntry> & {
  player?: WithId<Player>;
  team?: WithId<Team>;
  rank: number;
  logoUrl?: string;
};

interface SingleTableProps {
  tableData: EnrichedTableEntry[];
  isLoading?: boolean;
  onRemovePlayer?: (entry: WithId<LeagueEntry>) => void;
  onSelectPlayer: (entry: WithId<LeagueEntry>) => void;
  seasonStatus?: Season['status'];
  seasonType?: Season['type'];
  isAdmin: boolean;
  defendingChampionId?: string;
  isCoop?: boolean;
  totalPlayers: number;
  matches: WithId<Match>[];
  theme?: TISeasonTheme;
  playersById?: Record<string, WithId<Player>>;
  teamsById?: Record<string, WithId<Team>>;
  hasDivisions?: boolean;
  isDivision2?: boolean;
  division1Name?: string;
  division2Name?: string;
  promotionSpots?: number;
  relegationSpots?: number;
  onToggleDivision?: (entry: WithId<LeagueEntry>) => void;
}

export const SingleTable = memo(
  ({
    tableData,
    onRemovePlayer,
    onSelectPlayer,
    seasonStatus,
    seasonType,
    isAdmin,
    defendingChampionId,
    totalPlayers,
    matches,
    theme,
    playersById = {},
    teamsById = {},
    hasDivisions = false,
    isDivision2 = false,
    division1Name = 'Divisi 1',
    division2Name = 'Divisi 2',
    promotionSpots = 2,
    relegationSpots = 2,
    onToggleDivision,
  }: SingleTableProps) => {
    const { t } = useTranslation();
    const isMobile = useIsMobile();
    const activeTheme = theme || getSeasonTheme(null);
    const canRemovePlayer = seasonStatus === 'Not Started' && !!onRemovePlayer && isAdmin;

    const [inspectedEntry, setInspectedEntry] = useState<EnrichedTableEntry | null>(null);

    const seasonDivisionMap = useMemo(() => {
      const map: Record<string, 'div-1' | 'div-2'> = {};
      (tableData || []).forEach((e) => {
        const pId = e.playerId || e.id;
        if (pId) {
          const div = e.division || (isDivision2 ? 'div-2' : hasDivisions ? 'div-1' : undefined);
          if (div === 'div-1' || div === 'div-2') {
            map[pId] = div;
          }
        }
      });
      return map;
    }, [tableData, isDivision2, hasDivisions]);

    const enrichedGlobalPlayersMap = useMemo(() => {
      const playerList = Object.values(playersById);
      if (playerList.length === 0) return {};
      const enriched = enrichPlayersWithMmrData(playerList, null, seasonDivisionMap);
      const map: Record<string, (typeof enriched)[0]> = {};
      enriched.forEach((p) => {
        map[p.id] = p;
      });
      return map;
    }, [playersById, seasonDivisionMap]);

    const playerFormsMap = useMemo(() => {
      if (!matches || matches.length === 0) return {};

      const entryMap: Record<string, { playerName?: string; teamName?: string; teamId?: string }> =
        {};
      tableData.forEach((e) => {
        const id = e.playerId || e.id;
        entryMap[id] = { playerName: e.playerName, teamName: e.teamName, teamId: e.teamId };
      });

      type FormItem = {
        result: 'W' | 'L' | 'D';
        matchId: string;
        opponentName: string;
        opponentTeamName?: string;
        opponentLogo?: string;
        scoreText: string;
        isHome: boolean;
        round?: string;
      };

      const forms: Record<string, FormItem[]> = {};

      tableData.forEach((entry) => {
        const playerId = entry.playerId || entry.id;
        forms[playerId] = matches
          .filter((m) => m.isCompleted && (m.player1Id === playerId || m.player2Id === playerId))
          .sort((a, b) => {
            const tA = a.matchDate?.toMillis ? a.matchDate.toMillis() : 0;
            const tB = b.matchDate?.toMillis ? b.matchDate.toMillis() : 0;
            return tB - tA;
          })
          .slice(0, 5)
          .reverse()
          .map((m) => {
            const isPlayer1 = m.player1Id === playerId;
            const opponentId = isPlayer1 ? m.player2Id : m.player1Id;
            const isBo3 =
              m.player1Wins !== null && m.player1Wins !== undefined && m.round !== 'Group';
            const s1 = isBo3 ? (m.player1Wins ?? 0) : (m.player1Score ?? 0);
            const s2 = isBo3 ? (m.player2Wins ?? 0) : (m.player2Score ?? 0);
            const myScore = isPlayer1 ? s1 : s2;
            const oppScore = isPlayer1 ? s2 : s1;

            let result: 'W' | 'L' | 'D' = 'D';
            if (myScore > oppScore) result = 'W';
            else if (myScore < oppScore) result = 'L';

            const oppEntry = entryMap[opponentId];
            const oppPlayer = playersById[opponentId];
            const opponentName = oppEntry?.playerName || oppPlayer?.name || opponentId || 'Lawan';
            const oppTeamId = oppEntry?.teamId || oppPlayer?.teamId;
            const oppTeam = oppTeamId ? teamsById[oppTeamId] : undefined;
            const opponentTeamName = oppTeam?.name || oppEntry?.teamName || oppPlayer?.teamName;
            const opponentLogo = oppTeam?.logoUrl ? resolveLogo(oppTeam.logoUrl) : undefined;

            return {
              result,
              matchId: m.id,
              opponentName,
              opponentTeamName,
              opponentLogo,
              scoreText: `${myScore} - ${oppScore}${isBo3 ? ' (BO3)' : ''}`,
              isHome: isPlayer1,
              round: m.round,
            };
          });
      });
      return forms;
    }, [matches, tableData, playersById, teamsById]);

    const computeZoneFlags = useCallback(
      (rank: number) => {
        const currentType = seasonType || 'Single';
        const isSingleHybrid = currentType === 'Single Hybrid';
        const isCoopHybrid = currentType === 'Co-Op Hybrid';
        const isGroupHybrid = currentType === 'Hybrid';

        let isUpperBracketZone = false;
        let isLowerBracketZone = false;
        let isRelegationZone = false;
        let isPromotionZone = false;

        const actualPromotionSpots = Math.max(1, promotionSpots || 2);
        const actualRelegationSpots = Math.max(1, relegationSpots || 2);

        if (isDivision2) {
          if (isSingleHybrid) {
            isUpperBracketZone = rank >= 1 && rank <= 8;
            isPromotionZone = false;
          } else if (isGroupHybrid) {
            isUpperBracketZone = rank >= 1 && rank <= 2;
            isLowerBracketZone = rank === 3 || rank === 4;
            isPromotionZone = false;
          } else {
            isPromotionZone = rank <= actualPromotionSpots;
          }
        } else if (hasDivisions) {
          if (isGroupHybrid) {
            const spotsPerGroup = Math.max(1, Math.ceil(actualRelegationSpots / 2));
            isUpperBracketZone = rank >= 1 && rank <= 2;
            isLowerBracketZone = rank === 3 || rank === 4;
            isRelegationZone = rank > 4 && rank > Math.max(0, totalPlayers - spotsPerGroup);
          } else if (isSingleHybrid) {
            isUpperBracketZone = rank >= 1 && rank <= 8;
            const nonPlayoffSpots = Math.max(0, totalPlayers - 8);
            const directRelegationSpots = Math.min(actualRelegationSpots, nonPlayoffSpots);
            isRelegationZone = rank > 8 && rank > totalPlayers - directRelegationSpots;
          } else {
            isRelegationZone =
              totalPlayers > actualRelegationSpots && rank > totalPlayers - actualRelegationSpots;
          }
        } else {
          if (isSingleHybrid) {
            isUpperBracketZone = rank >= 1 && rank <= 8;
            isLowerBracketZone = false;
            isRelegationZone = rank > 8;
          } else if (isCoopHybrid) {
            isUpperBracketZone = rank >= 1 && rank <= 4;
            isLowerBracketZone = rank === 5 || rank === 6;
            isRelegationZone = rank > 6;
          } else if (isGroupHybrid) {
            isUpperBracketZone = rank >= 1 && rank <= 2;
            isLowerBracketZone = rank === 3 || rank === 4;
            isRelegationZone = rank > 4;
          } else if (currentType === 'Single' && totalPlayers > 3) {
            isRelegationZone = rank >= totalPlayers - 2;
          }
        }

        return {
          isUpperBracketZone,
          isLowerBracketZone,
          isRelegationZone,
          isPromotionZone,
        };
      },
      [seasonType, promotionSpots, relegationSpots, isDivision2, hasDivisions, totalPlayers]
    );

    const handleRowSelect = useCallback(
      (entry: EnrichedTableEntry) => {
        triggerHaptic('selection');
        if (isMobile) {
          setInspectedEntry(entry);
        } else {
          onSelectPlayer(entry);
        }
      },
      [isMobile, onSelectPlayer]
    );

    const inspectedData = useMemo(() => {
      if (!inspectedEntry) return null;
      const pId = inspectedEntry.playerId || inspectedEntry.id;
      const globalEnriched = pId ? enrichedGlobalPlayersMap[pId] : undefined;
      const playerObj =
        globalEnriched || inspectedEntry.player || (pId ? playersById[pId] : undefined);
      const playerDivision =
        inspectedEntry.division ||
        (isDivision2 ? 'div-2' : hasDivisions ? 'div-1' : playerObj?.division);

      const mmrInfo = resolveEffectivePlayerMmr(playerObj, playerDivision, globalEnriched);
      const forms = playerFormsMap[pId] || [];
      const zones = computeZoneFlags(inspectedEntry.rank);
      const winRate =
        inspectedEntry.played > 0
          ? Math.round((inspectedEntry.win / inspectedEntry.played) * 100)
          : 0;

      let zoneBadge: { label: string; className: string } | null = null;
      if (inspectedEntry.rank === 1) {
        zoneBadge = {
          label: 'Pemimpin Klasemen',
          className: 'bg-amber-400/15 text-amber-300 border-amber-400/40',
        };
      } else if (zones.isPromotionZone) {
        zoneBadge = {
          label: `Zona Promosi ke ${division1Name}`,
          className: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
        };
      } else if (zones.isUpperBracketZone) {
        zoneBadge = {
          label: 'Zona Lolos Playoff',
          className: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
        };
      } else if (zones.isLowerBracketZone) {
        zoneBadge = {
          label: 'Playoff Contender',
          className: 'bg-amber-500/15 text-amber-300 border-amber-400/40',
        };
      } else if (zones.isRelegationZone) {
        zoneBadge = {
          label: hasDivisions ? `Zona Degradasi ke ${division2Name}` : 'Zona Eliminasi / Bawah',
          className: 'bg-rose-500/15 text-rose-300 border-rose-400/40',
        };
      }

      return { mmrInfo, forms, winRate, zoneBadge };
    }, [
      inspectedEntry,
      enrichedGlobalPlayersMap,
      playersById,
      isDivision2,
      hasDivisions,
      playerFormsMap,
      computeZoneFlags,
      division1Name,
      division2Name,
    ]);

    return (
      <div className="w-full">
        {/* FC Pro Hero Broadcast Top 3 Showcase */}
        {tableData.length >= 1 && (
          <BroadcastPodium
            topEntries={tableData.slice(0, 3) as any}
            theme={activeTheme}
            onSelectPlayer={onSelectPlayer}
            playerFormsMap={playerFormsMap}
            enrichedGlobalPlayersMap={enrichedGlobalPlayersMap}
            playersById={playersById}
            hasDivisions={hasDivisions}
            isDivision2={isDivision2}
            defendingChampionId={defendingChampionId}
          />
        )}

        {/* Mobile Tap Hint Banner */}
        <div className="md:hidden px-3.5 py-1.5 bg-white/[0.02] border-b border-white/[0.06] flex items-center justify-between text-[10px] font-semibold text-white/45">
          <span>Ketuk baris pemain untuk rincian M/S/K, Gol &amp; Form</span>
          <span className="font-mono uppercase tracking-wider text-white/35">5 LAGA</span>
        </div>

        {/* Opsi A: Zero-Horizontal-Scroll Apple Sports Table on Mobile (< md), Full Columns on Desktop (md:+) */}
        <div className="w-full overflow-x-hidden md:overflow-x-auto scrollbar-ultra-sport">
          <Table className="w-full table-fixed md:table-auto md:min-w-full border-collapse">
            <TableHeader>
              <TableRow className="hover:bg-transparent border-b border-white/10 h-10 sm:h-12 xl:h-14 bg-black/60 backdrop-blur-md">
                <TableHead className="w-7 sm:w-14 xl:w-20 text-center font-black text-white/45 uppercase text-[10px] xl:text-[11px] tracking-wider sm:tracking-[0.2em] px-0.5 sm:px-1">
                  #
                </TableHead>
                <TableHead className="text-left font-black text-white/45 text-[10px] xl:text-[11px] tracking-wider sm:tracking-[0.2em] w-auto md:min-w-[280px] xl:min-w-[360px] 2xl:min-w-[440px] uppercase pl-1 sm:pl-4 xl:pl-6">
                  {t('player')}
                </TableHead>
                <TableHead className="text-center font-black text-white/45 w-7 sm:w-12 xl:w-16 2xl:w-20 text-[10px] xl:text-[11px] tracking-wider sm:tracking-[0.15em] uppercase px-0.5 sm:px-1">
                  {t('played_short')}
                </TableHead>
                <TableHead className="md:hidden text-center font-black text-white/45 w-[52px] text-[9px] tracking-wider uppercase px-0.5">
                  M-S-K
                </TableHead>
                <TableHead className="md:hidden text-center font-black text-white/45 w-[42px] text-[9px] tracking-wider uppercase px-0.5">
                  GOL
                </TableHead>
                <TableHead className="hidden md:table-cell text-center font-black text-emerald-400/80 w-12 xl:w-16 2xl:w-20 text-[10px] xl:text-[11px] tracking-[0.15em] uppercase px-1">
                  {t('w_short')}
                </TableHead>
                <TableHead className="hidden md:table-cell text-center font-black text-amber-400/80 w-12 xl:w-16 2xl:w-20 text-[10px] xl:text-[11px] tracking-[0.15em] uppercase px-1">
                  {t('d_short')}
                </TableHead>
                <TableHead className="hidden md:table-cell text-center font-black text-rose-400/80 w-12 xl:w-16 2xl:w-20 text-[10px] xl:text-[11px] tracking-[0.15em] uppercase px-1">
                  {t('l_short')}
                </TableHead>
                <TableHead
                  className={cn(
                    'text-center font-black w-9 sm:w-14 xl:w-18 2xl:w-22 text-[10px] xl:text-[11px] tracking-wider sm:tracking-[0.15em] uppercase px-0.5 sm:px-1',
                    activeTheme.primaryText
                  )}
                >
                  {t('gd_short')}
                </TableHead>
                <TableHead className="hidden md:table-cell text-center font-black text-white/40 w-12 xl:w-16 2xl:w-20 text-[9px] xl:text-[10px] tracking-wider uppercase px-1">
                  {t('gf_short')}
                </TableHead>
                <TableHead className="hidden md:table-cell text-center font-black text-white/40 w-12 xl:w-16 2xl:w-20 text-[9px] xl:text-[10px] tracking-wider uppercase px-1">
                  {t('ga_short')}
                </TableHead>
                <TableHead className="hidden xl:table-cell text-center font-black text-white/40 w-44 2xl:w-52 text-[10px] tracking-[0.2em] uppercase px-2">
                  FORM
                </TableHead>
                <TableHead
                  className={cn(
                    'text-center font-black w-10 sm:w-16 xl:w-24 2xl:w-28 text-[10px] xl:text-[11px] tracking-wider sm:tracking-[0.15em] uppercase pr-2 sm:pr-4 xl:pr-6',
                    activeTheme.primaryText
                  )}
                >
                  {t('pts_short')}
                </TableHead>
                {canRemovePlayer && (
                  <TableHead className="hidden md:table-cell text-right font-black text-rose-400 w-12 text-[9px] tracking-[0.2em] uppercase pr-4">
                    {t('actions')}
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>

            <TableBody>
              {tableData.map((entry) => {
                const playerForm = playerFormsMap[entry.playerId || entry.id] || [];
                const isFirst = entry.rank === 1;

                const isDefendingChampion = Boolean(
                  defendingChampionId &&
                    (entry.playerId === defendingChampionId ||
                      entry.id === defendingChampionId ||
                      (entry as any).player1Id === defendingChampionId ||
                      (entry as any).player2Id === defendingChampionId)
                );

                const {
                  isUpperBracketZone,
                  isLowerBracketZone,
                  isRelegationZone,
                  isPromotionZone,
                } = computeZoneFlags(entry.rank);

                const playerId = entry.playerId || entry.id;
                const globalEnriched = playerId ? enrichedGlobalPlayersMap[playerId] : undefined;
                const playerObj =
                  globalEnriched || entry.player || (playerId ? playersById[playerId] : undefined);
                const playerDivision =
                  entry.division ||
                  (isDivision2 ? 'div-2' : hasDivisions ? 'div-1' : playerObj?.division);

                const {
                  mmr: playerMmr,
                  tierId: mmrTierId,
                  tierStyle: mmrStyle,
                } = resolveEffectivePlayerMmr(playerObj, playerDivision, globalEnriched);

                return (
                  <TableRow
                    key={entry.id}
                    onClick={() => {
                      if (isMobile) handleRowSelect(entry);
                    }}
                    className={cn(
                      'transition-all h-[60px] sm:h-18 xl:h-20 2xl:h-[84px] border-b border-white/[0.06] relative group/row overflow-hidden max-md:cursor-pointer max-md:active:bg-white/[0.08]',
                      isPromotionZone
                        ? 'bg-emerald-500/[0.04] hover:bg-emerald-500/[0.08]'
                        : isFirst
                        ? activeTheme.tableLeaderBg
                        : isUpperBracketZone
                        ? 'bg-emerald-500/[0.02] hover:bg-emerald-500/[0.07]'
                        : isLowerBracketZone
                        ? 'bg-amber-500/[0.02] hover:bg-amber-500/[0.07]'
                        : isRelegationZone
                        ? 'bg-rose-500/[0.03] hover:bg-rose-500/[0.08]'
                        : 'hover:bg-white/[0.03]'
                    )}
                  >
                    {/* Rank Cell with 3px Vertical Zone Laser Indicator */}
                    <TableCell className="relative p-0 text-center w-10 sm:w-16 xl:w-20">
                      <div
                        className={cn(
                          'absolute left-0 top-2 bottom-2 w-[3px] sm:w-1.5 rounded-r-full transition-all duration-300',
                          isPromotionZone
                            ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]'
                            : isFirst
                            ? activeTheme.tableLaserBeam
                            : isUpperBracketZone
                            ? activeTheme.tablePlayoffLaserBeam ||
                              'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)]'
                            : isLowerBracketZone
                            ? 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.8)]'
                            : isRelegationZone
                            ? 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.9)]'
                            : 'bg-transparent'
                        )}
                      />

                      <div className="flex items-center justify-center pl-1 sm:pl-3">
                        {isFirst ? (
                          <div
                            className={cn(
                              'w-6 h-6 sm:w-9 sm:h-9 xl:w-10 xl:h-10 rounded-lg sm:rounded-xl font-black text-xs sm:text-base xl:text-lg flex items-center justify-center group-hover/row:scale-110 transition-transform font-headline tabular-nums',
                              activeTheme.tableLeaderGradient
                            )}
                          >
                            1
                          </div>
                        ) : isPromotionZone ? (
                          <div className="w-6 h-6 sm:w-9 sm:h-9 xl:w-10 xl:h-10 rounded-lg sm:rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-black text-xs sm:text-base xl:text-lg flex items-center justify-center shadow-[0_0_12px_rgba(52,211,153,0.25)] font-headline tabular-nums">
                            {entry.rank}
                          </div>
                        ) : isUpperBracketZone ? (
                          <div
                            className={cn(
                              'w-6 h-6 sm:w-9 sm:h-9 xl:w-10 xl:h-10 rounded-lg sm:rounded-xl font-black text-xs sm:text-base xl:text-lg flex items-center justify-center font-headline border tabular-nums',
                              activeTheme.tablePlayoffRankBadge ||
                                'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                            )}
                          >
                            {entry.rank}
                          </div>
                        ) : isLowerBracketZone ? (
                          <div className="w-6 h-6 sm:w-9 sm:h-9 xl:w-10 xl:h-10 rounded-lg sm:rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400 font-black text-xs sm:text-base xl:text-lg flex items-center justify-center font-headline tabular-nums">
                            {entry.rank}
                          </div>
                        ) : isRelegationZone ? (
                          <div className="w-6 h-6 sm:w-9 sm:h-9 xl:w-10 xl:h-10 rounded-lg sm:rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 font-black text-xs sm:text-base xl:text-lg flex items-center justify-center font-headline tabular-nums">
                            {entry.rank}
                          </div>
                        ) : (
                          <div className="w-6 h-6 sm:w-9 sm:h-9 xl:w-10 xl:h-10 rounded-lg sm:rounded-xl bg-white/[0.04] border border-white/10 text-white/60 font-black text-xs sm:text-base xl:text-lg flex items-center justify-center group-hover/row:text-white transition-all font-headline tabular-nums">
                            {entry.rank}
                          </div>
                        )}
                      </div>
                    </TableCell>

                    {/* Athlete & Team Cell — Zero Overflow on Mobile */}
                    <TableCell className="relative overflow-hidden md:overflow-visible py-2 sm:py-3 pl-1 pr-0.5 sm:pl-4 xl:pl-6 md:min-w-[280px] xl:min-w-[360px] 2xl:min-w-[440px]">
                      <div
                        className="flex items-center gap-1.5 sm:gap-3.5 cursor-pointer group/node min-w-0"
                        onClick={(e) => {
                          if (!isMobile) {
                            e.stopPropagation();
                            onSelectPlayer(entry);
                          }
                        }}
                        title="Klik untuk melihat Season Performance HUD"
                      >
                        <div className="relative shrink-0">
                          <div
                            className={cn(
                              'absolute -inset-1 rounded-xl sm:rounded-2xl blur-md opacity-0 transition-opacity duration-300',
                              isFirst
                                ? cn(activeTheme.tableLeaderGlow, 'opacity-100')
                                : 'group-hover/node:opacity-50'
                            )}
                          />
                          <Avatar
                            className={cn(
                              'h-7 w-7 sm:h-11 sm:w-11 xl:h-12 xl:w-12 rounded-lg sm:rounded-2xl border transition-all duration-300 shadow-md relative z-10',
                              isDefendingChampion
                                ? 'border-amber-400/80 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                                : isFirst
                                ? cn('border-2 sm:scale-105', activeTheme.tagBorder)
                                : 'border-white/15 group-hover/node:scale-105'
                            )}
                          >
                            <AvatarImage
                              key={entry.logoUrl}
                              src={entry.logoUrl || undefined}
                              alt={entry.playerName}
                              className="object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <AvatarFallback className="bg-black/60 font-black text-[10px] sm:text-xs rounded-xl sm:rounded-2xl">
                              <User className="w-4 h-4 sm:w-5 sm:h-5 text-white/30" />
                            </AvatarFallback>
                          </Avatar>

                          {isDefendingChampion && (
                            <div
                              className="absolute -top-1.5 -left-1.5 z-20 w-4 h-4 sm:w-5 sm:h-5 rounded-md sm:rounded-lg bg-gradient-to-br from-yellow-300 via-amber-500 to-yellow-600 p-[1px] shadow-[0_0_12px_rgba(251,191,36,0.8)] flex items-center justify-center border border-black"
                              title="Defending Champion — Juara Bertahan"
                            >
                              <div className="w-full h-full rounded-[5px] sm:rounded-[6px] bg-black/85 flex items-center justify-center">
                                <Crown className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-400 fill-amber-400" />
                              </div>
                            </div>
                          )}

                          {/* Desktop Floating MMR Badge on Avatar */}
                          {playerMmr != null && mmrStyle && (
                            <div
                              className={cn(
                                'hidden sm:flex absolute -bottom-1.5 -right-1.5 z-20 px-1.5 py-[1px] rounded-md font-mono font-black tracking-tight border shadow-md items-center justify-center leading-none',
                                mmrTierId === 'LEGEND'
                                  ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-black border-yellow-300 shadow-[0_0_10px_rgba(250,204,21,0.5)]'
                                  : mmrTierId === 'TOP_PLAYER'
                                  ? 'bg-primary text-black border-lime-300 shadow-[0_0_10px_rgba(204,253,1,0.4)]'
                                  : mmrTierId === 'REGULER'
                                  ? 'bg-cyan-500 text-black border-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                                  : mmrTierId === 'AMATEUR'
                                  ? 'bg-pink-500 text-white border-pink-400/80 shadow-[0_0_8px_rgba(236,72,153,0.4)]'
                                  : 'bg-slate-800 text-slate-300 border-slate-600'
                              )}
                              title={`MMR: ${Math.round(playerMmr)} (${mmrStyle.title})`}
                            >
                              <span className="text-[9.5px]">{Math.round(playerMmr)}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                          <div className="flex items-center md:flex-wrap gap-1 sm:gap-1.5 min-w-0">
                            <span
                              className={cn(
                                'font-bold tracking-tight sm:tracking-wide transition-colors uppercase font-headline leading-tight truncate md:whitespace-nowrap min-w-0',
                                isFirst
                                  ? cn(
                                      'text-[13px] sm:text-base xl:text-base 2xl:text-[17px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]',
                                      activeTheme.primaryText
                                    )
                                  : 'text-[13px] sm:text-sm xl:text-base 2xl:text-[17px] text-white group-hover/node:text-white'
                              )}
                              suppressHydrationWarning
                            >
                              {entry.playerName}
                            </span>

                            {isDefendingChampion && (
                              <div
                                className="inline-flex relative items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/25 via-yellow-400/15 to-amber-500/25 border border-amber-400/70 shadow-[0_0_14px_rgba(251,191,36,0.3)] shrink-0 overflow-hidden"
                                title="The King — Juara Bertahan Musim Sebelumnya"
                              >
                                <Crown className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-300 fill-amber-400 shrink-0" />
                                <span className="sm:hidden text-[7.5px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-transparent leading-none whitespace-nowrap">
                                  JUARA
                                </span>
                                <span className="hidden sm:inline text-[8px] font-black uppercase tracking-[0.16em] bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-transparent leading-none whitespace-nowrap">
                                  JUARA BERTAHAN
                                </span>
                              </div>
                            )}

                            {mmrStyle && (
                              <span
                                className={cn(
                                  'text-[8.5px] font-black uppercase tracking-wider sm:tracking-widest px-0.5 sm:px-1.5 py-0.5 rounded shrink-0 leading-none',
                                  mmrTierId === 'LEGEND'
                                    ? 'text-yellow-400 font-extrabold'
                                    : mmrTierId === 'TOP_PLAYER'
                                    ? 'text-primary font-extrabold'
                                    : mmrTierId === 'REGULER'
                                    ? 'text-accent font-bold'
                                    : mmrTierId === 'AMATEUR'
                                    ? 'text-pink-400 font-bold'
                                    : 'text-slate-400 font-semibold'
                                )}
                              >
                                <span className="md:hidden">
                                  {mmrTierId === 'LEGEND'
                                    ? '★'
                                    : mmrTierId === 'TOP_PLAYER'
                                    ? 'TOP'
                                    : mmrTierId === 'REGULER'
                                    ? 'REG'
                                    : 'AMT'}
                                </span>
                                <span className="hidden md:inline">
                                  {mmrTierId === 'LEGEND' ? '★ LEGEND' : mmrStyle.title}
                                </span>
                              </span>
                            )}

                            {isFirst && (
                              <Badge
                                className={cn(
                                  'border-none text-[8px] px-1.5 h-4 rounded-full uppercase shrink-0 hidden sm:inline-flex shadow-sm',
                                  activeTheme.tableLeaderBadge
                                )}
                              >
                                LEADER
                              </Badge>
                            )}
                            {isPromotionZone && (
                              <Badge className="border-none text-[8px] px-1.5 h-4 rounded-full uppercase shrink-0 hidden sm:inline-flex bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse whitespace-nowrap">
                                🟢 PROMOSI
                              </Badge>
                            )}
                            {isRelegationZone && hasDivisions && (
                              <Badge className="border-none text-[8px] px-1.5 h-4 rounded-full uppercase shrink-0 hidden sm:inline-flex bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse whitespace-nowrap">
                                🔻 DEGRADASI
                              </Badge>
                            )}
                          </div>

                          <div
                            className="text-[9.5px] sm:text-[10px] xl:text-[11px] font-semibold sm:font-black text-white/45 sm:text-white/40 uppercase tracking-wide sm:tracking-[0.15em] truncate pr-1 group-hover/node:text-white/70 transition-colors flex items-center gap-1.5 mt-0.5"
                            suppressHydrationWarning
                          >
                            <span className="truncate">
                              {entry.team?.name || entry.teamName || 'Independent'}
                            </span>
                            {playerForm.length > 0 && (
                              <span className="md:hidden inline-flex items-center gap-0.5 shrink-0">
                                {playerForm.slice(-5).map((formItem, i) => (
                                  <span
                                    key={formItem.matchId ? `${formItem.matchId}-${i}` : i}
                                    className={cn(
                                      'w-1.5 h-1.5 rounded-full',
                                      formItem.result === 'W'
                                        ? 'bg-emerald-400'
                                        : formItem.result === 'L'
                                        ? 'bg-rose-500'
                                        : 'bg-amber-400'
                                    )}
                                  />
                                ))}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    {/* M (Main / Played) */}
                    <TableCell
                      className="text-center px-0.5 sm:px-1 xl:px-3 text-[12px] sm:text-xs xl:text-sm 2xl:text-base font-bold sm:font-black text-white/80 tabular-nums font-mono"
                      suppressHydrationWarning
                    >
                      {entry.played}
                    </TableCell>

                    {/* M-S-K (Win-Draw-Loss Matrix) — Mobile Only */}
                    <TableCell
                      className="md:hidden text-center px-0.5 tabular-nums font-mono text-[11px] font-bold"
                      suppressHydrationWarning
                    >
                      <span className="inline-flex items-center justify-center rounded bg-white/[0.04] px-1 py-0.5 tracking-tight">
                        <span className="text-emerald-400">{entry.win}</span>
                        <span className="text-white/25 mx-[1px]">-</span>
                        <span className="text-amber-400">{entry.draw}</span>
                        <span className="text-white/25 mx-[1px]">-</span>
                        <span className="text-rose-400">{entry.loss}</span>
                      </span>
                    </TableCell>

                    {/* GOL (Goals For:Against) — Mobile Only */}
                    <TableCell
                      className="md:hidden text-center px-0.5 tabular-nums font-mono text-[11px] font-semibold text-white/60"
                      suppressHydrationWarning
                    >
                      {entry.goalsFor}:{entry.goalsAgainst}
                    </TableCell>

                    {/* W (Menang / Win) — Desktop Only */}
                    <TableCell
                      className="hidden md:table-cell text-center px-1 xl:px-3 text-xs xl:text-sm 2xl:text-base font-black text-emerald-400 tabular-nums font-mono"
                      suppressHydrationWarning
                    >
                      {entry.win}
                    </TableCell>

                    {/* S (Seri / Draw) — Desktop Only */}
                    <TableCell
                      className="hidden md:table-cell text-center px-1 xl:px-3 text-xs xl:text-sm 2xl:text-base font-black text-amber-400 tabular-nums font-mono"
                      suppressHydrationWarning
                    >
                      {entry.draw}
                    </TableCell>

                    {/* K (Kalah / Loss) — Desktop Only */}
                    <TableCell
                      className="hidden md:table-cell text-center px-1 xl:px-3 text-xs xl:text-sm 2xl:text-base font-black text-rose-400 tabular-nums font-mono"
                      suppressHydrationWarning
                    >
                      {entry.loss}
                    </TableCell>

                    {/* SG (Goal Difference) */}
                    <TableCell
                      className={cn(
                        'text-center px-0.5 sm:px-1 xl:px-3 text-[12px] sm:text-xs xl:text-sm 2xl:text-base font-bold sm:font-black tabular-nums font-mono transition-all',
                        entry.goalDifference > 0
                          ? cn(activeTheme.primaryText, 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]')
                          : entry.goalDifference < 0
                          ? 'text-rose-400/85'
                          : 'text-white/35'
                      )}
                      suppressHydrationWarning
                    >
                      {entry.goalDifference > 0 ? `+${entry.goalDifference}` : entry.goalDifference}
                    </TableCell>

                    {/* GM (Goals For) — Desktop Only */}
                    <TableCell
                      className="hidden md:table-cell text-center px-1 xl:px-3 text-xs xl:text-sm 2xl:text-base font-bold text-white/40 tabular-nums font-mono"
                      suppressHydrationWarning
                    >
                      {entry.goalsFor}
                    </TableCell>

                    {/* GK (Goals Against) — Desktop Only */}
                    <TableCell
                      className="hidden md:table-cell text-center px-1 xl:px-3 text-xs xl:text-sm 2xl:text-base font-bold text-white/40 tabular-nums font-mono"
                      suppressHydrationWarning
                    >
                      {entry.goalsAgainst}
                    </TableCell>

                    {/* FORM (5 Laga Terakhir) — XL Desktop */}
                    <TableCell className="hidden xl:table-cell text-center px-2">
                      <div className="flex justify-center gap-1 xl:gap-1.5">
                        {playerForm.length > 0 ? (
                          <TooltipProvider delayDuration={150}>
                            {playerForm.map((formItem, i) => {
                              const res = formItem.result;
                              const isWin = res === 'W';
                              const isLoss = res === 'L';
                              const resultLabel = isWin ? 'Menang' : isLoss ? 'Kalah' : 'Seri';

                              return (
                                <Tooltip key={formItem.matchId ? `${formItem.matchId}-${i}` : i}>
                                  <TooltipTrigger asChild>
                                    <div
                                      className={cn(
                                        'w-6 h-6 xl:w-7 xl:h-7 rounded-lg flex items-center justify-center text-[10px] font-black border transition-all cursor-pointer hover:scale-110',
                                        isWin
                                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.3)] hover:bg-emerald-500/30'
                                          : isLoss
                                          ? 'bg-rose-500/20 text-rose-400 border-rose-500/40 shadow-[0_0_8px_rgba(244,63,94,0.3)] hover:bg-rose-500/30'
                                          : 'bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-[0_0_8px_rgba(245,158,11,0.3)] hover:bg-amber-500/30'
                                      )}
                                    >
                                      {isWin ? 'M' : isLoss ? 'K' : 'S'}
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="top"
                                    sideOffset={6}
                                    className="p-2 px-3 bg-zinc-950/95 border border-white/15 backdrop-blur-xl text-white shadow-2xl rounded-xl min-w-[140px] text-left"
                                  >
                                    <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5 mb-1.5">
                                      <span
                                        className={cn(
                                          'text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded',
                                          isWin
                                            ? 'bg-emerald-500/20 text-emerald-400'
                                            : isLoss
                                            ? 'bg-rose-500/20 text-rose-400'
                                            : 'bg-amber-500/20 text-amber-400'
                                        )}
                                      >
                                        {resultLabel}
                                      </span>
                                      <span className="text-[10px] text-white/40 font-semibold uppercase">
                                        {formItem.isHome ? 'Kandang' : 'Tandang'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {formItem.opponentLogo && (
                                        <Avatar className="w-5 h-5 rounded-md border border-white/10 shrink-0">
                                          <AvatarImage
                                            src={formItem.opponentLogo}
                                            alt={formItem.opponentName}
                                            className="object-contain p-0.5"
                                          />
                                          <AvatarFallback className="text-[8px] bg-white/10 font-bold">
                                            {formItem.opponentName.slice(0, 2)}
                                          </AvatarFallback>
                                        </Avatar>
                                      )}
                                      <div className="flex flex-col min-w-0 flex-1">
                                        <span className="text-[11px] font-bold text-white truncate leading-tight">
                                          vs {formItem.opponentName}
                                        </span>
                                        {formItem.opponentTeamName && (
                                          <span className="text-[9px] text-white/50 truncate">
                                            {formItem.opponentTeamName}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between">
                                      <span className="text-[10px] text-white/40 font-mono">
                                        Skor
                                      </span>
                                      <span className="text-[12px] font-black font-mono tracking-wider text-white">
                                        {formItem.scoreText}
                                      </span>
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              );
                            })}
                          </TooltipProvider>
                        ) : (
                          <div className="flex items-center justify-center gap-1 opacity-25">
                            <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                            <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                            <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                            <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                            <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                          </div>
                        )}
                      </div>
                    </TableCell>

                    {/* P (Points) */}
                    <TableCell className="text-center px-0.5 sm:px-3 tabular-nums pr-2 sm:pr-4 xl:pr-6">
                      <span
                        className={cn(
                          'inline-block min-w-[1.65rem] sm:min-w-[3rem] xl:min-w-[3.5rem] px-1 sm:px-3 xl:px-4 py-0.5 sm:py-1 xl:py-1.5 rounded-lg sm:rounded-xl font-black text-[11.5px] sm:text-lg xl:text-xl tabular-nums transition-all duration-300 font-headline',
                          isFirst ? activeTheme.pointsBadgeLeader : activeTheme.pointsBadge
                        )}
                        suppressHydrationWarning
                      >
                        {entry.points}
                      </span>
                    </TableCell>

                    {/* Desktop Admin Actions */}
                    {canRemovePlayer && (
                      <TableCell className="hidden md:table-cell text-right px-2 pr-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {hasDivisions && onToggleDivision && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 px-2.5 text-[9px] font-mono font-black uppercase tracking-wider rounded-xl border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 transition-all flex items-center gap-1"
                              onClick={() => onToggleDivision(entry)}
                              title={`Pindahkan ${entry.playerName} ke ${
                                isDivision2 ? division1Name || 'Divisi 1' : division2Name || 'Divisi 2'
                              }`}
                            >
                              <span>
                                ⇄ {isDivision2 ? division1Name || 'DIV 1' : division2Name || 'DIV 2'}
                              </span>
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-rose-500/10 hover:text-rose-400 transition-colors border border-white/5 rounded-xl"
                            onClick={() => onRemovePlayer?.(entry)}
                            title={`${t('remove')} ${entry.playerName}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* ============================================================ */}
        {/* APPLE SPORTS MOBILE STANDINGS QUICK-INSPECT BOTTOM SHEET     */}
        {/* ============================================================ */}
        <ResponsiveModal
          open={Boolean(inspectedEntry)}
          onOpenChange={(open) => {
            if (!open) setInspectedEntry(null);
          }}
        >
          <ResponsiveModalContent className="md:hidden">
            {inspectedEntry && inspectedData && (
              <>
                <ResponsiveModalHeader className="pb-3 border-b border-white/10">
                  <div className="flex items-center gap-3.5">
                    <div className="relative shrink-0">
                      <Avatar
                        className="h-14 w-14 rounded-2xl border-2 shadow-lg"
                        style={{ borderColor: `${activeTheme.primaryHex}66` }}
                      >
                        <AvatarImage
                          src={inspectedEntry.logoUrl || undefined}
                          alt={inspectedEntry.playerName}
                          className="object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <AvatarFallback className="bg-black/80 rounded-2xl text-white/40">
                          <User className="w-6 h-6" />
                        </AvatarFallback>
                      </Avatar>
                      <span
                        className="absolute -bottom-1.5 -right-1.5 px-2 py-0.5 rounded-lg text-[11px] font-headline font-black border border-black shadow-md tabular-nums"
                        style={{
                          backgroundColor: activeTheme.primaryHex,
                          color: activeTheme.themeKey === 'crimson' ? '#ffffff' : '#000000',
                        }}
                      >
                        #{inspectedEntry.rank}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        {inspectedData.zoneBadge && (
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
                              inspectedData.zoneBadge.className
                            )}
                          >
                            {inspectedData.zoneBadge.label}
                          </span>
                        )}
                        {inspectedData.mmrInfo.mmr != null && (
                          <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-mono font-bold text-white/80 tabular-nums">
                            MMR {Math.round(inspectedData.mmrInfo.mmr)}
                          </span>
                        )}
                      </div>

                      <ResponsiveModalTitle className="font-headline text-xl font-black uppercase tracking-tight text-white leading-tight break-words">
                        {inspectedEntry.playerName}
                      </ResponsiveModalTitle>
                      <ResponsiveModalDescription className="text-xs font-semibold uppercase tracking-wider text-white/55 truncate mt-0.5">
                        {inspectedEntry.team?.name || inspectedEntry.teamName || 'Independent'}
                      </ResponsiveModalDescription>
                    </div>
                  </div>
                </ResponsiveModalHeader>

                <div className="py-4 space-y-4">
                  {/* Primary Standings Bento Grid (All Columns!) */}
                  <div className="grid grid-cols-3 gap-2">
                    <div
                      className="rounded-2xl p-3 border text-center"
                      style={{
                        backgroundColor: `${activeTheme.primaryHex}14`,
                        borderColor: `${activeTheme.primaryHex}40`,
                      }}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white/55 block">
                        Poin
                      </span>
                      <span
                        className="font-headline text-2xl font-black tabular-nums leading-tight"
                        style={{ color: activeTheme.primaryHex }}
                      >
                        {inspectedEntry.points}
                      </span>
                    </div>

                    <div className="rounded-2xl p-3 bg-white/[0.04] border border-white/10 text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white/50 block">
                        Main (M)
                      </span>
                      <span className="font-headline text-2xl font-black text-white tabular-nums leading-tight">
                        {inspectedEntry.played}
                      </span>
                    </div>

                    <div className="rounded-2xl p-3 bg-white/[0.04] border border-white/10 text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white/50 block">
                        Win Rate
                      </span>
                      <span className="font-headline text-2xl font-black text-emerald-400 tabular-nums leading-tight">
                        {inspectedData.winRate}%
                      </span>
                    </div>
                  </div>

                  {/* W - D - L & GF - GA - GD Matrix */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl p-2.5 bg-emerald-500/[0.08] border border-emerald-500/25 text-center">
                      <span className="text-[10px] font-bold uppercase text-emerald-300/80 block">
                        Menang (M)
                      </span>
                      <span className="font-headline text-lg font-black text-emerald-400 tabular-nums">
                        {inspectedEntry.win}
                      </span>
                    </div>

                    <div className="rounded-xl p-2.5 bg-amber-500/[0.08] border border-amber-500/25 text-center">
                      <span className="text-[10px] font-bold uppercase text-amber-300/80 block">
                        Seri (S)
                      </span>
                      <span className="font-headline text-lg font-black text-amber-400 tabular-nums">
                        {inspectedEntry.draw}
                      </span>
                    </div>

                    <div className="rounded-xl p-2.5 bg-rose-500/[0.08] border border-rose-500/25 text-center">
                      <span className="text-[10px] font-bold uppercase text-rose-300/80 block">
                        Kalah (K)
                      </span>
                      <span className="font-headline text-lg font-black text-rose-400 tabular-nums">
                        {inspectedEntry.loss}
                      </span>
                    </div>

                    <div className="rounded-xl p-2.5 bg-white/[0.03] border border-white/[0.08] text-center">
                      <span className="text-[10px] font-bold uppercase text-white/45 block">
                        Gol Masuk
                      </span>
                      <span className="font-headline text-lg font-black text-white tabular-nums">
                        {inspectedEntry.goalsFor}
                      </span>
                    </div>

                    <div className="rounded-xl p-2.5 bg-white/[0.03] border border-white/[0.08] text-center">
                      <span className="text-[10px] font-bold uppercase text-white/45 block">
                        Kebobolan
                      </span>
                      <span className="font-headline text-lg font-black text-white/80 tabular-nums">
                        {inspectedEntry.goalsAgainst}
                      </span>
                    </div>

                    <div className="rounded-xl p-2.5 bg-white/[0.03] border border-white/[0.08] text-center">
                      <span className="text-[10px] font-bold uppercase text-white/45 block">
                        Selisih (SG)
                      </span>
                      <span
                        className={cn(
                          'font-headline text-lg font-black tabular-nums',
                          inspectedEntry.goalDifference > 0
                            ? 'text-emerald-400'
                            : inspectedEntry.goalDifference < 0
                            ? 'text-rose-400'
                            : 'text-white/70'
                        )}
                      >
                        {inspectedEntry.goalDifference > 0
                          ? `+${inspectedEntry.goalDifference}`
                          : inspectedEntry.goalDifference}
                      </span>
                    </div>
                  </div>

                  {/* Last 5 Form Matches List */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/50 flex items-center gap-1.5">
                        <Activity className="w-3 h-3" style={{ color: activeTheme.primaryHex }} />
                        Form 5 Laga Terakhir
                      </span>
                    </div>

                    {inspectedData.forms.length > 0 ? (
                      <div className="rounded-2xl bg-white/[0.03] border border-white/10 divide-y divide-white/[0.06] overflow-hidden">
                        {[...inspectedData.forms].reverse().map((f, idx) => {
                          const isW = f.result === 'W';
                          const isL = f.result === 'L';
                          return (
                            <div
                              key={f.matchId ? `${f.matchId}-${idx}` : idx}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={cn(
                                    'w-6 h-6 rounded-lg text-[11px] font-black flex items-center justify-center border shrink-0',
                                    isW
                                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                                      : isL
                                      ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                                      : 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                                  )}
                                >
                                  {isW ? 'M' : isL ? 'K' : 'S'}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-white truncate">
                                    vs {f.opponentName}
                                  </div>
                                  <div className="text-[10px] text-white/45 truncate">
                                    {f.isHome ? 'Kandang' : 'Tandang'}
                                    {f.opponentTeamName ? ` · ${f.opponentTeamName}` : ''}
                                  </div>
                                </div>
                              </div>
                              <span className="font-mono text-xs font-black text-white tabular-nums shrink-0 px-2 py-1 rounded-lg bg-black/40 border border-white/10">
                                {f.scoreText}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-white/[0.02] border border-dashed border-white/10 py-4 text-center text-xs text-white/40 font-semibold">
                        Belum ada pertandingan selesai di musim ini
                      </div>
                    )}
                  </div>

                  {/* Primary & Admin Actions */}
                  <div className="space-y-2 pt-1">
                    <Button
                      type="button"
                      onClick={() => {
                        const target = inspectedEntry;
                        triggerHaptic('selection');
                        setInspectedEntry(null);
                        setTimeout(() => onSelectPlayer(target), 120);
                      }}
                      className="w-full h-12 rounded-2xl font-headline font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] transition-all ios-spring"
                      style={{
                        backgroundColor: activeTheme.primaryHex,
                        color: activeTheme.themeKey === 'crimson' ? '#ffffff' : '#000000',
                        boxShadow: `0 0 20px ${activeTheme.glowRgba}`,
                      }}
                    >
                      <span>Analisis &amp; Riwayat Penuh</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Button>

                    {canRemovePlayer && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        {hasDivisions && onToggleDivision && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              const target = inspectedEntry;
                              triggerHaptic('selection');
                              setInspectedEntry(null);
                              onToggleDivision(target);
                            }}
                            className="h-11 rounded-xl bg-primary/10 border-primary/35 text-primary font-bold text-xs uppercase flex items-center justify-center gap-1.5"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                            <span>
                              Ke {isDivision2 ? division1Name || 'Div 1' : division2Name || 'Div 2'}
                            </span>
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const target = inspectedEntry;
                            triggerHaptic('warning');
                            setInspectedEntry(null);
                            onRemovePlayer?.(target);
                          }}
                          className={cn(
                            'h-11 rounded-xl bg-rose-500/10 border-rose-500/30 text-rose-300 font-bold text-xs uppercase flex items-center justify-center gap-1.5',
                            !(hasDivisions && onToggleDivision) && 'col-span-2'
                          )}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Peserta</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </ResponsiveModalContent>
        </ResponsiveModal>
      </div>
    );
  }
);

SingleTable.displayName = 'SingleTable';
