"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import type { Match, Season, Team, WithId } from "@/lib/types";
import {
  CalendarIcon,
  Clock,
  Save,
  Plus,
  Minus,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Radio,
} from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { useState, useCallback, memo, useEffect } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { cn } from "@/lib/utils";
import { Calendar } from "./ui/calendar";
import { CoopScoreChecklist } from "./coop-score-checklist";
import { Badge } from "./ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { triggerHaptic } from "@/lib/haptics";
import type { TISeasonTheme } from "@/lib/season-theme";

const coopBo3FormSchema = z
  .object({
    player1Wins: z.coerce.number().min(0).max(2),
    player2Wins: z.coerce.number().min(0).max(2),
    player1Score: z.coerce.number().min(0).default(0),
    player2Score: z.coerce.number().min(0).default(0),
    player1p1Goals: z.coerce.number().min(0).default(0),
    player1p2Goals: z.coerce.number().min(0).default(0),
    player2p1Goals: z.coerce.number().min(0).default(0),
    player2p2Goals: z.coerce.number().min(0).default(0),
    time: z.string().min(1, { message: "Waktu wajib diisi" }),
    date: z.date({ required_error: "Tanggal wajib diisi" }),
    status: z.enum(["Scheduled", "Live", "Completed", "Postponed"]),
  })
  .refine(
    (data) => {
      if (data.status === "Completed") {
        const p1TotalValid = data.player1p1Goals + data.player1p2Goals === data.player1Score;
        const p2TotalValid = data.player2p1Goals + data.player2p2Goals === data.player2Score;
        const winsValid =
          (data.player1Wins === 2 && (data.player2Wins === 0 || data.player2Wins === 1)) ||
          (data.player2Wins === 2 && (data.player1Wins === 0 || data.player1Wins === 1));
        return p1TotalValid && p2TotalValid && winsValid;
      }
      return true;
    },
    {
      message:
        "Validasi Gagal: Total gol individu harus sama dengan total gol tim, dan skor BO3 harus valid (2-0/2-1).",
      path: ["player1Wins"],
    }
  );

const coopFootballFormSchema = z
  .object({
    player1Score: z.coerce.number().min(0).default(0),
    player2Score: z.coerce.number().min(0).default(0),
    player1p1Goals: z.coerce.number().min(0).default(0),
    player1p2Goals: z.coerce.number().min(0).default(0),
    player2p1Goals: z.coerce.number().min(0).default(0),
    player2p2Goals: z.coerce.number().min(0).default(0),
    time: z.string().min(1, { message: "Waktu wajib diisi" }),
    date: z.date({ required_error: "Tanggal wajib diisi" }),
    status: z.enum(["Scheduled", "Live", "Completed", "Postponed"]),
  })
  .refine(
    (data) => {
      if (data.status === "Completed") {
        const p1TotalValid = data.player1p1Goals + data.player1p2Goals === data.player1Score;
        const p2TotalValid = data.player2p1Goals + data.player2p2Goals === data.player2Score;
        return p1TotalValid && p2TotalValid;
      }
      return true;
    },
    {
      message: "Validasi Gagal: Total gol individu harus sama dengan total skor tim.",
      path: ["player1Score"],
    }
  );

const singleBo3FormSchema = z
  .object({
    player1Wins: z.coerce.number().min(0).max(2),
    player2Wins: z.coerce.number().min(0).max(2),
    player1Score: z.coerce.number().min(0).default(0),
    player2Score: z.coerce.number().min(0).default(0),
    time: z.string().min(1, { message: "Waktu wajib diisi" }),
    date: z.date({ required_error: "Tanggal wajib diisi" }),
    status: z.enum(["Scheduled", "Live", "Completed", "Postponed"]),
  })
  .refine(
    (data) => {
      if (data.status === "Completed") {
        const winsValid =
          (data.player1Wins === 2 && (data.player2Wins === 0 || data.player2Wins === 1)) ||
          (data.player2Wins === 2 && (data.player1Wins === 0 || data.player1Wins === 1));
        return winsValid;
      }
      return true;
    },
    {
      message:
        "Validasi Gagal: Salah satu pemain harus mencapai 2 kemenangan game (2-0 atau 2-1).",
      path: ["player1Wins"],
    }
  );

const singleFormSchema = z.object({
  player1Score: z.coerce.number().min(0, { message: "Skor minimal 0" }),
  player2Score: z.coerce.number().min(0, { message: "Skor minimal 0" }),
  time: z.string().min(1, { message: "Waktu wajib diisi" }),
  date: z.date({ required_error: "Tanggal wajib diisi" }),
  status: z.enum(["Scheduled", "Live", "Completed", "Postponed"]),
});

type ScoreFormValues = any;

interface ScoreFormProps {
  match: WithId<Match>;
  onSave: (data: ScoreFormValues) => Promise<void>;
  seasonType?: Season["type"];
  player1Info: { name: string; team?: WithId<Team> | null; p1Name?: string; p2Name?: string };
  player2Info: { name: string; team?: WithId<Team> | null; p1Name?: string; p2Name?: string };
  theme?: TISeasonTheme;
}

const ScoreControl = memo(
  ({
    value,
    onIncrement,
    onDecrement,
    label = "Score Unit",
    disabled,
    size = "default",
    readOnly = false,
    theme,
  }: {
    value: number;
    onIncrement: () => void;
    onDecrement: () => void;
    label?: string;
    disabled?: boolean;
    size?: "default" | "sm";
    readOnly?: boolean;
    theme?: TISeasonTheme;
  }) => {
    const primaryHex = theme?.primaryHex || "#CCFD01";

    return (
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2.5 sm:gap-4">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className={cn(
              "rounded-2xl sm:rounded-full border border-white/20 bg-white/10 hover:bg-white/20 transition-all duration-200 ios-spring active:scale-90 text-white shrink-0 shadow-md h-12 w-12 sm:h-14 sm:w-14",
              size === "sm" && "sm:h-10 sm:w-10",
              (disabled || readOnly) && "opacity-20 pointer-events-none"
            )}
            onClick={() => {
              triggerHaptic("selection");
              onDecrement();
            }}
            disabled={disabled || readOnly}
          >
            <Minus className="h-5 w-5" />
          </Button>

          <div
            className={cn(
              "relative overflow-hidden bg-gradient-to-b from-black/90 to-black/95 border rounded-2xl flex items-center justify-center transition-all group/box",
              size === "sm" ? "w-20 h-12" : "w-24 sm:w-28 h-16 sm:h-20",
              disabled && "opacity-50 grayscale",
              readOnly && "border-white/10 shadow-none bg-black/60"
            )}
            style={
              !readOnly
                ? {
                    borderColor: `${primaryHex}66`,
                    boxShadow: `inset 0 0 15px ${primaryHex}14, 0 0 25px ${primaryHex}26`,
                  }
                : undefined
            }
          >
            {!readOnly && (
              <div className="absolute inset-0 opacity-15 pointer-events-none">
                <div
                  className="w-full h-1 blur-[1px] animate-scanning"
                  style={{ backgroundColor: primaryHex }}
                />
              </div>
            )}
            <span
              className={cn(
                "font-black relative z-10 tabular-nums font-headline",
                size === "sm" ? "text-2xl" : "text-4xl sm:text-5xl",
                readOnly && "text-white/60 drop-shadow-none"
              )}
              style={
                !readOnly
                  ? {
                      color: primaryHex,
                      filter: `drop-shadow(0 0 15px ${primaryHex}B3)`,
                    }
                  : undefined
              }
            >
              {value}
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className={cn(
              "rounded-2xl sm:rounded-full border border-white/20 bg-white/10 hover:bg-white/20 transition-all duration-200 ios-spring active:scale-90 text-white shrink-0 shadow-md h-12 w-12 sm:h-14 sm:w-14",
              size === "sm" && "sm:h-10 sm:w-10",
              (disabled || readOnly) && "opacity-20 pointer-events-none"
            )}
            onClick={() => {
              triggerHaptic("selection");
              onIncrement();
            }}
            disabled={disabled || readOnly}
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>
        <p className="text-[10px] font-black text-white/50 uppercase tracking-[0.2em] text-center max-w-[140px] mt-0.5">
          {label}
        </p>
      </div>
    );
  }
);
ScoreControl.displayName = "ScoreControl";

// Compact Mobile Horizontal 48x48px Stepper Row for One-Thumb Pitch-Side Speed
const MobileStepperRow = memo(
  ({
    title,
    subtitle,
    value,
    onIncrement,
    onDecrement,
    disabled,
    primaryHex,
    themeKey,
    winsBadge,
  }: {
    title: string;
    subtitle?: string;
    value: number;
    onIncrement: () => void;
    onDecrement: () => void;
    disabled?: boolean;
    primaryHex: string;
    themeKey?: string;
    winsBadge?: string;
  }) => (
    <div className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-white/[0.04] border border-white/10">
      <div className="min-w-0 flex-1 pr-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-headline text-[15px] font-black uppercase text-white truncate leading-tight">
            {title}
          </span>
          {winsBadge && (
            <span
              className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0"
              style={{
                backgroundColor: `${primaryHex}24`,
                color: primaryHex,
              }}
            >
              {winsBadge}
            </span>
          )}
        </div>
        {subtitle && (
          <span className="text-[11px] font-semibold text-white/50 truncate block mt-0.5">
            {subtitle}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={disabled || value <= 0}
          onClick={() => {
            triggerHaptic("selection");
            onDecrement();
          }}
          aria-label={`Kurangi skor ${title}`}
          className="h-12 w-12 rounded-2xl bg-white/[0.07] border border-white/15 flex items-center justify-center text-white active:scale-90 transition-all ios-spring disabled:opacity-25"
        >
          <Minus className="w-5 h-5" />
        </button>

        <div
          className="w-12 h-12 rounded-2xl bg-black/75 border flex items-center justify-center font-headline text-2xl font-black tabular-nums"
          style={{
            borderColor: `${primaryHex}55`,
            color: primaryHex,
          }}
        >
          {value}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            triggerHaptic("selection");
            onIncrement();
          }}
          aria-label={`Tambah skor ${title}`}
          style={{
            backgroundColor: primaryHex,
            color: themeKey === "crimson" ? "#ffffff" : "#000000",
            boxShadow: `0 0 14px ${primaryHex}40`,
          }}
          className="h-12 w-12 rounded-2xl font-black flex items-center justify-center active:scale-90 transition-all ios-spring disabled:opacity-35"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>
      </div>
    </div>
  )
);
MobileStepperRow.displayName = "MobileStepperRow";

export function ScoreForm({
  match,
  onSave,
  seasonType,
  player1Info,
  player2Info,
  theme,
}: ScoreFormProps) {
  useTranslation();
  const [isSaving, setIsSaving] = useState(false);
  const primaryHex = theme?.primaryHex || "#CCFD01";
  const glowRgba = theme?.glowRgba || "rgba(204, 253, 1, 0.8)";

  const isBestOfThree = Boolean(match.round && match.round !== "Group");
  const isCoopSession = seasonType === "Co-Op" || seasonType === "Co-Op Hybrid";

  const [gameWinners, setGameWinners] = useState<(string | null)[]>(() => {
    const winners: (string | null)[] = [null, null, null];
    if (isBestOfThree && match.isCompleted) {
      let p1w = match.player1Wins ?? 0;
      let p2w = match.player2Wins ?? 0;
      for (let i = 0; i < 3; i++) {
        if (p1w > 0) {
          winners[i] = "player1";
          p1w--;
        } else if (p2w > 0) {
          winners[i] = "player2";
          p2w--;
        }
      }
    }
    return winners;
  });

  const formSchema = isBestOfThree
    ? isCoopSession
      ? coopBo3FormSchema
      : singleBo3FormSchema
    : isCoopSession
    ? coopFootballFormSchema
    : singleFormSchema;

  const getInitialValues = (m: WithId<Match>) => {
    const isNewScore = !m.isCompleted;
    const dateToUse = isNewScore ? new Date() : m.matchDate.toDate();
    const timeToUse = format(dateToUse, "HH:mm");

    const common = {
      player1Score: m.player1Score ?? 0,
      player2Score: m.player2Score ?? 0,
      time: timeToUse,
      date: dateToUse,
      status: m.status || "Scheduled",
    };

    if (isCoopSession) {
      return {
        ...common,
        player1Wins: m.player1Wins ?? 0,
        player2Wins: m.player2Wins ?? 0,
        player1p1Goals: m.player1p1Goals ?? 0,
        player1p2Goals: m.player1p2Goals ?? 0,
        player2p1Goals: m.player2p1Goals ?? 0,
        player2p2Goals: m.player2p2Goals ?? 0,
      };
    }
    if (isBestOfThree) {
      return {
        ...common,
        player1Wins: m.player1Wins ?? 0,
        player2Wins: m.player2Wins ?? 0,
      };
    }
    return common;
  };

  const form = useForm<ScoreFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: getInitialValues(match),
  });

  useEffect(() => {
    if (isCoopSession) {
      const p1p1 = form.watch("player1p1Goals") || 0;
      const p1p2 = form.watch("player1p2Goals") || 0;
      const p2p1 = form.watch("player2p1Goals") || 0;
      const p2p2 = form.watch("player2p2Goals") || 0;

      form.setValue("player1Score", p1p1 + p1p2, { shouldValidate: true });
      form.setValue("player2Score", p2p1 + p2p2, { shouldValidate: true });
    }
  }, [
    form.watch("player1p1Goals"),
    form.watch("player1p2Goals"),
    form.watch("player2p1Goals"),
    form.watch("player2p2Goals"),
    isCoopSession,
    form,
  ]);

  const handleSubmit = async (data: ScoreFormValues) => {
    if (isSaving) return;
    triggerHaptic("success");
    setIsSaving(true);
    try {
      await onSave(data);
    } catch (err) {
      console.error("Submission failed:", err);
      setIsSaving(false);
    }
  };

  const handleWinnerChange = useCallback(
    (index: number, winner: string) => {
      if (isSaving) return;
      setGameWinners((prev) => {
        const nextWinners = [...prev];
        nextWinners[index] = nextWinners[index] === winner ? null : winner;
        const p1_G12 = nextWinners.slice(0, 2).filter((w) => w === "player1").length;
        const p2_G12 = nextWinners.slice(0, 2).filter((w) => w === "player2").length;
        if (p1_G12 === 2 || p2_G12 === 2) nextWinners[2] = null;
        const p1Total = nextWinners.filter((w) => w === "player1").length;
        const p2Total = nextWinners.filter((w) => w === "player2").length;
        form.setValue("player1Wins", p1Total, { shouldDirty: true, shouldValidate: true });
        form.setValue("player2Wins", p2Total, { shouldDirty: true, shouldValidate: true });
        return nextWinners;
      });
    },
    [form, isSaving]
  );

  const p1Wins = isBestOfThree ? form.watch("player1Wins") || 0 : 0;
  const p2Wins = isBestOfThree ? form.watch("player2Wins") || 0 : 0;
  const p1Score = form.watch("player1Score") || 0;
  const p2Score = form.watch("player2Score") || 0;
  const matchStatus = form.watch("status");

  const incrementValue = (field: any) => {
    if (isSaving) return;
    const current = form.getValues(field) || 0;
    form.setValue(field, current + 1, { shouldValidate: true });
    // Auto-switch Scheduled -> Completed on mobile/quick score entry if still Scheduled?
    // Keep explicit status control so Admin can pick Live vs Completed intentionally!
  };

  const decrementValue = (field: any) => {
    if (isSaving) return;
    const current = form.getValues(field) || 0;
    if (current > 0) form.setValue(field, current - 1, { shouldValidate: true });
  };

  const errors = form.formState.errors;
  const hasErrors = Object.keys(errors).length > 0;

  const p1p1Goals = isCoopSession ? form.watch("player1p1Goals") || 0 : 0;
  const p1p2Goals = isCoopSession ? form.watch("player1p2Goals") || 0 : 0;
  const p2p1Goals = isCoopSession ? form.watch("player2p1Goals") || 0 : 0;
  const p2p2Goals = isCoopSession ? form.watch("player2p2Goals") || 0 : 0;

  const p1SumMatch = !isCoopSession || p1p1Goals + p1p2Goals === p1Score;
  const p2SumMatch = !isCoopSession || p2p1Goals + p2p2Goals === p2Score;
  const isBo3Valid = !isBestOfThree || p1Wins === 2 || p2Wins === 2;

  const isCompletedValidationFail =
    matchStatus === "Completed" && (!p1SumMatch || !p2SumMatch || !isBo3Valid);

  const editHour = (form.watch("time") || "00:00").split(":")[0];
  const editMin = (form.watch("time") || "00:00").split(":")[1];

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className={cn(
          "space-y-4 sm:space-y-6 transition-all duration-500",
          isSaving && "opacity-60 grayscale-[0.5]"
        )}
      >
        {/* MOBILE 1-TAP SEGMENTED STATUS CONTROL (< md) */}
        <div className="md:hidden space-y-1.5">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/45 px-1">
            Status Pertandingan
          </span>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
            {[
              { value: "Scheduled", label: "Jadwal" },
              { value: "Live", label: "🔴 LIVE" },
              { value: "Completed", label: "✓ Selesai" },
            ].map((item) => {
              const active = matchStatus === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    triggerHaptic("selection");
                    form.setValue("status", item.value, { shouldValidate: true });
                  }}
                  style={
                    active && item.value === "Completed"
                      ? {
                          backgroundColor: primaryHex,
                          color: theme?.themeKey === "crimson" ? "#ffffff" : "#000000",
                        }
                      : undefined
                  }
                  className={cn(
                    "h-10 rounded-xl text-xs font-black uppercase tracking-wider transition-all ios-spring active:scale-95",
                    active
                      ? item.value === "Live"
                        ? "bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.45)]"
                        : item.value === "Completed"
                        ? "shadow-md"
                        : "bg-white text-black shadow-sm"
                      : "text-white/55 hover:text-white"
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* DESKTOP MATCH STATUS PROTOCOL BOX (md: and up — Preserved) */}
        <div
          className="hidden md:flex bg-black/60 border rounded-2xl p-5 flex-col items-center gap-3 relative overflow-hidden backdrop-blur-xl shadow-lg"
          style={{
            borderColor: `${primaryHex}33`,
            background: `linear-gradient(to right, ${primaryHex}0F, rgba(0,0,0,0.8), ${primaryHex}0A)`,
          }}
        >
          <div className="flex items-center gap-2.5">
            <Radio
              className={cn("w-4 h-4", matchStatus === "Live" ? "text-red-500 animate-pulse" : "")}
              style={matchStatus !== "Live" ? { color: primaryHex } : undefined}
            />
            <span
              className="text-[9px] font-black uppercase tracking-[0.3em]"
              style={{ color: primaryHex }}
            >
              MATCH STATUS PROTOCOL
            </span>
          </div>
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger
                  className="h-12 bg-black/60 border-white/15 rounded-xl font-black uppercase tracking-widest focus:border-white/40 shadow-inner"
                  style={{ color: primaryHex }}
                >
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent className="bg-black/95 border-white/20 rounded-xl backdrop-blur-2xl">
                  <SelectItem value="Scheduled" className="font-black text-white/70">
                    SCHEDULED
                  </SelectItem>
                  <SelectItem value="Live" className="font-black text-red-500">
                    LIVE DASHBOARD
                  </SelectItem>
                  <SelectItem
                    value="Completed"
                    className="font-black"
                    style={{ color: primaryHex }}
                  >
                    FINALIZED (COMPLETED)
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>

        {/* ============================================================ */}
        {/* MOBILE ONE-THUMB 48x48px STEPPER PODS (< sm)                 */}
        {/* ============================================================ */}
        <div className="sm:hidden space-y-2.5">
          {!isCoopSession ? (
            <>
              <MobileStepperRow
                title={player1Info.name}
                subtitle={player1Info.team?.name || "Independent"}
                value={p1Score}
                onIncrement={() => incrementValue("player1Score")}
                onDecrement={() => decrementValue("player1Score")}
                disabled={isSaving}
                primaryHex={primaryHex}
                themeKey={theme?.themeKey}
                winsBadge={isBestOfThree ? `${p1Wins}W` : undefined}
              />
              <MobileStepperRow
                title={player2Info.name}
                subtitle={player2Info.team?.name || "Independent"}
                value={p2Score}
                onIncrement={() => incrementValue("player2Score")}
                onDecrement={() => decrementValue("player2Score")}
                disabled={isSaving}
                primaryHex={primaryHex}
                themeKey={theme?.themeKey}
                winsBadge={isBestOfThree ? `${p2Wins}W` : undefined}
              />
            </>
          ) : (
            <div className="space-y-3">
              {/* Co-Op Team 1 Mobile Pod */}
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3 space-y-2.5">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="min-w-0">
                    <div className="font-headline text-sm font-black uppercase text-white truncate">
                      {player1Info.name}
                    </div>
                    <div className="text-[10.5px] font-semibold text-white/45 truncate">
                      {player1Info.team?.name || "Co-Op Unit"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isBestOfThree && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white/10 text-white/75">
                        {p1Wins}W
                      </span>
                    )}
                    <span
                      className="font-headline text-2xl font-black tabular-nums"
                      style={{ color: primaryHex }}
                    >
                      {p1Score} Gol
                    </span>
                  </div>
                </div>
                <MobileStepperRow
                  title={player1Info.p1Name || "Pemain 1"}
                  subtitle="Kontribusi Gol"
                  value={p1p1Goals}
                  onIncrement={() => incrementValue("player1p1Goals")}
                  onDecrement={() => decrementValue("player1p1Goals")}
                  disabled={isSaving}
                  primaryHex={primaryHex}
                  themeKey={theme?.themeKey}
                />
                <MobileStepperRow
                  title={player1Info.p2Name || "Pemain 2"}
                  subtitle="Kontribusi Gol"
                  value={p1p2Goals}
                  onIncrement={() => incrementValue("player1p2Goals")}
                  onDecrement={() => decrementValue("player1p2Goals")}
                  disabled={isSaving}
                  primaryHex={primaryHex}
                  themeKey={theme?.themeKey}
                />
              </div>

              {/* Co-Op Team 2 Mobile Pod */}
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3 space-y-2.5">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="min-w-0">
                    <div className="font-headline text-sm font-black uppercase text-white truncate">
                      {player2Info.name}
                    </div>
                    <div className="text-[10.5px] font-semibold text-white/45 truncate">
                      {player2Info.team?.name || "Co-Op Unit"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isBestOfThree && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white/10 text-white/75">
                        {p2Wins}W
                      </span>
                    )}
                    <span
                      className="font-headline text-2xl font-black tabular-nums"
                      style={{ color: primaryHex }}
                    >
                      {p2Score} Gol
                    </span>
                  </div>
                </div>
                <MobileStepperRow
                  title={player2Info.p1Name || "Pemain 1"}
                  subtitle="Kontribusi Gol"
                  value={p2p1Goals}
                  onIncrement={() => incrementValue("player2p1Goals")}
                  onDecrement={() => decrementValue("player2p1Goals")}
                  disabled={isSaving}
                  primaryHex={primaryHex}
                  themeKey={theme?.themeKey}
                />
                <MobileStepperRow
                  title={player2Info.p2Name || "Pemain 2"}
                  subtitle="Kontribusi Gol"
                  value={p2p2Goals}
                  onIncrement={() => incrementValue("player2p2Goals")}
                  onDecrement={() => decrementValue("player2p2Goals")}
                  disabled={isSaving}
                  primaryHex={primaryHex}
                  themeKey={theme?.themeKey}
                />
              </div>
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* TABLET & DESKTOP PLAYERS CARD PLATES (sm: and up — Intact)   */}
        {/* ============================================================ */}
        <div className="hidden sm:block relative">
          <div className="grid grid-cols-2 gap-4 items-stretch">
            {/* Player 1 Pod */}
            <div
              className={cn(
                "bg-gradient-to-b from-white/[0.04] via-black/70 to-black/90 border rounded-3xl p-6 flex flex-col items-center gap-5 text-center relative overflow-hidden transition-all duration-500 shadow-xl aero-card",
                isSaving && "border-white/5 opacity-50"
              )}
              style={
                (isBestOfThree ? p1Wins >= 2 : p1Score > p2Score)
                  ? {
                      borderColor: `${primaryHex}80`,
                      boxShadow: `0 0 30px ${primaryHex}26`,
                    }
                  : {
                      borderColor: "rgba(255,255,255,0.1)",
                    }
              }
            >
              <div className="space-y-1.5 relative z-10 w-full flex flex-col items-center">
                <h3 className="text-lg font-black tracking-tight text-white uppercase truncate max-w-[200px] drop-shadow">
                  {player1Info.name}
                </h3>
                <Badge
                  variant="outline"
                  className="font-black tracking-widest text-[9px] uppercase px-3 py-0.5 rounded-full shadow-sm border"
                  style={{
                    backgroundColor: `${primaryHex}14`,
                    borderColor: `${primaryHex}40`,
                    color: primaryHex,
                  }}
                >
                  {player1Info.team?.name || "Independent"}
                </Badge>
              </div>

              <div className="w-full relative z-10 space-y-6">
                {isBestOfThree && (
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className="bg-black/60 border rounded-2xl w-24 h-16 flex items-center justify-center shadow-inner transition-colors"
                      style={
                        p1Wins >= 2
                          ? {
                              borderColor: `${primaryHex}80`,
                              boxShadow: `0 0 20px ${primaryHex}33`,
                            }
                          : { borderColor: "rgba(255,255,255,0.1)" }
                      }
                    >
                      <span
                        className={cn(
                          "text-3xl font-black tabular-nums font-headline",
                          p1Wins < 2 && "text-white/40"
                        )}
                        style={p1Wins >= 2 ? { color: primaryHex } : undefined}
                      >
                        {p1Wins}
                      </span>
                    </div>
                    <p className="text-[9px] font-black text-white/35 uppercase tracking-[0.25em]">
                      Series Wins
                    </p>
                  </div>
                )}

                <ScoreControl
                  value={p1Score}
                  onIncrement={() => incrementValue("player1Score")}
                  onDecrement={() => decrementValue("player1Score")}
                  label={isCoopSession ? "Total (Auto-Sum)" : "Total Goals"}
                  disabled={isSaving}
                  readOnly={isCoopSession}
                  theme={theme}
                />

                {isCoopSession && (
                  <div className="pt-4 space-y-4 border-t border-white/10 w-full">
                    <div className="flex flex-col items-center gap-1 opacity-70">
                      <Activity className="w-3.5 h-3.5" style={{ color: primaryHex }} />
                      <span className="text-[9px] font-black uppercase tracking-[0.25em] text-white/50">
                        Individual Allocation
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      <ScoreControl
                        size="sm"
                        value={p1p1Goals}
                        onIncrement={() => incrementValue("player1p1Goals")}
                        onDecrement={() => decrementValue("player1p1Goals")}
                        label={`Gol ${player1Info.p1Name || "P1"}`}
                        disabled={isSaving}
                        theme={theme}
                      />
                      <ScoreControl
                        size="sm"
                        value={p1p2Goals}
                        onIncrement={() => incrementValue("player1p2Goals")}
                        onDecrement={() => decrementValue("player1p2Goals")}
                        label={`Gol ${player1Info.p2Name || "P2"}`}
                        disabled={isSaving}
                        theme={theme}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Player 2 Pod */}
            <div
              className={cn(
                "bg-gradient-to-b from-white/[0.04] via-black/70 to-black/90 border rounded-3xl p-6 flex flex-col items-center gap-5 text-center relative overflow-hidden transition-all duration-500 shadow-xl aero-card",
                isSaving && "border-white/5 opacity-50"
              )}
              style={
                (isBestOfThree ? p2Wins >= 2 : p2Score > p1Score)
                  ? {
                      borderColor: `${primaryHex}80`,
                      boxShadow: `0 0 30px ${primaryHex}26`,
                    }
                  : {
                      borderColor: "rgba(255,255,255,0.1)",
                    }
              }
            >
              <div className="space-y-1.5 relative z-10 w-full flex flex-col items-center">
                <h3 className="text-lg font-black tracking-tight text-white uppercase truncate max-w-[200px] drop-shadow">
                  {player2Info.name}
                </h3>
                <Badge
                  variant="outline"
                  className="font-black tracking-widest text-[9px] uppercase px-3 py-0.5 rounded-full shadow-sm border"
                  style={{
                    backgroundColor: `${primaryHex}14`,
                    borderColor: `${primaryHex}40`,
                    color: primaryHex,
                  }}
                >
                  {player2Info.team?.name || "Independent"}
                </Badge>
              </div>

              <div className="w-full relative z-10 space-y-6">
                {isBestOfThree && (
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className="bg-black/60 border rounded-2xl w-24 h-16 flex items-center justify-center shadow-inner transition-colors"
                      style={
                        p2Wins >= 2
                          ? {
                              borderColor: `${primaryHex}80`,
                              boxShadow: `0 0 20px ${primaryHex}33`,
                            }
                          : { borderColor: "rgba(255,255,255,0.1)" }
                      }
                    >
                      <span
                        className={cn(
                          "text-3xl font-black tabular-nums font-headline",
                          p2Wins < 2 && "text-white/40"
                        )}
                        style={p2Wins >= 2 ? { color: primaryHex } : undefined}
                      >
                        {p2Wins}
                      </span>
                    </div>
                    <p className="text-[9px] font-black text-white/35 uppercase tracking-[0.25em]">
                      Series Wins
                    </p>
                  </div>
                )}

                <ScoreControl
                  value={p2Score}
                  onIncrement={() => incrementValue("player2Score")}
                  onDecrement={() => decrementValue("player2Score")}
                  label={isCoopSession ? "Total (Auto-Sum)" : "Total Goals"}
                  disabled={isSaving}
                  readOnly={isCoopSession}
                  theme={theme}
                />

                {isCoopSession && (
                  <div className="pt-4 space-y-4 border-t border-white/10 w-full">
                    <div className="flex flex-col items-center gap-1 opacity-70">
                      <Activity className="w-3.5 h-3.5" style={{ color: primaryHex }} />
                      <span className="text-[9px] font-black uppercase tracking-[0.25em] text-white/50">
                        Individual Allocation
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      <ScoreControl
                        size="sm"
                        value={p2p1Goals}
                        onIncrement={() => incrementValue("player2p1Goals")}
                        onDecrement={() => decrementValue("player2p1Goals")}
                        label={`Gol ${player2Info.p1Name || "P1"}`}
                        disabled={isSaving}
                        theme={theme}
                      />
                      <ScoreControl
                        size="sm"
                        value={p2p2Goals}
                        onIncrement={() => incrementValue("player2p2Goals")}
                        onDecrement={() => decrementValue("player2p2Goals")}
                        label={`Gol ${player2Info.p2Name || "P2"}`}
                        disabled={isSaving}
                        theme={theme}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {isBestOfThree && (
          <div
            className={cn(
              "bg-black/60 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border shadow-xl relative overflow-hidden backdrop-blur-xl",
              isSaving && "opacity-20 pointer-events-none"
            )}
            style={{ borderColor: `${primaryHex}33` }}
          >
            <CoopScoreChecklist
              player1Name={player1Info.name}
              player2Name={player2Info.name}
              winners={gameWinners}
              onWinnerChange={handleWinnerChange}
              theme={theme}
            />
          </div>
        )}

        {(hasErrors || isCompletedValidationFail) && (
          <div className="bg-red-500/10 border border-red-500/30 p-3.5 sm:p-4 rounded-2xl flex items-start gap-3 backdrop-blur-sm">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5 animate-pulse" />
            <div className="space-y-1">
              <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">
                Periksa Kembali Skor
              </p>
              <ul className="list-disc pl-4 space-y-1">
                {isBestOfThree && !isBo3Valid && matchStatus === "Completed" && (
                  <li className="text-xs font-semibold text-white/85 leading-tight">
                    Salah satu kubu harus mencapai 2 kemenangan seri (2-0 atau 2-1).
                  </li>
                )}
                {isCoopSession && !p1SumMatch && matchStatus === "Completed" && (
                  <li className="text-xs font-semibold text-white/85 leading-tight">
                    Total gol individu Tim 1 tidak cocok ({p1p1Goals} + {p1p2Goals} ≠ {p1Score}).
                  </li>
                )}
                {isCoopSession && !p2SumMatch && matchStatus === "Completed" && (
                  <li className="text-xs font-semibold text-white/85 leading-tight">
                    Total gol individu Tim 2 tidak cocok ({p2p1Goals} + {p2p2Goals} ≠ {p2Score}).
                  </li>
                )}
              </ul>
            </div>
          </div>
        )}

        {/* Date & Kick-Off Time */}
        <div
          className={cn(
            "bg-white/[0.025] p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/10 backdrop-blur-sm",
            isSaving && "opacity-20 pointer-events-none"
          )}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-start">
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel
                    className="text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-1.5"
                    style={{ color: primaryHex }}
                  >
                    <CalendarIcon className="w-3.5 h-3.5" /> Tanggal Pertandingan
                  </FormLabel>
                  <Popover>
                    <PopoverTrigger asChild disabled={isSaving}>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full px-3.5 font-bold h-11 sm:h-13 border-white/15 bg-black/60 rounded-xl sm:rounded-2xl text-xs sm:text-sm uppercase justify-center hover:border-white/30 active:scale-[0.99]",
                            !field.value && "text-white/30"
                          )}
                        >
                          {field.value ? (
                            format(field.value as Date, "EEE, d MMM yyyy", { locale: localeId })
                          ) : (
                            <span>Pilih Tanggal</span>
                          )}
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-auto p-0 bg-black/95 border-white/20 rounded-2xl backdrop-blur-2xl"
                      align="start"
                    >
                      <Calendar
                        mode="single"
                        selected={field.value as Date}
                        onSelect={field.onChange}
                        initialFocus
                        className="rounded-2xl"
                      />
                    </PopoverContent>
                  </Popover>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="time"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel
                    className="text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-1.5"
                    style={{ color: primaryHex }}
                  >
                    <Clock className="w-3.5 h-3.5" /> Waktu Kick-Off (24H)
                  </FormLabel>
                  <div className="flex items-center justify-center gap-2">
                    <Select
                      value={editHour}
                      onValueChange={(val) => field.onChange(`${val}:${editMin}`)}
                      disabled={isSaving}
                    >
                      <SelectTrigger className="h-11 sm:h-13 font-black border-white/15 bg-black/60 rounded-xl sm:rounded-2xl text-base sm:text-lg tabular-nums w-full text-center hover:border-white/30 active:scale-[0.99]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-black/95 border-white/20 rounded-2xl backdrop-blur-2xl max-h-56">
                        {Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, "0")).map(
                          (v) => (
                            <SelectItem key={v} value={v} className="font-black text-sm py-2.5">
                              {v}
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                    <span className="font-black text-xl sm:text-2xl" style={{ color: primaryHex }}>
                      :
                    </span>
                    <Select
                      value={editMin}
                      onValueChange={(val) => field.onChange(`${editHour}:${val}`)}
                      disabled={isSaving}
                    >
                      <SelectTrigger className="h-11 sm:h-13 font-black border-white/15 bg-black/60 rounded-xl sm:rounded-2xl text-base sm:text-lg tabular-nums w-full text-center hover:border-white/30 active:scale-[0.99]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-black/95 border-white/20 rounded-2xl backdrop-blur-2xl max-h-56">
                        {Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, "0")).map(
                          (v) => (
                            <SelectItem key={v} value={v} className="font-black text-sm py-2.5">
                              {v}
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* Sticky Submit Action Button */}
        <div className="pt-1 sticky bottom-0 z-20 bg-gradient-to-t from-[#080d18] via-[#080d18]/95 to-transparent pb-0.5">
          <Button
            type="submit"
            disabled={isSaving}
            className={cn(
              "w-full h-13 sm:h-15 text-xs sm:text-base font-black tracking-[0.18em] gap-2.5 rounded-2xl sm:rounded-full uppercase transition-all duration-300 ios-spring relative overflow-hidden active:scale-[0.98] shadow-2xl",
              isSaving && "opacity-60 cursor-wait"
            )}
            style={{
              backgroundColor: primaryHex,
              color: theme?.themeKey === "crimson" ? "#ffffff" : "#000000",
              boxShadow: `0 0 30px ${glowRgba}`,
            }}
          >
            {isSaving ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" /> Menyimpan...
              </div>
            ) : (
              <>
                <Save className="w-4 h-4 sm:w-5 sm:h-5" />
                {matchStatus === "Live" ? "Simpan Skor Live" : "Simpan Hasil Pertandingan"}
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
