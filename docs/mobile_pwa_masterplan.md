# Masterplan Transformasi Mobile View PWA — BM LEAGUE 88
**Standar Desain:** *Apple Sports × iOS 18 Liquid Glass × Cyber Broadcast HUD*

Dokumen ini adalah blueprint arsitektur UI/UX mobile berdasarkan audit langsung terhadap codebase **BM LEAGUE 88** saat ini. Tujuannya mengubah rasa *"web responsif di dalam browser HP"* menjadi **"Native iOS Flagship App"** yang tajam, ergonomis di satu jempol (*one-handed thumb zone*), ringan 60–120fps di Safari/Chrome Mobile, dan tetap mempertahankan DNA esports/broadcast khas BM LEAGUE 88.

---

## Temuan Audit Kritis Mobile Saat Ini (Mengapa Belum Terasa Sekelas Apple?)

1. **Safe-Area & Standalone PWA Bocor**: `Header` ([header.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/layout/header.tsx)) belum memiliki `pt-[env(safe-area-inset-top)]` untuk Dynamic Island / Notch iPhone saat dibuka dari Home Screen (`black-translucent`), dan tombol `Install APP` tetap muncul meskipun user sudah di mode standalone.
2. **Navigasi Bawah Tanpa "Home" & Kurang Taktil**: [mobile-bottom-nav.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/layout/mobile-bottom-nav.tsx) punya 5 tab (`/league`, `/fixtures`, `/players`, `/teams`, `/hall-of-fame`), tetapi tidak ada akses cepat kembali ke `/` (Command Center) selain menggapai logo di kiri atas layar.
3. **Modal Desktop di Layar Sempit**: Hampir seluruh form & detail (`ScoreForm`, `PlayerPerformanceDialog`, `MatchShareDialog`, `AdminAuthDialog`) memakai centered `Dialog` ([dialog.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/ui/dialog.tsx)) yang terpotong keyboard virtual mobile, bukan **iOS Bottom Sheet / Drawer** yang bisa di-*swipe down*.
4. **Kepadatan Tipografi Mikro (`6px`–`8px`) & Horizontal Scroll Berat**: Banyak badge memakai `text-[6px]` s/d `text-[8px]` yang pecah di layar sub-400px, tabel klasemen & bracket memaksa scroll horizontal tanpa *sticky column* atau *round pill switcher*, serta efek `backdrop-blur-3xl` berlapis yang menguras GPU mobile.
5. **Footer Web Klasik di Mode App**: [footer.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/layout/footer.tsx) masih muncul di mobile di atas floating dock, merusak ilusi aplikasi native.

---

## Peta 5 Fase Eksekusi & Opsi Desain Tiap Halaman

```mermaid
flowchart LR
    F1["Fase 1: Native PWA Shell & Gesture System"] --> F2["Fase 2: Home & League Standings"]
    F2 --> F3["Fase 3: Fixtures, Live Score & Playoff Bracket"]
    F3 --> F4["Fase 4: Players, Teams & Telemetry Sheets"]
    F4 --> F5["Fase 5: Hall of Fame, Winner & Settings"]
```

---

### FASE 1 — Fondasi Native PWA Shell, Navigasi & Sheet System
**Target File:** [layout.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/app/layout.tsx), [globals.css](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/app/globals.css), [header.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/layout/header.tsx), [mobile-bottom-nav.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/layout/mobile-bottom-nav.tsx), [footer.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/layout/footer.tsx), [pwa-register.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/pwa-register.tsx)

**Perbaikan Inti:**
- **iOS Safe-Area & Viewport Polish**: Tambah `pt-[env(safe-area-inset-top)]` pada sticky header, `overscroll-behavior-y: none`, `-webkit-tap-highlight-color: transparent`, dan cegah auto-zoom input iOS (`font-size >= 16px` pada input mobile).
- **Sembunyikan Web Footer di Mobile (`hidden md:block`)** dan sembunyikan tombol Install PWA saat `isStandalone === true`.
- **Adaptive Mobile Bottom Sheet**: Buat wrapper responsif (Desktop = `Dialog`, Mobile = iOS Bottom Sheet via [sheet.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/ui/sheet.tsx) `side="bottom"` dengan *drag pill handle* di atas) + utilitas micro-haptic (`navigator.vibrate(8)` untuk Android & spring scale feedback `active:scale-[0.97]` untuk iOS).

**Opsi Desain Shell & Navigasi Mobile:**
- **Opsi A (Recommended — Apple iOS 18 Liquid Glass Floating Capsule)**:
  - Header atas super ramping (`h-13`), transparan berlapis *specular inner border* `border-white/[0.12]`, tombol kanan diringkas menjadi **1 Control Center Pill** (berisi Audio BGM, Bahasa, Install, Settings) agar tidak sesak 4 tombol kotak.
  - Bottom Dock melayang berbentuk *capsule* kaca buram (`backdrop-blur-2xl bg-[#080d16]/85`) dengan 5 tab utama (**Home**, **Klasemen**, **Jadwal**, **Pemain**, **Lainnya/HoF & Klub** atau 5 ikon + indikator titik cahaya di bawah tab aktif).
- **Opsi B (Dynamic Island Context Header + Full-Bleed iOS Tab Bar)**:
  - Tab bar bawah rata tepi layar (*full-width native iOS Tab Bar*) dengan 5 tab murni, sementara di bagian atas terdapat *Dynamic Status Pill* mengambang yang menampilkan musim aktif & skor live saat di-scroll.
- **Opsi C (Cyber Tactical Split-Dock)**:
  - Mempertahankan bentuk *solid cyber dock* yang sekarang, tetapi dipecah menjadi pill utama (4 menu) + 1 *Floating Action Orb* di kanan bawah khusus untuk aksi cepat (Quick Score / Home).

---

### FASE 2 — Halaman Home (`/`) & League (`/league`)
**Target File:** [page.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/app/page.tsx), [live-clock.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/live-clock.tsx), [bento-leaderboard-preview.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/home/bento-leaderboard-preview.tsx), [league/page.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/app/league/page.tsx), [league-header.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/league/league-header.tsx), [broadcast-podium.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/league/broadcast-podium.tsx), [single-table.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/league/single-table.tsx), [league-cockpit-deck.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/league/league-cockpit-deck.tsx)

#### 2A. Halaman Home (`/`) — *Mobile Command Center*
Saat ini di mobile, kartu Hero memakan tinggi >550px sebelum user melihat info penting, sementara `LiveClock` (210px) dan `EditableNotice` menumpuk vertikal terlalu panjang.

**Opsi Desain Home Mobile:**
- **Opsi A (Recommended — Apple Sports Bento 2x2 + Glanceable Live Strip)**:
  - Gabungkan `LiveClock` & Status Musim ke dalam **Compact Status Pill** tepat di atas Hero.
  - Hero diringkas tajam dengan CTA *thumb-friendly*, diikuti grid **2 kolom kompak** untuk *Notice Papan Pengumuman* & *Next/Live Match Spotlight*, lalu Top-3 Klasemen & *Player Marquee* yang mulus.
- **Opsi B (Story-First Carousel Hub)**:
  - Bagian atas berupa *Horizontal Snap Cards* (`scroll-snap-type: x mandatory`) berisi: Slide 1 Hero Liga, Slide 2 Papan Pengumuman, Slide 3 Top Podium, diikuti langsung oleh Klasemen Lengkap di bawahnya.

#### 2B. Halaman League (`/league`) — *Podium, Klasemen & Admin Cockpit*
Saat ini `BroadcastPodium` dan `SingleTable` sangat padat di layar 375px, dan tombol Admin (`LeagueCockpitDeck`) berderet banyak saat mode admin terbuka.

**Opsi Desain League & Standings Mobile:**
- **Opsi A (Recommended — Sticky Segmented Control + Compact Apple Sports Table)**:
  - **Segmented Control ala iOS** yang *sticky* di bawah header untuk pindah `Divisi 1 / Divisi 2` atau `Klasemen / Bracket / Statistik / Finansial`.
  - **Broadcast Podium Mobile**: Peringkat #1 tampil sebagai *Featured Hero Pod* di atas, sementara #2 dan #3 berdampingan **2 kolom simetris** di bawahnya.
  - **Tabel Klasemen Tanpa Scroll Horizontal**: Di mobile hanya tampil kolom esensial (`#`, `Pemain/Klub`, `M`, `SG`, `Poin` tebal) dengan indikator warna zona playoff/degradasi berupa garis laser vertikal 3px di kiri baris. Ketuk baris membuka **Bottom Sheet Statistik & Form 5 Laga Terakhir**.
  - **Admin Cockpit**: Diringkas menjadi satu floating bar **"Admin Actions"** yang membuka Bottom Sheet menu manajemen musim.
- **Opsi B (Dual-Mode Toggle: Ringkas vs Lengkap + Sticky Name Column)**:
  - Pertahankan seluruh kolom (`M, M, S, K, GM, GK, SG, Form, Poin`), tetapi kolom `#` dan `Nama Pemain` dikunci (*sticky left* dengan bayangan halus) saat angka di kanan digeser horizontal.

---

### FASE 3 — Halaman Fixtures (`/fixtures`) & Tournament Bracket
**Target File:** [fixtures/page.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/app/fixtures/page.tsx), [fixture-content.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/fixtures/fixture-content.tsx), [match-row.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/fixtures/match-row.tsx), [score-form.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/score-form.tsx), [tournament-bracket.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/tournament-bracket.tsx)

**Masalah Saat Ini:**
- Di [match-row.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/fixtures/match-row.tsx), nama panjang + logo + skor + tombol aksi saling berebut ruang horizontal.
- [tournament-bracket.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/tournament-bracket.tsx) berupa kanvas pohon raksasa yang sulit dinavigasi satu tangan di layar potret.

**Opsi Desain Fixtures & Input Skor Mobile:**
- **Opsi A (Recommended — Apple Sports Matchup Card + Stepper Score Sheet)**:
  - Kartu laga menggunakan tata letak **Broadcast Scorebug Simetris**: Baris atas berisi *Tanggal/Round Pill* & status `LIVE / FT`; bagian tengah `[Logo + Nama Kiri]` — **`[Skor Besar Tabular]`** — `[Nama Kanan + Logo]`.
  - Filter Pekan/Matchday berbentuk **Horizontal Pill Scroller** yang otomatis *auto-scroll* ke pekan aktif.
  - Input Skor Admin berubah menjadi **Native iOS Bottom Sheet** dengan tombol stepper besar `+` / `-` berukuran `48x48px` (sangat nyaman ditekan jempol di pinggir lapangan tanpa mengetik keyboard).
- **Opsi B (Stacked Two-Row Match Row ala FotMob / SofaScore)**:
  - Tim Home di baris 1 (Logo + Nama di kiri, Skor di kanan ujung) dan Tim Away di baris 2. Nama pemain/tim sepanjang apa pun **100% tidak akan terpotong (`truncate`)**.

**Opsi Desain Playoff Bracket Mobile:**
- **Opsi A (Recommended — Round Pill Tabs + Swipeable Stage Track)**:
  - Di mobile, tampilkan pill tab di atas (`Upper Semis`, `Lower R1`, `Final`, `Grand Final`). Geser kiri/kanan berpindah babak dengan mulus (`snap-x`), lengkap dengan indikator alur lolos ke babak berikutnya, plus tombol kecil *"Lihat Peta Penuh"* jika ingin zoom-out kanvas utuh.
- **Opsi B (Interactive Pan-Zoom Mini-Canvas)**:
  - Tetap menampilkan pohon bracket utuh di mobile, namun diberi skala kompak dengan navigasi *mini-map indicator* di sudut bawah.

---

### FASE 4 — Halaman Players (`/players`) & Teams (`/teams`)
**Target File:** [players/page.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/app/players/page.tsx), [player-list.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/player-list.tsx), [player-mobile-pod.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/player/player-mobile-pod.tsx), [player-performance-dialog.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/player-performance-dialog.tsx), [teams/page.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/app/teams/page.tsx), [team-list.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/team-list.tsx)

**Perbaikan Inti:**
- Sticky Search & Filter Tier Bar di `/players` yang menempel rapi saat scroll ratusan statistik.
- `PlayerPerformanceDialog` diubah menjadi **90vh iOS Sheet** dengan header profil sticky dan tab *Intel / Match History / MMR Trend* yang mudah digeser.

**Opsi Desain Players & Teams Mobile:**
- **Opsi A (Recommended — Spotlight Top-3 Carousel + Compact Athlete Pods & Apple Wallet Club Grid)**:
  - **Players**: Peringkat #1–#3 tampil sebagai **3D Holo Spotlight Cards** yang bisa di-*swipe* di bagian atas; peringkat #4 dst tampil sebagai `PlayerMobilePod` yang dirapikan (hirarki MMR & Win-Rate Bar bersih tanpa teks `<9px`).
  - **Teams**: Grid 2 kolom bergaya **Apple Wallet Pass** — latar kartu memancarkan *subtle ambient glow* warna klub, lambang klub tajam di tengah, badge Tier metalik, dan *tap-to-expand* daftar pemain pengguna klub tersebut.
- **Opsi B (Dense Leaderboard List + Quick Compare)**:
  - Daftar seluruh pemain seragam berbentuk baris kompak seperti Apple Fitness Leaderboard agar muat 7–8 pemain dalam satu layar tanpa perlu banyak scroll.

---

### FASE 5 — Halaman Hall of Fame (`/hall-of-fame`), Winner (`/league/winner`) & Settings (`/settings`)
**Target File:** [hall-of-fame/page.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/app/hall-of-fame/page.tsx), [season-record-card.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/components/season-record-card.tsx), [winner/page.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/app/league/winner/page.tsx), [settings/page.tsx](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/src/app/settings/page.tsx), serta seluruh `*-share-dialog.tsx`

**Opsi Desain:**
- **Hall of Fame (`/hall-of-fame`) & Winner (`/league/winner`)**:
  - **Opsi A (Recommended — Trophy Cabinet Snap Showcase + Native Web Share)**:
    - *Dynasty Leaders* (Pengoleksi gelar terbanyak) tampil sebagai horizontal podium cards di atas.
    - `SeasonRecordCard` dirapikan untuk rasio potret mobile (grid statistik 2x2 bersih, tanpa tooltip hover yang tidak berfungsi di layar sentuh — semua label langsung terbaca jelas).
    - Seluruh fitur Share (`MatchShareDialog`, `StandingsShareDialog`, `KnockoutShareDialog`) diintegrasikan dengan **`navigator.share({ files })` (iOS/Android Native Share Sheet)** sehingga sekali tap langsung bisa kirim gambar ke WhatsApp Grup Liga atau Instagram Story!
  - **Opsi B (Accordion Timeline Chronicle)**:
    - Arsip musim disusun berupa linimasa vertikal ringkas yang terbuka (*expand*) saat diketuk.
- **Settings (`/settings`)**:
  - **Opsi A (Recommended — iOS Grouped Inset List)**:
    - Mengubah deretan kartu besar menjadi **iOS Settings Grouped List** (`rounded-2xl bg-white/[0.04]` dengan *hairline divider*): Grup *Tampilan & Bahasa*, Grup *Audio BGM Stadium*, Grup *Status Aplikasi PWA*, dan Grup *Admin Security & Database Sync* (dilindungi Bottom Sheet PIN/Password).

---

## Rekomendasi Model AI & Mode Effort untuk Eksekusi

> [!IMPORTANT]
> Di workspace Anda terdapat aturan pada [AGENTS.md](file:///d:/Website/Antigravity/BM%20LEAGUE%2088/AGENTS.md) yang mencatat preferensi umum (`Gemini Argon 4` untuk diskusi & `Gemini 3.8 Flash` untuk coding). Namun khusus untuk **pilihan model generasi terbaru yang Anda tanyakan (`Neon` / `Hydrogen` / `Carbon`) beserta level mode (`Low` / `Med` / `High`)**, berikut panduan paling optimal untuk proyek UI sekelas Apple ini:

### Perbandingan Karakteristik Model (`Carbon` vs `Neon` vs `Hydrogen`)
| Model | Karakteristik Utama | Kecocokan untuk Apple-Grade Mobile UI Refactor |
| :--- | :--- | :--- |
| **Carbon** *(Pilihan Utama Terbaik)* | Penalaran arsitektur lintas-file paling dalam, sangat presisi menjaga *design tokens*, konsistensi komponen React/Tailwind kompleks, serta jarang merusak logika state/Firestore yang sudah ada. | **Sangat Direkomendasikan** untuk eksekusi UI kompleks, refaktor navigasi/sheet, klasemen, dan bracket. |
| **Neon** *(Cepat & Responsif untuk Polish Visual)* | Cepat, gesit, kreatif dalam *styling* CSS/animasi mikro, dan hemat waktu tunggu. | Cocok untuk **iterasi cepat / revisi kecil** per komponen tunggal (mis. mempercantik kartu klub atau merapikan spacing). |
| **Hydrogen** *(Ultra-Ringan)* | Sangat cepat untuk tugas mekanis sederhana, namun kurang mendalam jika harus menjaga harmoni desain di file berukuran 600–1.900 baris seperti `tournament-bracket.tsx` atau `hall-of-fame/page.tsx`. | Kurang disarankan untuk perombakan desain menyeluruh. |

### Rekomendasi Kombinasi Model + Mode per Fase
1. **Fase 1 (PWA Shell, Safe-Area, Bottom Nav & Adaptive Sheet)** → Gunakan **Carbon — Mode `High`**
   *Alasan:* Fase ini menyentuh fondasi global (`layout.tsx`, `header.tsx`, `mobile-bottom-nav.tsx`, dan primitif Sheet/Dialog). Presisi tinggi di Fase 1 akan menentukan kualitas seluruh halaman berikutnya.
2. **Fase 2 (Home & League Standings / Podium)** → Gunakan **Carbon — Mode `High`** (atau minimal `Med`)
   *Alasan:* File `single-table.tsx` (684 baris) dan `league/page.tsx` (604 baris) memiliki banyak kondisi tipe musim (`Single`, `Co-Op`, `Hybrid`, `Divisi 1/2`). Mode `High` memastikan tidak ada regresi logika saat merombak tampilan mobile.
3. **Fase 3 (Fixtures, Stepper Score Sheet & Mobile Bracket)** → Gunakan **Carbon — Mode `High`**
   *Alasan:* `tournament-bracket.tsx` mencapai ~1.947 baris dan `fixtures/page.tsx` ~995 baris. Wajib memakai **Carbon (High)** agar transisi tampilan mobile vs desktop tetap utuh 100%.
4. **Fase 4 (Players, Teams & Telemetry Bottom Sheet)** → Gunakan **Carbon — Mode `Med`** (atau **Neon — Mode `High`**)
   *Alasan:* Fokusnya murni pada tata letak kartu, sticky filter bar, dan konversi dialog ke sheet.
5. **Fase 5 (Hall of Fame, Native Web Share & iOS Settings)** → Gunakan **Carbon — Mode `Med`**
   *Alasan:* Cukup terstruktur; mode `Med` memberikan keseimbangan kecepatan dan ketelitian yang pas untuk integrasi `navigator.share` dan tata letak iOS Grouped Settings.

> [!TIP]
> **Rumus Singkat Eksekusi Terbaik:**
> Jalankan **1 Prompt per 1 Fase** secara berurutan menggunakan **Gemini Carbon (Mode `High` untuk Fase 1–3, dan Mode `Med` untuk Fase 4–5)**. Jangan menggabungkan semua 5 fase dalam 1 prompt tunggal agar hasil setiap halaman benar-benar dipoles maksimal (*pixel-perfect*) dan tervalidasi `npm run typecheck` serta `npm run build`.

---

## Keputusan Arsitektur Desain yang Dikunci (Locked-In Choices)

- **Fase 1 (Shell & Navigasi):** **Opsi A — iOS 18 Liquid Glass Floating Capsule** + Header ramping dengan Control Center Pill & Safe-Area penuh.
- **Fase 2 (Home & Klasemen):** **Opsi A — Zero-Horizontal-Scroll Apple Sports Table** (kolom esensial `#`, `Pemain/Klub`, `M`, `SG`, `Poin` + garis zona kualifikasi/degradasi + tap baris membuka iOS Bottom Sheet detail lengkap).
- **Fase 3 (Jadwal & Bracket):** **Opsi B untuk Kartu Laga — Stacked Two-Row Match Card ala FotMob/SofaScore** (Tim/Pemain 1 di baris atas & Tim/Pemain 2 di baris bawah dengan skor rata kanan sejajar presisi `tabular-nums`, sehingga nama sepanjang apa pun 100% utuh tidak terpotong) + **Stepper Score Bottom Sheet** + **Round Pill Switcher Bracket**.
- **Fase 4 & 5 (Players, Teams, HoF, Settings):** **Opsi A — Apple Sports / Wallet / iOS Grouped Inset List + Native Web Share Sheet (`navigator.share`)**.

---

## Master Prompt Siap Pakai untuk Eksekusi (Sesuai Pilihan Final)

Salin dan tempel **1 prompt per fase** secara berurutan menggunakan **Gemini Carbon (`High` untuk Fase 1–3, `Med`/`High` untuk Fase 4–5)**:

### Prompt Eksekusi — Fase 1 (Global PWA Shell & Liquid Glass Floating Nav)
```text
Bertindaklah sebagai Principal Apple iOS & Mobile PWA Engineer. Eksekusi FASE 1 transformasi Mobile View PWA untuk BM LEAGUE 88 dengan standar kualitas Apple Sports / iOS 18 Liquid Glass, tanpa merusak tampilan Desktop (`md:` ke atas) dan tanpa mengubah logika bisnis/Firestore:

1. Safe-Area & Native PWA Polish (`src/app/layout.tsx`, `src/app/globals.css`, `src/components/pwa-register.tsx`):
   - Tambahkan dukungan penuh `env(safe-area-inset-top)` dan `env(safe-area-inset-bottom)` untuk mode standalone iOS/Android.
   - Terapkan `-webkit-tap-highlight-color: transparent`, `overscroll-behavior-y: none`, smooth touch scrolling, dan pastikan seluruh input form di mobile memiliki ukuran font minimal 16px (`text-base md:text-sm`) agar iOS Safari tidak melakukan auto-zoom saat mengetik.
   - Sembunyikan `Footer` di tampilan mobile (`hidden md:block`) agar tidak bertabrakan dengan floating dock bawah.
   - Sembunyikan tombol Install PWA di Header jika aplikasi sudah berjalan dalam `isStandalone === true`.

2. Apple Liquid Glass Header & Floating Capsule Bottom Nav (`src/components/layout/header.tsx`, `src/components/layout/mobile-bottom-nav.tsx`):
   - Rampingkan Header mobile dengan tinggi ergonomis + `pt-[env(safe-area-inset-top)]`, efek kaca `backdrop-blur-2xl bg-black/75` dengan specular hairline border `border-white/[0.12]`, dan ringkas deretan utilitas kanan (Audio BGM, Bahasa, Install PWA, Settings) menjadi Control Center Pill / Action Group yang bersih, tidak sesak, dengan touch target nyaman.
   - Rombak `MobileBottomNav` menjadi **iOS 18 Liquid Glass Floating Capsule** (`backdrop-blur-2xl bg-[#080d16]/85`, border kaca bercahaya tipis `border-white/[0.14]`, bayangan lembut mendalam) dengan navigasi lengkap termasuk Home (`/`), Klasemen (`/league`), Jadwal (`/fixtures`), Pemain (`/players`), Klub (`/teams`), atau HoF (`/hall-of-fame`) yang ergonomis di satu jempol, lengkap dengan pill indikator aktif yang halus, `active:scale-95` spring transition, dan helper ringan haptic feedback (`navigator.vibrate?.(8)`).

3. Reusable Adaptive Mobile Bottom Sheet (`src/components/ui/responsive-modal.tsx` atau ekstensi `src/components/ui/sheet.tsx`):
   - Buat komponen wrapper responsif yang merender `Dialog` standar di desktop (`md:` ke atas), namun otomatis merender **iOS Bottom Sheet** di mobile (`side="bottom"`, `rounded-t-[28px]`, top drag handle pill abu-abu terang, `max-h-[90dvh]` dengan internal scroll aman + `pb-[env(safe-area-inset-bottom)]`), siap dipakai oleh form & modal di fase berikutnya.

4. Validasi: Jalankan `npm run typecheck` dan pastikan 0 error.
```

### Prompt Eksekusi — Fase 2 (Home & Zero-Scroll Apple Sports Standings)
```text
Lanjutkan ke FASE 2 transformasi Mobile View PWA BM LEAGUE 88 (standar Apple Sports × Cyber Broadcast HUD, pertahankan tampilan Desktop `md:` tetap utuh):

1. Home Mobile Command Center (`src/app/page.tsx`, `src/components/live-clock.tsx`, `src/components/home/bento-leaderboard-preview.tsx`):
   - Padatkan tata letak di bawah breakpoint `md:` agar seluruh informasi esensial langsung terlihat (glanceable): ubah LiveClock di mobile menjadi Compact Live Status Pill/Strip yang elegan, rapikan proporsi Hero Card & Quick Action Buttons dengan touch target minimal 44px, tata Notice & Preview Klasemen secara presisi, dan hilangkan teks mikro di bawah 9px–10px.

2. League Page, Podium & Klasemen Opsi A (`src/app/league/page.tsx`, `src/components/league/league-header.tsx`, `src/components/league/broadcast-podium.tsx`, `src/components/league/single-table.tsx`, `src/components/league/league-cockpit-deck.tsx`, `src/components/league/admin-auth-dialog.tsx`):
   - Buat **Sticky iOS Segmented Control** yang mulus di bawah header untuk perpindahan Divisi 1 / Divisi 2 atau Grup di mobile.
   - Pada `BroadcastPodium` di mobile: tampilkan Peringkat #1 sebagai Featured Hero Card di atas, diikuti Peringkat #2 dan #3 berdampingan **2 kolom simetris** di bawahnya.
   - Pada `SingleTable` di mobile (**Desain Opsi A — Tanpa Horizontal Scroll**): tampilkan hanya kolom esensial yang muat 100% di layar potret (`#` + indikator garis vertikal 3px warna zona playoff/promosi/degradasi, Avatar/Crest + Nama Pemain & Klub + Tier Badge ringkas, `M` [Main], `SG` [Selisih Gol], dan `Poin` tebal `tabular-nums`). Pastikan di desktop (`md:`) seluruh kolom lengkap tetap tampil seperti semula. Saat baris di-tap di mobile, buka Bottom Sheet performa/detail lengkap pemain tersebut (M/S/K, GM/GK, Form 5 laga terakhir, MMR).
   - Ringkas `LeagueCockpitDeck` (panel tombol Admin) di mobile menjadi satu floating/compact bar **"Admin Control"** yang membuka Adaptive Bottom Sheet berisi seluruh aksi manajemen musim. Gunakan Adaptive Bottom Sheet juga untuk `AdminAuthDialog`.

3. Validasi: Jalankan `npm run typecheck` dan pastikan 0 error.
```

### Prompt Eksekusi — Fase 3 (FotMob Stacked Fixtures, Stepper Score Sheet & Mobile Bracket)
```text
Lanjutkan ke FASE 3 transformasi Mobile View PWA BM LEAGUE 88 untuk halaman Fixtures (`/fixtures`) dan Tournament Bracket (pertahankan tampilan Desktop `md:` tetap utuh):

1. Fixtures Filter & Stacked Two-Row Match Card — Opsi B (`src/app/fixtures/page.tsx`, `src/components/fixtures/fixture-content.tsx`, `src/components/fixtures/match-row.tsx`):
   - Buat filter Matchday/Round & pencarian menjadi **Sticky Horizontal Pill Scroller** yang mulus digeser satu jempol.
   - Desain ulang tampilan mobile `MatchRow` menggunakan **Opsi B — Stacked Two-Row Match Layout ala FotMob / SofaScore / Apple Sports**:
     * Bagian header kartu tipis menampilkan Status Pill (`LIVE` berkedip / `FT` / Tanggal & Jam) + Badge Babak/Grup + tombol Share/Edit kompak.
     * Bagian utama terdiri dari **2 baris bertumpuk vertikal**:
       - **Baris 1 (Kubu 1):** Crest/Logo klub tajam + Nama Pemain/Pasangan Co-Op & Nama Klub rata kiri (ruang lebar sehingga nama panjang tidak terpotong buruk) + Skor/Wins besar `tabular-nums` rata kanan sejajar vertikal.
       - **Baris 2 (Kubu 2):** Crest/Logo klub tajam + Nama Pemain/Pasangan Co-Op & Nama Klub rata kiri + Skor/Wins besar `tabular-nums` rata kanan.
     * Berikan aksen highlight tegas pada baris pemenang dan redup halus pada pihak yang kalah saat laga selesai (`FT`), serta pertahankan tata letak horizontal asli untuk layar Desktop (`md:` ke atas).

2. Thumb-Friendly Score Input Bottom Sheet (`src/components/score-form.tsx`):
   - Di mobile, tampilkan form input skor sebagai **iOS Bottom Sheet** dengan kontrol stepper tombol `-` dan `+` berukuran besar (`48x48px`) untuk masing-masing kubu agar Admin dapat menginput/mengubah skor dengan satu jempol secara instan tanpa harus mengetik angka di keyboard kecil.

3. Mobile-Native Playoff Bracket (`src/components/tournament-bracket.tsx`):
   - Di mobile (`< md`), tambahkan navigasi **Round Pill Switcher** (mis. Upper Semis, Lower R1, Final, Grand Final) dengan **Horizontal Snap Stage Track** sehingga user bisa menggeser antar babak dengan satu jempol secara fokus dan terbaca jelas, dilengkapi tombol toggle *"Full Bracket Map"* bila user ingin melihat pohon utuh, sembari menjaga kanvas bracket Desktop (`md:`) 100% utuh seperti semula.

4. Validasi: Jalankan `npm run typecheck` dan pastikan 0 error.
```

### Prompt Eksekusi — Fase 4 (Players, Teams & Telemetry Sheets)
```text
Lanjutkan ke FASE 4 transformasi Mobile View PWA BM LEAGUE 88 untuk halaman Players (`/players`) dan Teams (`/teams`) (pertahankan tampilan Desktop `md:` tetap utuh):

1. Players Hub & Athlete Telemetry Sheet (`src/app/players/page.tsx`, `src/components/player-list.tsx`, `src/components/player/player-mobile-pod.tsx`, `src/components/player-performance-dialog.tsx`, `src/components/player-form.tsx`):
   - Buat Search Bar + Tier Filter Pills menempel (**Sticky Liquid Glass Filter Bar**) di bawah header saat daftar pemain di-scroll di mobile.
   - Tampilkan Top-3 pemain teratas (saat tidak sedang memfilter pencarian) sebagai **Swipeable Spotlight Holo Cards** (`snap-x`) di bagian atas mobile, diikuti daftar `PlayerMobilePod` yang disempurnakan (tipografi minimal 10px, hirarki MMR & stacked Win/Draw/Loss bar tajam).
   - Konversi `PlayerPerformanceDialog` dan `PlayerForm` di mobile menjadi **90dvh iOS Bottom Sheet** dengan sticky athlete header dan perpindahan tab statistik yang mulus.

2. Teams Apple Wallet Pass Grid (`src/app/teams/page.tsx`, `src/components/team-list.tsx`, `src/components/team-form.tsx`):
   - Sempurnakan grid 2 kolom di mobile dengan estetika **Apple Wallet Pass / Premium Club Crest** (proporsi kartu konsisten, subtle ambient glow, lambang klub tajam, badge Tier metalik bersih, dan form tambah/edit klub berbentuk iOS Bottom Sheet di mobile).

3. Validasi: Jalankan `npm run typecheck` dan pastikan 0 error.
```

### Prompt Eksekusi — Fase 5 (Hall of Fame, Native Share & iOS Settings)
```text
Lanjutkan ke FASE 5 (Final) transformasi Mobile View PWA BM LEAGUE 88 untuk Hall of Fame (`/hall-of-fame`), Winner (`/league/winner`), Share Cards, dan Settings (`/settings`):

1. Hall of Fame & Winner Showcase (`src/app/hall-of-fame/page.tsx`, `src/components/season-record-card.tsx`, `src/app/league/winner/page.tsx`):
   - Tata ulang *Dynasty Leaders* di mobile menjadi **Horizontal Snap Podium Cards** yang mewah.
   - Optimalkan `SeasonRecordCard` untuk layar potret mobile: pastikan seluruh label & nilai statistik terbaca langsung dengan jelas tanpa bergantung pada hover tooltip desktop, serta rapikan proporsi selebrasi juara di `/league/winner` untuk layar HP.

2. Native Mobile Share Sheet Integration (`src/components/match-share-dialog.tsx`, `src/components/standings-share-dialog.tsx`, `src/components/knockout-share-dialog.tsx`):
   - Tampilkan preview poster share di dalam **iOS Bottom Sheet** pada mobile, dan integrasikan **Web Share API (`navigator.canShare` & `navigator.share({ files })`)** menggunakan blob PNG hasil render `html-to-image` sehingga pengguna iPhone/Android bisa langsung membagikan poster ke WhatsApp Grup / Instagram Story dalam 1 tap, dengan fallback download gambar otomatis jika browser tidak mendukung file sharing.

3. iOS Grouped Settings (`src/app/settings/page.tsx`):
   - Rombak tampilan mobile `/settings` menjadi **iOS-style Grouped Inset Cards** (`rounded-2xl bg-white/[0.04]` dengan hairline divider bersih) yang terorganisir rapi per kategori: *Tampilan & Bahasa*, *Audio BGM Stadium*, *Status Aplikasi PWA*, serta *Admin Security & Database Career Sync*, dengan dialog konfirmasi password menggunakan Adaptive Bottom Sheet.

4. Final QA: Jalankan `npm run typecheck` dan `npm run build` hingga sukses penuh 0 error.
```
