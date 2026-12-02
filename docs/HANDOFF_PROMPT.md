# Handoff Prompt — Mobile PWA Revamp (BM LEAGUE 88)

Salin seluruh blok di bawah ke chat agen baru.

```
Proyek: BM LEAGUE 88 (Next.js 15 + React 18 + Tailwind + Firebase Firestore)
Workspace: d:\Website\Antigravity\BM LEAGUE 88
Baca dulu: docs/mobile_pwa_masterplan.md (rencana 5 fase lengkap + prompt per fase) dan AGENTS.md.

KONTEKS
Kita sedang merombak seluruh tampilan MOBILE PWA (< 768px) ke standar
Apple Sports x iOS 18 Liquid Glass x Cyber Broadcast HUD.

ATURAN KERAS
- Tampilan desktop (md:/xl: ke atas) harus tetap 100% sama, termasuk geometri
  SVG connector bracket (CyberConnectorFork / BracketConnectorFork).
- Logika bisnis & Firestore TIDAK BOLEH berubah (Single, Co-Op, Hybrid, multi-divisi,
  BO3, MMR, tie-breaker, admin auth).
- <BackgroundMusic /> hanya boleh di-mount SATU kali.
- Elemen sticky tidak boleh berada di dalam parent overflow-hidden di mobile
  (pakai overflow-visible md:overflow-hidden). Offset sticky mobile:
  top-[calc(56px+env(safe-area-inset-top))].
- Teks minimal 10px di mobile. Target sentuh minimal 44px.
- Jangan deploy Firebase atau push GitHub kecuali saya minta.
- Balas dalam Bahasa Indonesia, singkat.

UTILITAS YANG SUDAH ADA (pakai ulang)
- CSS: .liquid-glass, .liquid-glass-bar, .liquid-glass-pill, .liquid-glass-sheet,
  .ios-spring, .no-scrollbar (src/app/globals.css)
- src/components/ui/responsive-modal.tsx (Dialog di desktop, Bottom Sheet di mobile)
- src/hooks/use-mobile.ts (useIsMobile), src/lib/haptics.ts (triggerHaptic)

STATUS
- Fase 1 (Shell, Header, Floating Bottom Nav) — SELESAI, lolos typecheck.
- Fase 2 (Home & League Standings) — SELESAI, lolos typecheck.
- Fase 3 (Fixtures, Score Form, Bracket) — KODE SUDAH DITULIS, BELUM DICEK:
  src/app/fixtures/page.tsx, src/components/fixtures/fixture-content.tsx,
  src/components/fixtures/match-row.tsx, src/components/score-form.tsx,
  src/components/coop-score-checklist.tsx, src/components/bracket/match-card.tsx,
  src/components/tournament-bracket.tsx
- Fase 4 (Players & Teams) dan Fase 5 (Hall of Fame, Winner, Share Sheet, Settings) — BELUM.

TUGAS SEKARANG
1. Jalankan `npm run typecheck` (perlu 30–65 detik). Perbaiki semua error di file Fase 3
   sampai exit code 0.
2. Ringkas hasil Fase 3, lalu TUNGGU saya bilang "Lanjut fase 4".
   Untuk Fase 4 dan 5, ikuti prompt di docs/mobile_pwa_masterplan.md.
```
