'use client';

import { useState, useMemo, memo, useEffect } from 'react';
import {
  Search,
  Swords,
  Zap,
  Activity,
  Trophy,
  Scan,
  CheckCircle2,
  Radio,
  X,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { getSeasonTheme } from '@/lib/season-theme';
import { useTranslation } from '@/hooks/use-translation';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { triggerHaptic } from '@/lib/haptics';
import type {
  Season,
  Player,
  WithId,
  Match,
  Team,
  LeagueEntry,
  CoOpLeagueEntry,
} from '@/lib/types';
import { MatchRow } from './match-row';

const LEAGUE_ID = 'main-league';

const ROUND_ORDER: Record<string, number> = {
  Group: 1,
  Quarterfinal: 2,
  'UB-Quarter': 2,
  'LB-Round 1': 3,
  Semifinal: 4,
  'UB-Semi': 4,
  'LB-Round 2': 5,
  'LB-Round 3': 6,
  'UB-Final': 7,
  'LB-Semifinal': 8,
  'LB-Final': 9,
  'Grand-Final': 10,
};

const ROUND_LABELS: Record<string, string> = {
  Group: 'Fase Grup',
  Quarterfinal: 'Perempat Final (Top 8)',
  Semifinal: 'Semifinal',
  'UB-Quarter': 'UB - Perempat Final',
  'UB-Semi': 'UB - Semi Final',
  'UB-Final': 'Upper Bracket Final',
  'LB-Round 1': 'LB-R1 (vs Loser M1-M4)',
  'LB-Round 2': 'LB-R2 (Win M5-M8)',
  'LB-Round 3': 'LB-R3 (vs Loser UB Semi)',
  'LB-Semifinal': 'LB - Semifinal',
  'LB-Final': 'LB - vs Loser UB Final',
  'Grand-Final': 'Grand Final',
};

const ROUND_SHORT_LABELS: Record<string, string> = {
  Group: 'Fase Grup',
  Quarterfinal: '8 Besar',
  Semifinal: 'Semifinal',
  'UB-Quarter': 'UB QF',
  'UB-Semi': 'UB Semi',
  'UB-Final': 'UB Final',
  'LB-Round 1': 'LB R1',
  'LB-Round 2': 'LB R2',
  'LB-Round 3': 'LB R3',
  'LB-Semifinal': 'LB Semi',
  'LB-Final': 'LB Final',
  'Grand-Final': 'Grand Final 🏆',
};

export const FixtureContent = memo(function FixtureContent({
  activeSeasonId,
  onEditMatch,
  onRevertMatch,
  onQuickUpdate,
  onShareMatch,
  isAdmin,
  allPlayers,
  allTeams,
  matches,
  isLoadingMatches,
  activeSeason,
  hasPlayoffs,
}: {
  activeSeasonId: string | null;
  onEditMatch: (match: any) => void;
  onRevertMatch: (match: WithId<Match>) => void;
  onQuickUpdate: (matchId: string, field: string, delta: number) => void;
  onShareMatch: (match: any) => void;
  isAdmin: boolean;
  allPlayers: WithId<Player>[];
  allTeams: WithId<Team>[];
  matches: WithId<Match>[] | null;
  isLoadingMatches: boolean;
  activeSeason: WithId<Season> | null;
  hasPlayoffs: boolean;
}) {
  const firestore = useFirestore();
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [divisionFilter, setDivisionFilter] = useState<'all' | 'div-1' | 'div-2'>('all');
  const [statusTab, setStatusTab] = useState<'live' | 'upcoming' | 'completed'>('upcoming');
  const [roundFilter, setRoundFilter] = useState<string>('all');
  const theme = useMemo(() => getSeasonTheme(activeSeason), [activeSeason]);

  const isSeasonCoop = activeSeason?.type === 'Co-Op' || activeSeason?.type === 'Co-Op Hybrid';
  const singleLeagueTableCollection = useMemoFirebase(
    () =>
      firestore && activeSeasonId && !isSeasonCoop
        ? collection(firestore, `leagues/${LEAGUE_ID}/seasons/${activeSeasonId}/leagueTable`)
        : null,
    [firestore, activeSeasonId, isSeasonCoop]
  );
  const { data: singleLeagueTable } = useCollection<LeagueEntry>(singleLeagueTableCollection);

  const coopLeagueTableCollection = useMemoFirebase(
    () =>
      firestore && activeSeasonId && isSeasonCoop
        ? collection(firestore, `leagues/${LEAGUE_ID}/seasons/${activeSeasonId}/coopLeagueTable`)
        : null,
    [firestore, activeSeasonId, isSeasonCoop]
  );
  const { data: coopLeagueTable } = useCollection<CoOpLeagueEntry>(coopLeagueTableCollection);

  const playersById = useMemo(
    () =>
      allPlayers.reduce((acc, player) => {
        acc[player.id] = player;
        return acc;
      }, {} as Record<string, WithId<Player>>),
    [allPlayers]
  );

  const teamsById = useMemo(
    () =>
      allTeams.reduce((acc, tm) => {
        acc[tm.id] = tm;
        return acc;
      }, {} as Record<string, WithId<Team>>),
    [allTeams]
  );

  const leagueTableByPlayerId = useMemo(
    () =>
      (singleLeagueTable || []).reduce((acc, entry) => {
        acc[entry.playerId] = entry;
        return acc;
      }, {} as Record<string, LeagueEntry>),
    [singleLeagueTable]
  );

  const coopTableById = useMemo(
    () =>
      (coopLeagueTable || []).reduce((acc, e) => {
        acc[e.id] = e;
        return acc;
      }, {} as Record<string, WithId<CoOpLeagueEntry>>),
    [coopLeagueTable]
  );

  const div1MatchCount = useMemo(
    () => matches?.filter((m) => m.division !== 'div-2').length || 0,
    [matches]
  );
  const div2MatchCount = useMemo(
    () => matches?.filter((m) => m.division === 'div-2').length || 0,
    [matches]
  );

  const { groupedMatches, upcomingCount, completedCount, liveCount } = useMemo(() => {
    if (!matches || !activeSeason) {
      return {
        groupedMatches: { upcoming: {}, completed: {}, live: {} },
        upcomingCount: 0,
        completedCount: 0,
        liveCount: 0,
      };
    }

    const isCoop = activeSeason.type === 'Co-Op' || activeSeason.type === 'Co-Op Hybrid';
    const enrichedMatches = matches
      .map((match) => {
        let p1, p2, t1, t2, tid1, tid2, p1n1, p1n2, p2n1, p2n2;
        if (isCoop) {
          const e1 = coopTableById[match.player1Id];
          const e2 = coopTableById[match.player2Id];
          p1 = e1
            ? { name: e1.teamName, id: e1.id }
            : match.player1Id === 'TBD'
            ? { name: 'TBD', id: 'TBD' }
            : null;
          p2 = e2
            ? { name: e2.teamName, id: e2.id }
            : match.player2Id === 'TBD'
            ? { name: 'TBD', id: 'TBD' }
            : null;
          tid1 = e1?.player1TeamId;
          tid2 = e2?.player1TeamId;
          t1 = tid1 ? teamsById[tid1] : null;
          t2 = tid2 ? teamsById[tid2] : null;
          p1n1 = e1?.player1Name;
          p1n2 = e1?.player2Name;
          p2n1 = e2?.player1Name;
          p2n2 = e2?.player2Name;
        } else {
          const e1 = leagueTableByPlayerId[match.player1Id];
          const e2 = leagueTableByPlayerId[match.player2Id];
          p1 = e1
            ? { name: e1.playerName, id: e1.playerId }
            : match.player1Id === 'TBD'
            ? { name: 'TBD', id: 'TBD' }
            : playersById[match.player1Id] || null;
          p2 = e2
            ? { name: e2.playerName, id: e2.playerId }
            : match.player2Id === 'TBD'
            ? { name: 'TBD', id: 'TBD' }
            : playersById[match.player2Id] || null;
          tid1 = e1 ? e1.teamId : playersById[match.player1Id]?.teamId;
          tid2 = e2 ? e2.teamId : playersById[match.player2Id]?.teamId;
          t1 = tid1 ? teamsById[tid1] : null;
          t2 = tid2 ? teamsById[tid2] : null;
        }
        if (!p1 || !p2) return null;
        return {
          ...match,
          player1: p1,
          player2: p2,
          team1: t1,
          team2: t2,
          teamId1: tid1,
          teamId2: tid2,
          p1n1,
          p1n2,
          p2n1,
          p2n2,
        };
      })
      .filter(Boolean) as any[];

    const filtered = enrichedMatches.filter((m) => {
      if (activeSeason?.hasDivisions && divisionFilter !== 'all') {
        if (divisionFilter === 'div-1' && m.division === 'div-2') return false;
        if (divisionFilter === 'div-2' && m.division !== 'div-2') return false;
      }
      if (searchTerm.trim()) {
        const terms = searchTerm.toLowerCase().split(' ').filter(Boolean);
        const pn1 = m.player1?.name.toLowerCase() || '';
        const pn2 = m.player2?.name.toLowerCase() || '';
        const tn1 = m.team1?.name?.toLowerCase() || '';
        const tn2 = m.team2?.name?.toLowerCase() || '';
        if (
          !terms.every(
            (term) =>
              pn1.includes(term) || pn2.includes(term) || tn1.includes(term) || tn2.includes(term)
          )
        ) {
          return false;
        }
      }
      if (
        hasPlayoffs &&
        !m.isCompleted &&
        m.status !== 'Live' &&
        (m.round === 'Group' || !m.round)
      ) {
        return false;
      }
      return true;
    });

    const grouped = filtered.reduce(
      (acc, m) => {
        const rd = m.round || 'Group';
        const st = m.isCompleted ? 'completed' : m.status === 'Live' ? 'live' : 'upcoming';
        if (!acc[st][rd]) acc[st][rd] = [];
        acc[st][rd].push(m);
        return acc;
      },
      {
        upcoming: {} as Record<string, any[]>,
        completed: {} as Record<string, any[]>,
        live: {} as Record<string, any[]>,
      }
    );

    const sortRounds = (entries: [string, any[]][]) =>
      entries.sort(([rdA], [rdB]) => (ROUND_ORDER[rdB] || 99) - (ROUND_ORDER[rdA] || 99));

    const upcomingSorted: Record<string, any[]> = {};
    sortRounds(Object.entries(grouped.upcoming)).forEach(([rd, ms]) => {
      upcomingSorted[rd] = ms.sort((a, b) => b.matchDate.toMillis() - a.matchDate.toMillis());
    });

    const completedSorted: Record<string, any[]> = {};
    sortRounds(Object.entries(grouped.completed)).forEach(([rd, ms]) => {
      completedSorted[rd] = ms.sort((a, b) => b.matchDate.toMillis() - a.matchDate.toMillis());
    });

    const liveSorted: Record<string, any[]> = {};
    sortRounds(Object.entries(grouped.live)).forEach(([rd, ms]) => {
      liveSorted[rd] = ms.sort((a, b) => b.matchDate.toMillis() - a.matchDate.toMillis());
    });

    return {
      groupedMatches: {
        upcoming: upcomingSorted,
        completed: completedSorted,
        live: liveSorted,
      },
      upcomingCount: Object.values(grouped.upcoming).flat().length,
      completedCount: Object.values(grouped.completed).flat().length,
      liveCount: Object.values(grouped.live).flat().length,
    };
  }, [
    matches,
    playersById,
    teamsById,
    searchTerm,
    activeSeason,
    coopTableById,
    leagueTableByPlayerId,
    hasPlayoffs,
    divisionFilter,
  ]);

  // Auto-select most relevant tab when season changes
  useEffect(() => {
    if (liveCount > 0) {
      setStatusTab('live');
    } else if (upcomingCount > 0) {
      setStatusTab('upcoming');
    } else if (completedCount > 0) {
      setStatusTab('completed');
    }
  }, [activeSeasonId, liveCount > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeRoundKeys = useMemo(() => {
    const bucket = groupedMatches[statusTab] || {};
    return Object.keys(bucket);
  }, [groupedMatches, statusTab]);

  useEffect(() => {
    if (roundFilter !== 'all' && !activeRoundKeys.includes(roundFilter)) {
      setRoundFilter('all');
    }
  }, [activeRoundKeys, roundFilter]);

  if (isLoadingMatches) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-6">
        <div className="relative">
          <div
            className="absolute -inset-8 rounded-full blur-3xl animate-pulse"
            style={{ backgroundColor: `${theme.primaryHex}33` }}
          />
          <Zap className="w-14 h-14 sm:w-16 sm:h-16 animate-spin" style={{ color: theme.primaryHex }} />
        </div>
        <p
          className="text-xs font-black tracking-[0.35em] uppercase animate-pulse"
          style={{ color: theme.primaryHex }}
        >
          Syncing Tactical Data Hub...
        </p>
      </div>
    );
  }

  if (!matches || matches.length === 0) {
    return (
      <div className="border-2 border-dashed border-white/10 rounded-[24px] sm:rounded-3xl p-10 sm:p-20 text-center bg-black/30 backdrop-blur-md animate-in fade-in zoom-in-95 duration-700 max-w-4xl mx-auto">
        <Swords className="w-16 h-16 sm:w-24 sm:h-24 text-white/10 mx-auto mb-5 sm:mb-8" />
        <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight uppercase">
          {t('no_fixtures_generated_title')}
        </h2>
        <p className="text-white/45 mt-3 max-w-sm mx-auto font-semibold uppercase text-xs tracking-wider leading-relaxed">
          {t('no_fixtures_generated_desc')}
        </p>
      </div>
    );
  }

  const filterRoundEntries = (bucket: Record<string, any[]>) => {
    const entries = Object.entries(bucket);
    if (roundFilter === 'all') return entries;
    return entries.filter(([rd]) => rd === roundFilter);
  };

  return (
    <div className="space-y-5 sm:space-y-10">
      {/* DESKTOP MULTI-DIVISION SWITCHER & COCKPIT SEARCH (md: and up — Preserved) */}
      {activeSeason?.hasDivisions && (
        <div className="hidden md:flex justify-center -mb-4 animate-in fade-in zoom-in-95 duration-500">
          <div className="inline-flex p-1.5 rounded-full bg-black/70 border border-white/10 backdrop-blur-2xl gap-2 shadow-[0_15px_40px_rgba(0,0,0,0.8)]">
            <button
              type="button"
              onClick={() => setDivisionFilter('all')}
              className={cn(
                'px-6 py-2 rounded-full text-xs font-black uppercase tracking-wider transition-all duration-300',
                divisionFilter === 'all'
                  ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.4)]'
                  : 'text-white/50 hover:text-white'
              )}
            >
              Semua ({matches?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setDivisionFilter('div-1')}
              className={cn(
                'px-6 py-2 rounded-full text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5',
                divisionFilter === 'div-1'
                  ? 'bg-emerald-400 text-black shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                  : 'text-emerald-400/70 hover:text-emerald-300'
              )}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
              {activeSeason.division1Name || 'Divisi 1'} ({div1MatchCount})
            </button>
            <button
              type="button"
              onClick={() => setDivisionFilter('div-2')}
              className={cn(
                'px-6 py-2 rounded-full text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5',
                divisionFilter === 'div-2'
                  ? 'bg-amber-400 text-black shadow-[0_0_20px_rgba(251,191,36,0.4)]'
                  : 'text-amber-400/70 hover:text-amber-300'
              )}
            >
              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block animate-pulse" />
              {activeSeason.division2Name || 'Divisi 2'} ({div2MatchCount})
            </button>
          </div>
        </div>
      )}

      {/* DESKTOP AERODYNAMIC SEARCH HUB (md: and up) */}
      <div className="hidden md:block relative max-w-3xl mx-auto group/search">
        <div
          className="absolute -inset-2 rounded-full blur-2xl opacity-0 group-hover/search:opacity-40 transition-opacity duration-700 pointer-events-none"
          style={{ backgroundColor: theme.primaryHex }}
        />
        <div
          className="relative flex items-center bg-black/70 border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.8)] backdrop-blur-3xl overflow-hidden rounded-full p-2 pl-3 transition-all duration-500"
          style={{ borderColor: `${theme.primaryHex}35` }}
        >
          <div
            className="h-14 w-14 rounded-full flex items-center justify-center shrink-0 relative z-10 transition-transform duration-300 group-hover/search:scale-105"
            style={{
              background: `linear-gradient(135deg, ${theme.primaryHex}, ${theme.secondaryHex})`,
              color: theme.themeKey === 'crimson' ? '#ffffff' : '#000000',
              boxShadow: `0 0 25px ${theme.glowRgba}`,
            }}
          >
            <Search className="h-6 w-6" />
          </div>
          <Input
            type="text"
            placeholder="SEARCH BATTLE NODE / UNIT..."
            className="flex-1 h-14 bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 text-xl font-black tracking-tight uppercase placeholder:text-white/20 transition-all relative z-10 px-6 text-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="mr-3 h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/70"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* STICKY MOBILE LIQUID GLASS FILTER & ROUND PILL SCROLLER      */}
      {/* ============================================================ */}
      <Tabs
        value={statusTab}
        onValueChange={(val) => {
          triggerHaptic('selection');
          setStatusTab(val as 'live' | 'upcoming' | 'completed');
        }}
        className="w-full"
      >
        <div className="sticky top-[calc(56px+env(safe-area-inset-top))] md:static z-30 -mx-2.5 px-2.5 py-2.5 md:mx-0 md:p-0 liquid-glass-bar md:bg-transparent md:border-0 md:shadow-none md:backdrop-blur-none space-y-2.5 md:space-y-4 mb-4 sm:mb-8">
          {/* Mobile Compact iOS Spotlight Search (< md) */}
          <div className="md:hidden relative flex items-center bg-white/[0.06] border border-white/[0.12] rounded-2xl px-3 h-10">
            <Search className="w-4 h-4 shrink-0 mr-2" style={{ color: theme.primaryHex }} />
            <Input
              type="text"
              placeholder={t('search_by_player_or_team')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 h-full bg-transparent border-0 p-0 text-base font-semibold text-white placeholder:text-white/35 focus-visible:ring-0 focus-visible:ring-offset-0"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSearchTerm('');
                }}
                aria-label="Clear search"
                className="h-6 w-6 rounded-full bg-white/15 flex items-center justify-center text-white/80 active:scale-90"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Segmented Control (LIVE / QUEUE / HISTORY) */}
          <div className="flex justify-center">
            <TabsList className="grid grid-cols-3 w-full max-w-2xl h-10 sm:h-16 bg-white/[0.04] md:bg-black/80 p-1 sm:p-2 border border-white/[0.12] relative overflow-hidden backdrop-blur-2xl rounded-xl sm:rounded-full md:shadow-[0_12px_40px_rgba(0,0,0,0.8)] gap-1">
              <TabsTrigger
                value="live"
                className={cn(
                  'relative h-full font-black uppercase tracking-tight sm:tracking-[0.15em] text-[11px] sm:text-xs md:text-sm transition-all duration-300 rounded-lg sm:rounded-full px-1.5 sm:px-3',
                  theme.tabsActiveBg,
                  'data-[state=inactive]:text-white/55 data-[state=inactive]:hover:text-white'
                )}
              >
                <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2 truncate">
                  <Radio
                    className={cn(
                      'w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0',
                      liveCount > 0 && 'animate-pulse text-red-500'
                    )}
                  />
                  <span className="truncate">LIVE</span>
                  <span
                    className="text-[10px] sm:text-xs font-black px-1.5 py-0.2 rounded-full bg-black/40 shrink-0 tabular-nums"
                    suppressHydrationWarning
                  >
                    {liveCount}
                  </span>
                </span>
              </TabsTrigger>

              <TabsTrigger
                value="upcoming"
                className={cn(
                  'relative h-full font-black uppercase tracking-tight sm:tracking-[0.15em] text-[11px] sm:text-xs md:text-sm transition-all duration-300 rounded-lg sm:rounded-full px-1.5 sm:px-3',
                  theme.tabsActiveBg,
                  'data-[state=inactive]:text-white/55 data-[state=inactive]:hover:text-white'
                )}
              >
                <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2 truncate">
                  <Scan className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="truncate">JADWAL</span>
                  <span
                    className="text-[10px] sm:text-xs font-black px-1.5 py-0.2 rounded-full bg-black/40 shrink-0 tabular-nums"
                    suppressHydrationWarning
                  >
                    {upcomingCount}
                  </span>
                </span>
              </TabsTrigger>

              <TabsTrigger
                value="completed"
                className={cn(
                  'relative h-full font-black uppercase tracking-tight sm:tracking-[0.15em] text-[11px] sm:text-xs md:text-sm transition-all duration-300 rounded-lg sm:rounded-full px-1.5 sm:px-3',
                  theme.tabsActiveBg,
                  'data-[state=inactive]:text-white/55 data-[state=inactive]:hover:text-white'
                )}
              >
                <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2 truncate">
                  <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="truncate">SELESAI</span>
                  <span
                    className="text-[10px] sm:text-xs font-black px-1.5 py-0.2 rounded-full bg-black/40 shrink-0 tabular-nums"
                    suppressHydrationWarning
                  >
                    {completedCount}
                  </span>
                </span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Horizontal Thumb-Friendly Pill Scroller (Division + Round/Matchday Filter) */}
          {(activeSeason?.hasDivisions || activeRoundKeys.length > 1) && (
            <div className="flex items-center md:justify-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {/* Mobile Division Pills */}
              {activeSeason?.hasDivisions && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setDivisionFilter('all');
                    }}
                    className={cn(
                      'md:hidden shrink-0 h-8 px-3 rounded-full text-[11px] font-bold uppercase tracking-wider border transition-all ios-spring active:scale-95',
                      divisionFilter === 'all'
                        ? 'bg-white text-black border-white shadow-sm'
                        : 'bg-white/[0.05] text-white/65 border-white/10'
                    )}
                  >
                    Semua Divisi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setDivisionFilter('div-1');
                    }}
                    className={cn(
                      'md:hidden shrink-0 h-8 px-3 rounded-full text-[11px] font-bold uppercase tracking-wider border transition-all ios-spring active:scale-95',
                      divisionFilter === 'div-1'
                        ? 'bg-emerald-400 text-black border-emerald-300 shadow-sm'
                        : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                    )}
                  >
                    {activeSeason.division1Name || 'Divisi 1'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setDivisionFilter('div-2');
                    }}
                    className={cn(
                      'md:hidden shrink-0 h-8 px-3 rounded-full text-[11px] font-bold uppercase tracking-wider border transition-all ios-spring active:scale-95',
                      divisionFilter === 'div-2'
                        ? 'bg-amber-400 text-black border-amber-300 shadow-sm'
                        : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                    )}
                  >
                    {activeSeason.division2Name || 'Divisi 2'}
                  </button>
                  {activeRoundKeys.length > 1 && (
                    <div className="md:hidden w-px h-5 bg-white/15 shrink-0 mx-0.5" />
                  )}
                </>
              )}

              {/* Dynamic Round / Stage Pills */}
              {activeRoundKeys.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setRoundFilter('all');
                    }}
                    style={
                      roundFilter === 'all'
                        ? {
                            backgroundColor: theme.primaryHex,
                            color: theme.themeKey === 'crimson' ? '#ffffff' : '#000000',
                            borderColor: theme.primaryHex,
                          }
                        : undefined
                    }
                    className={cn(
                      'shrink-0 h-8 px-3.5 rounded-full text-[11px] font-bold uppercase tracking-wider border transition-all ios-spring active:scale-95',
                      roundFilter === 'all'
                        ? 'shadow-sm'
                        : 'bg-white/[0.05] text-white/65 border-white/10 hover:text-white'
                    )}
                  >
                    Semua Babak
                  </button>

                  {activeRoundKeys.map((rd) => {
                    const isSelected = roundFilter === rd;
                    return (
                      <button
                        key={rd}
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setRoundFilter(rd);
                        }}
                        style={
                          isSelected
                            ? {
                                backgroundColor: theme.primaryHex,
                                color: theme.themeKey === 'crimson' ? '#ffffff' : '#000000',
                                borderColor: theme.primaryHex,
                              }
                            : undefined
                        }
                        className={cn(
                          'shrink-0 h-8 px-3.5 rounded-full text-[11px] font-bold uppercase tracking-wider border transition-all ios-spring active:scale-95',
                          isSelected
                            ? 'shadow-sm'
                            : 'bg-white/[0.05] text-white/65 border-white/10 hover:text-white'
                        )}
                      >
                        {ROUND_SHORT_LABELS[rd] || rd}
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </div>

        {upcomingCount === 0 && completedCount === 0 && liveCount === 0 && searchTerm ? (
          <div className="text-center py-16 flex flex-col items-center gap-4 rounded-3xl bg-black/40 border border-white/10 p-8 max-w-xl mx-auto backdrop-blur-xl">
            <Activity className="w-12 h-12 text-white/30" />
            <h2 className="text-base sm:text-xl font-black uppercase tracking-[0.2em] text-white/65">
              {t('no_matches_found')}
            </h2>
          </div>
        ) : (
          <>
            <TabsContent value="live" className="mt-0 focus-visible:ring-0 outline-none">
              <div className="space-y-8 sm:space-y-12">
                {filterRoundEntries(groupedMatches.live).map(([rd, rms]) => (
                  <section
                    key={`live-${rd}`}
                    className="animate-in fade-in slide-in-from-bottom-4 duration-500"
                  >
                    <div className="flex items-center gap-3 sm:gap-6 w-full max-w-4xl mx-auto mb-3.5 sm:mb-6 px-1 sm:px-4">
                      <div className="h-px sm:h-0.5 flex-1 bg-gradient-to-r from-transparent via-red-500/40 to-red-500 rounded-full" />
                      <div className="flex items-center gap-2 sm:flex-col shrink-0">
                        <h3 className="font-headline text-base sm:text-2xl font-black tracking-wider sm:tracking-widest text-white uppercase">
                          {ROUND_LABELS[rd] || rd}
                        </h3>
                        <Badge
                          variant="outline"
                          className="text-[9.5px] font-black uppercase tracking-widest border-red-500/40 text-red-400 py-0.5 h-5 sm:h-6 animate-pulse bg-red-500/10 px-2.5 sm:px-4 rounded-full"
                        >
                          LIVE
                        </Badge>
                      </div>
                      <div className="h-px sm:h-0.5 flex-1 bg-gradient-to-l from-transparent via-red-500/40 to-red-500 rounded-full" />
                    </div>
                    <div className="space-y-3 sm:space-y-5">
                      {rms.map((m) => (
                        <MatchRow
                          key={m.id}
                          match={m}
                          onEditMatch={onEditMatch}
                          onRevertMatch={onRevertMatch}
                          onQuickUpdate={onQuickUpdate}
                          onShareMatch={onShareMatch}
                          isAdmin={isAdmin}
                          activeSeason={activeSeason}
                          hasPlayoffs={hasPlayoffs}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                {liveCount === 0 && (
                  <div className="text-center py-16 sm:py-24 opacity-40 flex flex-col items-center gap-3 rounded-3xl bg-black/30 border border-white/5 p-8 max-w-xl mx-auto">
                    <Radio className="w-12 h-12 sm:w-16 sm:h-16 text-white/40" />
                    <p className="text-xs sm:text-sm font-black uppercase tracking-[0.25em] text-white/70">
                      Tidak ada pertandingan Live saat ini
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="upcoming" className="mt-0 focus-visible:ring-0 outline-none">
              <div className="space-y-8 sm:space-y-12">
                {filterRoundEntries(groupedMatches.upcoming).map(([rd, rms]) => (
                  <section
                    key={`upcoming-${rd}`}
                    className="animate-in fade-in slide-in-from-bottom-4 duration-500"
                  >
                    <div className="flex items-center gap-3 sm:gap-6 w-full max-w-4xl mx-auto mb-3.5 sm:mb-6 px-1 sm:px-4">
                      <div
                        className="h-px sm:h-0.5 flex-1 rounded-full"
                        style={{
                          background: `linear-gradient(to right, transparent, ${theme.primaryHex}66, ${theme.primaryHex})`,
                        }}
                      />
                      <div className="flex items-center gap-2 sm:flex-col shrink-0">
                        <h3 className="font-headline text-base sm:text-2xl font-black tracking-wider sm:tracking-widest text-white uppercase">
                          {ROUND_LABELS[rd] || rd}
                        </h3>
                        <Badge
                          variant="outline"
                          className="text-[9.5px] font-black uppercase tracking-wider py-0.5 h-5 sm:h-6 px-2.5 sm:px-4 rounded-full border shadow-sm tabular-nums"
                          style={{
                            borderColor: `${theme.primaryHex}40`,
                            color: theme.primaryHex,
                            backgroundColor: `${theme.primaryHex}15`,
                          }}
                        >
                          {rms.length} Laga
                        </Badge>
                      </div>
                      <div
                        className="h-px sm:h-0.5 flex-1 rounded-full"
                        style={{
                          background: `linear-gradient(to left, transparent, ${theme.primaryHex}66, ${theme.primaryHex})`,
                        }}
                      />
                    </div>
                    <div className="space-y-3 sm:space-y-5">
                      {rms.map((m) => (
                        <MatchRow
                          key={m.id}
                          match={m}
                          onEditMatch={onEditMatch}
                          onRevertMatch={onRevertMatch}
                          onQuickUpdate={onQuickUpdate}
                          onShareMatch={onShareMatch}
                          isAdmin={isAdmin}
                          activeSeason={activeSeason}
                          hasPlayoffs={hasPlayoffs}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                {upcomingCount === 0 && (
                  <div className="text-center py-16 sm:py-24 opacity-40 flex flex-col items-center gap-3 rounded-3xl bg-black/30 border border-white/5 p-8 max-w-xl mx-auto">
                    <Trophy className="w-12 h-12 sm:w-16 sm:h-16 text-white/40" />
                    <p className="text-xs sm:text-sm font-black uppercase tracking-[0.25em] text-white/70">
                      Seluruh jadwal laga telah dimainkan
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="completed" className="mt-0 focus-visible:ring-0 outline-none">
              <div className="space-y-8 sm:space-y-12">
                {filterRoundEntries(groupedMatches.completed).map(([rd, rms]) => (
                  <section
                    key={`completed-${rd}`}
                    className="animate-in fade-in slide-in-from-bottom-4 duration-500"
                  >
                    <div className="flex items-center gap-3 sm:gap-6 w-full max-w-4xl mx-auto mb-3.5 sm:mb-6 px-1 sm:px-4">
                      <div className="h-px sm:h-0.5 flex-1 bg-gradient-to-r from-transparent via-white/20 to-white/50 rounded-full" />
                      <div className="flex items-center gap-2 sm:flex-col shrink-0">
                        <h3 className="font-headline text-base sm:text-2xl font-black tracking-wider sm:tracking-widest text-white/85 uppercase">
                          {ROUND_LABELS[rd] || rd}
                        </h3>
                        <Badge
                          variant="outline"
                          className="text-[9.5px] font-black uppercase tracking-wider border-white/15 text-white/55 py-0.5 h-5 sm:h-6 px-2.5 sm:px-4 rounded-full tabular-nums"
                        >
                          {rms.length} FT
                        </Badge>
                      </div>
                      <div className="h-px sm:h-0.5 flex-1 bg-gradient-to-l from-transparent via-white/20 to-white/50 rounded-full" />
                    </div>
                    <div className="space-y-3 sm:space-y-5">
                      {rms.map((m) => (
                        <MatchRow
                          key={m.id}
                          match={m}
                          onEditMatch={onEditMatch}
                          onRevertMatch={onRevertMatch}
                          onQuickUpdate={onQuickUpdate}
                          onShareMatch={onShareMatch}
                          isAdmin={isAdmin}
                          activeSeason={activeSeason}
                          hasPlayoffs={hasPlayoffs}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                {completedCount === 0 && (
                  <div className="text-center py-16 sm:py-24 opacity-40 flex flex-col items-center gap-3 rounded-3xl bg-black/30 border border-white/5 p-8 max-w-xl mx-auto">
                    <Zap className="w-12 h-12 sm:w-16 sm:h-16 text-white/40" />
                    <p className="text-xs sm:text-sm font-black uppercase tracking-[0.25em] text-white/70">
                      Belum ada hasil pertandingan selesai
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
});
