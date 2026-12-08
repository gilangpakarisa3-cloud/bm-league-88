'use client';

import { useState, useMemo } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { Player, Team, WithId, SeasonRecord } from '@/lib/types';
import { useCollection, deleteDocumentNonBlocking } from '@/firebase';
import { useFirestore, useMemoFirebase } from '@/firebase/provider';
import { collection, doc } from 'firebase/firestore';
import { Skeleton } from './ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useTranslation } from '@/hooks/use-translation';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import { Button } from './ui/button';
import {
  User,
  Pencil,
  Trash2,
  Shield,
  Trophy,
  Target,
  Zap,
  Activity,
  Users,
  Scan,
  Star,
  Medal,
  Binary,
  Search,
  LayoutGrid,
  ListOrdered,
  Flame,
  Gauge,
  Sparkles,
  TrendingUp,
  X,
  Crosshair,
  Crown
} from 'lucide-react';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';
import { Progress } from './ui/progress';
import { Input } from './ui/input';
import { PlayerHoloCard } from './player/player-holo-card';
import { PlayerMobilePod } from './player/player-mobile-pod';
import { PlayerTelemetryTable } from './player/player-telemetry-table';
import { enrichPlayersWithMmrData, TIER_STYLES } from '@/lib/mmr';
import { useGlobalSeasonTheme } from '@/context/season-theme-context';
import type { CareerSortKey } from './player/player-telemetry-table';
import { triggerHaptic } from '@/lib/haptics';

export { PlayerHoloCard } from './player/player-holo-card';
export { PlayerMobilePod } from './player/player-mobile-pod';
export { PlayerTelemetryTable } from './player/player-telemetry-table';
export type { CareerSortKey } from './player/player-telemetry-table';

interface PlayerListProps {
  onEdit: (player: WithId<Player>) => void;
  isAdmin: boolean;
  withAdminCheck: (action: () => void) => void;
  onStatsUpdate?: (stats: { totalPlayers: number; avgMmr: number; totalGoals: number; activeClubs: number }) => void;
}

export function PlayerList({ onEdit, isAdmin, withAdminCheck }: PlayerListProps) {
  const { toast } = useToast();
  const { t } = useTranslation();
  const { theme } = useGlobalSeasonTheme();
  const [deletingPlayer, setDeletingPlayer] = useState<WithId<Player> | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTier, setSelectedTier] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [careerSortKey, setCareerSortKey] = useState<CareerSortKey>('mmr');

  const firestore = useFirestore();

  const playersCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'players') : null),
    [firestore]
  );
  const { data: players, isLoading: isLoadingPlayers } = useCollection<Player>(playersCollection);

  const teamsCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'teams') : null),
    [firestore]
  );
  const { data: teams, isLoading: isLoadingTeams } = useCollection<Team>(teamsCollection);

  const hallOfFameCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'hallOfFame') : null),
    [firestore]
  );
  const { data: hallOfFame } = useCollection<SeasonRecord>(hallOfFameCollection);

  // Enrich all players with dynamic MMR, peak MMR, career win rate, and ranks
  const playersWithRanks = useMemo(() => {
    return enrichPlayersWithMmrData(players, hallOfFame);
  }, [players, hallOfFame]);

  const teamsById = useMemo(() => {
    if (!teams) return {};
    return teams.reduce((acc, team) => {
      acc[team.id] = team;
      return acc;
    }, {} as Record<string, WithId<Team>>);
  }, [teams]);

  // Defined Tiers configuration based on MMR (Tier N/C dihapus)
  const tiersConfig = useMemo(() => {
    if (playersWithRanks.length === 0) return [];

    return [
      {
        ...TIER_STYLES.LEGEND,
        players: playersWithRanks.filter(p => p.tierId === 'LEGEND'),
      },
      {
        ...TIER_STYLES.TOP_PLAYER,
        players: playersWithRanks.filter(p => p.tierId === 'TOP_PLAYER'),
      },
      {
        ...TIER_STYLES.REGULER,
        players: playersWithRanks.filter(p => p.tierId === 'REGULER'),
      },
      {
        ...TIER_STYLES.AMATEUR,
        players: playersWithRanks.filter(p => p.tierId === 'AMATEUR'),
      },
    ];
  }, [playersWithRanks]);

  // Overall league quick stats
  const leagueMetrics = useMemo(() => {
    const totalPlayers = playersWithRanks.length;
    if (totalPlayers === 0) {
      return {
        totalPlayers: 0,
        calibratedCount: 0,
        calibratedPct: 0,
        avgMmr: 0,
        totalGoals: 0,
        goalsPerMatch: '0.0',
        activeClubs: 0,
        highestMmr: 0,
        topPlayerName: null as string | null,
      };
    }

    const calibratedPlayers = playersWithRanks.filter(p => p.isCalibrated);
    const calibratedCount = calibratedPlayers.length;
    const calibratedPct = Math.round((calibratedCount / totalPlayers) * 1000) / 10;
    const avgMmr = calibratedCount > 0
      ? Math.round(calibratedPlayers.reduce((acc, p) => acc + p.mmrRating, 0) / calibratedCount)
      : 0;
    const totalGoals = playersWithRanks.reduce((acc, p) => acc + (p.overallGoalsFor || 0), 0);
    const totalMatches = playersWithRanks.reduce((acc, p) => acc + (p.overallPlayed || 0), 0);
    const goalsPerMatch = totalMatches > 0 ? (totalGoals / totalMatches).toFixed(1) : '0.0';
    const uniqueTeams = new Set(playersWithRanks.map(p => p.teamId).filter(Boolean)).size;
    const highestMmr = calibratedCount > 0 ? Math.round(calibratedPlayers[0]?.mmrRating || 0) : 0;
    const topPlayerName = calibratedCount > 0 ? calibratedPlayers[0]?.name || null : null;

    return {
      totalPlayers,
      calibratedCount,
      calibratedPct,
      avgMmr,
      totalGoals,
      goalsPerMatch,
      activeClubs: uniqueTeams,
      highestMmr,
      topPlayerName,
    };
  }, [playersWithRanks]);

  // Filtered players based on search query and selected tier
  const filteredTiers = useMemo(() => {
    return tiersConfig.map(tier => {
      if (selectedTier !== 'ALL' && tier.id !== selectedTier) {
        return { ...tier, players: [] };
      }

      const matching = tier.players.filter(p => {
        const team = p.teamId ? teamsById[p.teamId] : null;
        const q = searchQuery.toLowerCase().trim();
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (team && team.name.toLowerCase().includes(q))
        );
      });

      return { ...tier, players: matching };
    }).filter(tier => tier.players.length > 0);
  }, [tiersConfig, selectedTier, searchQuery, teamsById]);

  const allFilteredPlayers = useMemo(() => {
    return filteredTiers.flatMap(t => t.players);
  }, [filteredTiers]);

  const topThreePlayers = useMemo(() => {
    return playersWithRanks
      .filter(p => p.isCalibrated && p.rank !== null && p.rank <= 3)
      .sort((a, b) => (a.rank || 99) - (b.rank || 99))
      .slice(0, 3);
  }, [playersWithRanks]);

  // Overall Career Standings sort for Table view
  const sortedTablePlayers = useMemo(() => {
    return [...allFilteredPlayers].sort((a, b) => {
      if (careerSortKey === 'mmr') {
        return (b.mmrRating || 0) - (a.mmrRating || 0) || (b.overallPlayed || 0) - (a.overallPlayed || 0) || (b.winRate || 0) - (a.winRate || 0);
      }
      if (careerSortKey === 'pts') {
        const ptsA = ((a.overallWin || 0) * 3) + (a.overallDraw || 0);
        const ptsB = ((b.overallWin || 0) * 3) + (b.overallDraw || 0);
        const gdA = (a.overallGoalsFor || 0) - (a.overallGoalsAgainst || 0);
        const gdB = (b.overallGoalsFor || 0) - (b.overallGoalsAgainst || 0);
        return ptsB - ptsA || gdB - gdA || (b.overallGoalsFor || 0) - (a.overallGoalsFor || 0) || (b.mmrRating || 0) - (a.mmrRating || 0);
      }
      if (careerSortKey === 'goals') {
        return (b.overallGoalsFor || 0) - (a.overallGoalsFor || 0) || (b.mmrRating || 0) - (a.mmrRating || 0);
      }
      if (careerSortKey === 'gd') {
        const gdA = (a.overallGoalsFor || 0) - (a.overallGoalsAgainst || 0);
        const gdB = (b.overallGoalsFor || 0) - (b.overallGoalsAgainst || 0);
        return gdB - gdA || (b.overallGoalsFor || 0) - (a.overallGoalsFor || 0) || (b.mmrRating || 0) - (a.mmrRating || 0);
      }
      if (careerSortKey === 'winrate') {
        return (b.winRate || 0) - (a.winRate || 0) || (b.overallWin || 0) - (a.overallWin || 0) || (b.mmrRating || 0) - (a.mmrRating || 0);
      }
      if (careerSortKey === 'played') {
        return (b.overallPlayed || 0) - (a.overallPlayed || 0) || (b.mmrRating || 0) - (a.mmrRating || 0);
      }
      if (careerSortKey === 'titles') {
        const titlesA = a.titlesWon?.length || 0;
        const titlesB = b.titlesWon?.length || 0;
        return titlesB - titlesA || (b.mmrRating || 0) - (a.mmrRating || 0);
      }
      return (b.mmrRating || 0) - (a.mmrRating || 0);
    });
  }, [allFilteredPlayers, careerSortKey]);

  const handleDelete = () => {
    if (!firestore || !deletingPlayer) return;
    const playerRef = doc(firestore, 'players', deletingPlayer.id);
    deleteDocumentNonBlocking(playerRef);
    toast({
      title: t('player_deleted_title'),
      description: t('player_deleted_list_desc', { playerName: deletingPlayer.name }),
    });
    setDeletingPlayer(null);
  };

  const confirmDelete = (player: WithId<Player>) => {
    withAdminCheck(() => {
      setDeletingPlayer(player);
    });
  };

  const isLoading = isLoadingPlayers || isLoadingTeams;

  if (isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-32 sm:h-28 w-full rounded-2xl sm:rounded-3xl bg-white/5 border border-white/10" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-[460px] rounded-3xl bg-white/5 border border-white/10" />
          ))}
        </div>
      </div>
    );
  }

  if (playersWithRanks.length === 0) {
    return (
      <div className="w-full overflow-hidden rounded-3xl border border-dashed border-white/15 bg-black/60 p-16 text-center backdrop-blur-2xl">
        <Users className="w-16 h-16 text-white/20 mx-auto mb-4 animate-pulse" />
        <h2 className="text-xl font-black text-white/70 uppercase tracking-widest">{t('no_players_found_title')}</h2>
        <p className="text-xs font-bold text-white/40 mt-2 uppercase tracking-tight">
          {t('no_players_found_desc')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* F1 / Esports Cockpit Telemetry Strip */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/15 bg-black/75 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
        {/* Subtle top accent laser */}
        <div
          className="absolute inset-x-0 top-0 h-[1px] opacity-60 pointer-events-none"
          style={{
            background: `linear-gradient(90deg, transparent, ${theme.primaryHex}, transparent)`,
          }}
        />

        {/* Top Status Ribbon */}
        <div className="px-3.5 sm:px-5 py-2 bg-white/[0.03] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-xs">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary shadow-[0_0_8px_rgba(204,253,1,0.9)]" />
            </span>
            <span className="font-mono font-black uppercase tracking-[0.2em] text-primary">
              LIVE SQUAD TELEMETRY
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px] sm:text-[11px] font-bold text-white/50">
            <span className="hidden sm:inline">{leagueMetrics.activeClubs} KLUB AKTIF</span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span>
              CALIBRATION:{' '}
              <strong className="text-white/90 tabular-nums">{leagueMetrics.calibratedPct}%</strong>
            </span>
          </div>
        </div>

        {/* 4-Column Divided Cockpit Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {/* 1. ROSTER */}
          <div className="p-3.5 sm:p-4 lg:p-5 border-r border-b lg:border-b-0 border-white/10 flex items-center gap-3 sm:gap-3.5 group hover:bg-primary/[0.04] transition-colors">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 drop-shadow-[0_0_8px_rgba(204,253,1,0.35)]" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  pathLength={100}
                  fill="none"
                  className="stroke-primary transition-all duration-700"
                  strokeWidth="3"
                  strokeDasharray={`${Math.min(100, leagueMetrics.calibratedPct)} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-[10px] font-mono font-black text-primary tabular-nums">
                {Math.round(leagueMetrics.calibratedPct)}%
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.15em] text-white/45">
                <span>ROSTER</span>
                <Users className="w-3 h-3 text-primary/80" />
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-2xl sm:text-3xl font-black text-white tracking-tighter tabular-nums leading-none">
                  {leagueMetrics.totalPlayers}
                </span>
                <span className="text-[10px] font-black uppercase text-primary tracking-wider">ACTIVE</span>
              </div>
              <div className="text-[10px] font-mono text-white/40 truncate mt-1">
                {leagueMetrics.calibratedCount} Calibrated
              </div>
            </div>
          </div>

          {/* 2. PEAK MMR */}
          <div className="p-3.5 sm:p-4 lg:p-5 border-b lg:border-b-0 lg:border-r border-white/10 flex items-center gap-3 sm:gap-3.5 group hover:bg-yellow-400/[0.04] transition-colors">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 drop-shadow-[0_0_8px_rgba(250,204,21,0.4)]" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  pathLength={100}
                  fill="none"
                  stroke="#FACC15"
                  className="transition-all duration-700"
                  strokeWidth="3"
                  strokeDasharray={`${Math.min(100, (leagueMetrics.highestMmr / 2000) * 100)} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-[10px] font-mono font-black text-yellow-400">#1</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.15em] text-white/45">
                <span>PEAK MMR</span>
                <Trophy className="w-3 h-3 text-yellow-400/80" />
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-2xl sm:text-3xl font-black text-yellow-400 tracking-tighter tabular-nums leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  {leagueMetrics.highestMmr}
                </span>
                <span className="text-[10px] font-black uppercase text-white/40 tracking-wider">PTS</span>
              </div>
              <div className="text-[10px] font-mono text-yellow-400/70 truncate mt-1">
                {leagueMetrics.topPlayerName || 'Top Leader'}
              </div>
            </div>
          </div>

          {/* 3. RATA-RATA MMR */}
          <div className="p-3.5 sm:p-4 lg:p-5 border-r border-white/10 flex items-center gap-3 sm:gap-3.5 group hover:bg-accent/[0.04] transition-colors">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 drop-shadow-[0_0_8px_rgba(100,255,218,0.35)]" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  pathLength={100}
                  fill="none"
                  className="stroke-accent transition-all duration-700"
                  strokeWidth="3"
                  strokeDasharray={`${Math.min(100, (leagueMetrics.avgMmr / 2000) * 100)} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-[9px] font-mono font-black text-accent">AVG</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.15em] text-white/45">
                <span>RATA-RATA</span>
                <Gauge className="w-3 h-3 text-accent/80" />
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-2xl sm:text-3xl font-black text-white tracking-tighter tabular-nums leading-none">
                  {leagueMetrics.avgMmr}
                </span>
                <span className="text-[10px] font-black uppercase text-accent tracking-wider">MMR</span>
              </div>
              <div className="text-[10px] font-mono text-white/40 truncate mt-1">
                League Benchmark
              </div>
            </div>
          </div>

          {/* 4. TOTAL GOL */}
          <div className="p-3.5 sm:p-4 lg:p-5 flex items-center gap-3 sm:gap-3.5 group hover:bg-rose-500/[0.04] transition-colors">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 drop-shadow-[0_0_8px_rgba(244,63,94,0.4)]" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  pathLength={100}
                  fill="none"
                  stroke="#F43F5E"
                  className="transition-all duration-700"
                  strokeWidth="3"
                  strokeDasharray={`${Math.min(100, (parseFloat(leagueMetrics.goalsPerMatch) / 5) * 100)} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-[10px] font-mono font-black text-rose-400 tabular-nums">
                {leagueMetrics.goalsPerMatch}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.15em] text-white/45">
                <span>TOTAL GOL</span>
                <Flame className="w-3 h-3 text-rose-500/80" />
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-2xl sm:text-3xl font-black text-white tracking-tighter tabular-nums leading-none">
                  {leagueMetrics.totalGoals.toLocaleString()}
                </span>
                <span className="text-[10px] font-black uppercase text-rose-400 tracking-wider">GOALS</span>
              </div>
              <div className="text-[10px] font-mono text-rose-400/70 truncate mt-1">
                {leagueMetrics.goalsPerMatch} Gol / Match
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Liquid Glass Filter & View Controls */}
      <div className="sticky top-[calc(56px+env(safe-area-inset-top))] z-30 md:static flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 md:gap-4 p-3 md:p-4 rounded-2xl md:rounded-3xl border border-white/15 md:border-white/10 liquid-glass-bar md:bg-black/60 shadow-2xl md:shadow-none">
        <div className="flex items-center gap-2 flex-1">
          {/* Real-time Search Input */}
          <div className="relative flex-1 md:max-w-md group/search">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within/search:text-primary transition-colors" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari atlet atau klub..."
              className="h-11 md:h-12 pl-10 pr-10 bg-black/50 border-white/10 focus:border-primary/60 text-base md:text-xs font-bold text-white placeholder:text-white/35 rounded-xl md:rounded-2xl tracking-wide transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => { triggerHaptic('light'); setSearchQuery(''); }}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-white/50 hover:text-white transition-colors"
                aria-label="Hapus pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mobile Compact View Mode Toggle */}
          <div className="flex md:hidden items-center p-1 bg-black/60 border border-white/10 rounded-xl shrink-0">
            <button
              onClick={() => { triggerHaptic('light'); setViewMode('grid'); }}
              className={cn(
                "h-9 w-9 rounded-lg flex items-center justify-center transition-all",
                viewMode === 'grid'
                  ? "bg-primary text-black shadow-[0_0_15px_rgba(204,253,1,0.4)]"
                  : "text-white/50 hover:text-white"
              )}
              aria-label="Tampilan Kartu"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => { triggerHaptic('light'); setViewMode('table'); }}
              className={cn(
                "h-9 w-9 rounded-lg flex items-center justify-center transition-all",
                viewMode === 'table'
                  ? "bg-primary text-black shadow-[0_0_15px_rgba(204,253,1,0.4)]"
                  : "text-white/50 hover:text-white"
              )}
              aria-label="Tampilan Tabel"
            >
              <ListOrdered className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tier Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 md:pb-0">
          <button
            onClick={() => { triggerHaptic('light'); setSelectedTier('ALL'); }}
            className={cn(
              "min-h-[38px] px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all whitespace-nowrap flex items-center gap-2 shrink-0",
              selectedTier === 'ALL'
                ? "bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.4)]"
                : "bg-white/5 text-white/60 border-white/10 hover:border-white/30 hover:text-white"
            )}
          >
            <span>ALL</span>
            <span className={cn(
              "text-[10px] px-1.5 py-0.2 rounded-md font-mono",
              selectedTier === 'ALL' ? "bg-black text-white" : "bg-white/10 text-white/70"
            )}>
              {playersWithRanks.length}
            </span>
          </button>

          {tiersConfig.map(t => {
            const count = t.players.length;
            const isSelected = selectedTier === t.id;
            return (
              <button
                key={t.id}
                onClick={() => { triggerHaptic('light'); setSelectedTier(t.id); }}
                className={cn(
                  "min-h-[38px] px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all whitespace-nowrap flex items-center gap-2 shrink-0",
                  isSelected
                    ? cn(t.bgBadge, "border-transparent")
                    : cn("bg-white/5 border-white/10 hover:border-white/30 text-white/60 hover:", t.color)
                )}
              >
                <span>{t.title}</span>
                <span className={cn(
                  "text-[10px] px-1.5 py-0.2 rounded-md font-mono",
                  isSelected ? "bg-black text-white" : "bg-white/10 text-white/70"
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Desktop View Mode Toggle Switcher */}
        <div className="hidden md:flex items-center p-1 bg-black/60 border border-white/10 rounded-2xl shrink-0">
          <button
            onClick={() => setViewMode('grid')}
            className={cn(
              "p-2 rounded-xl text-xs font-black uppercase transition-all flex items-center gap-1.5",
              viewMode === 'grid'
                ? "bg-primary text-black shadow-[0_0_15px_rgba(204,253,1,0.4)]"
                : "text-white/40 hover:text-white"
            )}
            title="Tampilan Kartu Holo"
          >
            <LayoutGrid className="w-4 h-4" />
            <span className="hidden sm:inline text-[9px] tracking-widest">HOLO</span>
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={cn(
              "p-2 rounded-xl text-xs font-black uppercase transition-all flex items-center gap-1.5",
              viewMode === 'table'
                ? "bg-primary text-black shadow-[0_0_15px_rgba(204,253,1,0.4)]"
                : "text-white/40 hover:text-white"
            )}
            title="Tampilan Tabel Telemetri"
          >
            <ListOrdered className="w-4 h-4" />
            <span className="hidden sm:inline text-[9px] tracking-widest">TABEL</span>
          </button>
        </div>
      </div>

      {/* MOBILE SPOTLIGHT TOP-3 HOLO CAROUSEL (when unfiltered) */}
      {!searchQuery.trim() && selectedTier === 'ALL' && viewMode === 'grid' && topThreePlayers.length > 0 && (
        <div className="md:hidden space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-yellow-400" />
              <span className="text-[11px] font-black uppercase tracking-[0.18em] text-white/90">
                Top 3 Spotlight
              </span>
            </div>
            <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider">
              Geser &rarr;
            </span>
          </div>
          <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-3 px-3 pb-2">
            {topThreePlayers.map((player) => {
              const tier = tiersConfig.find(tc => tc.id === player.tierId) || tiersConfig[0];
              return (
                <div key={player.id} className="w-[84vw] max-w-[330px] shrink-0 snap-center">
                  <PlayerHoloCard
                    player={player}
                    team={player.teamId ? teamsById[player.teamId] : null}
                    tier={tier}
                    wonSeasons={hallOfFame?.filter(record => record.winnerPlayerId === player.id) || []}
                    isAdmin={isAdmin}
                    onEdit={onEdit}
                    onDelete={confirmDelete}
                    editLabel={t('edit_player_title')}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {allFilteredPlayers.length === 0 ? (
        <div className="w-full overflow-hidden rounded-3xl border border-white/10 bg-black/40 p-12 text-center backdrop-blur-xl">
          <Crosshair className="w-12 h-12 text-white/20 mx-auto mb-3 animate-spin-slow" />
          <h3 className="text-base font-black text-white uppercase tracking-widest">Tidak ada atlet yang cocok</h3>
          <p className="text-xs text-white/40 uppercase tracking-wider mt-1">Coba sesuaikan kata kunci pencarian atau filter tier Anda.</p>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW: Apex Holographic Athlete Cards */
        <div className="space-y-16">
          {filteredTiers.map((tier) => (
            <div key={tier.id} className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500">
              {/* Tier Section Header Banner */}
              <div className="flex items-center justify-between px-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-3">
                  <div className={cn("w-2.5 h-7 rounded-full", tier.hudBar)} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className={cn("text-2xl sm:text-3xl font-black uppercase  tracking-tighter leading-none", tier.color)}>
                        {tier.title}
                      </h2>
                      <Badge variant="outline" className={cn("text-[8px] font-black uppercase tracking-[0.25em] px-2 py-0.5 rounded-full border", tier.bgPill)}>
                        {tier.badgeTitle}
                      </Badge>
                    </div>
                    <span className="text-[9px] font-bold text-white/30 uppercase tracking-[0.3em]">
                      Tier Classification Division • {tier.players.length} Registered Contenders
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[9px] font-black text-white/40 uppercase tracking-widest font-mono">
                  <Scan className="w-3.5 h-3.5 text-primary animate-pulse" />
                  <span>HUD // SYNC_OK</span>
                </div>
              </div>

              {/* Mobile Cards List: Refined PlayerMobilePod */}
              <div className="md:hidden space-y-3">
                {tier.players.map((player) => (
                  <PlayerMobilePod
                    key={player.id}
                    player={player}
                    team={player.teamId ? teamsById[player.teamId] : null}
                    tier={tier}
                    wonSeasons={hallOfFame?.filter(record => record.winnerPlayerId === player.id) || []}
                    isAdmin={isAdmin}
                    onEdit={onEdit}
                    onDelete={confirmDelete}
                  />
                ))}
              </div>

              {/* Desktop Cards Grid */}
              <div className="hidden md:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {tier.players.map((player) => (
                  <PlayerHoloCard
                    key={player.id}
                    player={player}
                    team={player.teamId ? teamsById[player.teamId] : null}
                    tier={tier}
                    wonSeasons={hallOfFame?.filter(record => record.winnerPlayerId === player.id) || []}
                    isAdmin={isAdmin}
                    onEdit={onEdit}
                    onDelete={confirmDelete}
                    editLabel={t('edit_player_title')}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TABLE VIEW: The International (Hall of Aegis) - Overall Career Standings Matrix */
        <div className="space-y-4">
          {/* TI Broadcast Stage Header Bar */}
          <div className="overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 bg-gradient-to-r from-black/95 via-[#0A192F]/90 to-black/95 backdrop-blur-2xl shadow-[0_15px_50px_rgba(0,0,0,0.85)] p-4 sm:p-6 relative">
            {/* Top Laser Tracer */}
            <div
              className="absolute top-0 left-0 right-0 h-[2px]"
              style={{
                background: `linear-gradient(90deg, transparent, ${theme.primaryHex}, transparent)`,
                boxShadow: `0 0 20px ${theme.glowRgba || theme.primaryHex}`,
              }}
            />

            {/* Ambient Spotlight */}
            <div
              className="absolute -top-10 left-10 w-64 h-32 rounded-full blur-[70px] pointer-events-none opacity-20"
              style={{ backgroundColor: theme.primaryHex }}
            />

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3.5">
                <div
                  className="p-2.5 rounded-2xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${theme.primaryHex}1a`,
                    borderColor: `${theme.primaryHex}4d`,
                    color: theme.primaryHex,
                    boxShadow: `0 0 20px ${theme.primaryHex}33`,
                  }}
                >
                  <Trophy className="w-5 h-5 animate-pulse" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span
                      style={{ color: theme.primaryHex }}
                      className="text-[9px] sm:text-[10px] font-body font-semibold uppercase tracking-[0.18em]"
                    >
                      {theme.tiTitle || 'THE INTERNATIONAL'} // IMMORTAL CAREER ARCHIVE
                    </span>
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  </div>
                  <h2 className="text-base sm:text-xl font-bold uppercase tracking-[0.08em] text-white font-ti drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                    HALL OF AEGIS • KLASEMEN KARIR KESELURUHAN
                  </h2>
                  <span className="text-[8px] sm:text-[9.5px] font-body font-semibold text-white/50 uppercase tracking-[0.18em] mt-0.5">
                    METRIC_PROTOCOL: OVERALL ALL-TIME // TOTAL: {allFilteredPlayers.length} ATHLETES
                  </span>
                </div>
              </div>

              {/* Quick Sort Pill Selector */}
              <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-black/60 border border-white/10 self-start lg:self-auto">
                <span className="text-[9px] font-body font-bold text-white/40 uppercase tracking-[0.18em] px-2">URUTKAN:</span>
                <button
                  onClick={() => setCareerSortKey('mmr')}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-[10px] font-body font-semibold uppercase tracking-[0.18em] transition-all",
                    careerSortKey === 'mmr'
                      ? "text-black shadow-md font-bold"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  )}
                  style={careerSortKey === 'mmr' ? { backgroundColor: theme.primaryHex } : undefined}
                >
                  ⚡ MMR
                </button>
                <button
                  onClick={() => setCareerSortKey('pts')}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-[10px] font-body font-semibold uppercase tracking-[0.18em] transition-all",
                    careerSortKey === 'pts'
                      ? "text-black shadow-md font-bold"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  )}
                  style={careerSortKey === 'pts' ? { backgroundColor: theme.primaryHex } : undefined}
                >
                  🛡️ Poin Karir
                </button>
                <button
                  onClick={() => setCareerSortKey('goals')}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-[10px] font-body font-semibold uppercase tracking-[0.18em] transition-all",
                    careerSortKey === 'goals'
                      ? "text-black shadow-md font-bold"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  )}
                  style={careerSortKey === 'goals' ? { backgroundColor: theme.primaryHex } : undefined}
                >
                  ⚽ Top Skor
                </button>
                <button
                  onClick={() => setCareerSortKey('titles')}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-[10px] font-body font-semibold uppercase tracking-[0.18em] transition-all",
                    careerSortKey === 'titles'
                      ? "text-black shadow-md font-bold"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  )}
                  style={careerSortKey === 'titles' ? { backgroundColor: theme.primaryHex } : undefined}
                >
                  🏆 Trofi Aegis
                </button>
              </div>
            </div>
          </div>

          {/* MOBILE VIEW: Ultra Sport Futuristic Athlete Pods (Visible on screen < lg) */}
          <div className="lg:hidden space-y-3">
            {sortedTablePlayers.map((player) => (
              <PlayerMobilePod
                key={player.id}
                player={player}
                team={player.teamId ? teamsById[player.teamId] : null}
                tier={tiersConfig.find(t => t.players.some(p => p.id === player.id)) || tiersConfig[3]}
                wonSeasons={hallOfFame?.filter(record => record.winnerPlayerId === player.id) || []}
                isAdmin={isAdmin}
                onEdit={onEdit}
                onDelete={confirmDelete}
              />
            ))}
          </div>

          {/* DESKTOP VIEW: Cyber Telemetry Leaderboard Matrix (Screen >= lg) */}
          <PlayerTelemetryTable
            players={sortedTablePlayers}
            teamsById={teamsById}
            hallOfFame={hallOfFame}
            tiersConfig={tiersConfig}
            isAdmin={isAdmin}
            onEdit={onEdit}
            onDelete={confirmDelete}
            theme={theme}
            sortKey={careerSortKey}
            onSortChange={setCareerSortKey}
          />
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AlertDialog open={!!deletingPlayer} onOpenChange={(isOpen) => !isOpen && setDeletingPlayer(null)}>
        <AlertDialogContent className="border border-rose-500/40 bg-[#0A192F]/95 backdrop-blur-3xl rounded-3xl p-6 sm:p-8 shadow-[0_0_80px_rgba(239,68,68,0.25)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black tracking-tight uppercase text-rose-500">
              {t('are_you_sure')}
            </AlertDialogTitle>
            <AlertDialogDescription className="font-bold text-white/50 uppercase tracking-wider text-[10px]">
              {t('delete_player_confirm_desc', { playerName: deletingPlayer?.name || '' })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3 mt-6">
            <AlertDialogCancel className="font-black tracking-widest text-[10px] uppercase h-12 rounded-xl border border-white/10 bg-white/5">
              {t('cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-rose-500 text-white hover:bg-rose-600 font-black tracking-widest text-[10px] uppercase h-12 rounded-xl shadow-lg shadow-rose-500/25"
            >
              {t('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
