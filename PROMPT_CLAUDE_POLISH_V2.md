# POLISH & SIGNATURE FEATURE PROMPT (V2) — CLAUDE CODE (`/web`)

**Project:** JadwalTeduh — Outdoor WBGT Shift Re-Sequencer for Indonesian Field Crews  
**Mission:** Upgrade the working 4-step app in `/web` from "good functional UI" to an **unmistakable hackathon winner** by adding (1) an ATLAS-inspired signature interactive thermal centerpiece on the entry screen, (2) ultra-low-friction input defaults, (3) a purposeful compiling/loading interstitial between Step 2 and Step 3, and (4) strict wireframe-locked, zero-slop designs for the Timeline and WhatsApp Shift Card.

---

## 0. HARD BOUNDARIES & SKILLS

- **Folder Lock:** ONLY edit files inside `/web/**`. NEVER touch `/engine`, `/data`, `/tests`, `SPEC.md`, or `AGENTS.md`.
- **Keep Backend Wiring 100% Intact:** Preserve `GET /api/health`, `GET /api/presets`, `POST /api/compile` on `http://localhost:8000` (with offline mock fallback) and keep every `SPEC.md` honesty guardrail intact (including identical 7.0h tasks across both demo presets and zero forbidden phrases).
- **Use Installed Skills Intentionally:**
  - Use **`taste-skill` / `design-taste-frontend`** for editorial typography, high-contrast craft, and **mandatory Chrome visual inspection** (`1280×800` desktop + `390×844` mobile) before finishing.
  - Use **`algorithmic-art`** + **Meng To's GSAP / Canvas-WebGL skills** to craft the **Step 0 Signature Thermal Centerpiece** ("Radar ISBB") and smooth step transitions—while keeping Steps 1–4 operational screens calm, crisp, and fast.
  - Always respect `prefers-reduced-motion` and throttle particle/contour density on mobile (`window.innerWidth < 768`).

---

## 1. THE SIGNATURE CENTERPIECE (STEP 0 — "GET STARTED" HERO)

Inspired by the precision-instrument feel of `adhibalamurugan.com/atlas`—where one unforgettable interactive visual sets the entire project apart from generic AI apps—create a **Step 0 Landing / Get Started Hero** that opens directly into the guided wizard.

### Concept: **"RADAR ISBB" — Interactive Solar-Thermal Horizon & Indonesia Heat-Stress Field**
- **Full-Viewport Dark Precision Canvas (`#090B0E`):**
  - Renders a silky, live **HTML5 Canvas / WebGL thermal infrared contour field** (flowing topographic heat-isolines inspired by `algorithmic-art`, seeded deterministically so it always looks refined, never chaotic noise).
  - As the user scrubs the interactive **Time-of-Day Dial (`06:00 → 17:00 WIB`)** (or lets it gently auto-sweep until touched), the entire thermal field shifts smoothly from cool pre-dawn slate-teal (`06:00`, ISBB `~24°C`) through warm amber (`09:30`, `~27.5°C`) into intense radiant crimson-orange at solar noon (`12:30`, `~30.8°C`), then cools back down toward `16:30`.
  - **Interactive Indonesia Thermal Map / Solar Arc Centerpiece (Right / Center-Right on Desktop, Top on Mobile):**
    - A precision-drawn vector/canvas silhouette of **Indonesia (Java, Sumatra, Kalimantan, Sulawesi)** with glowing thermal radar nodes for key work hubs (**Jakarta, Bandung, Surabaya, Semarang, Makassar, Medan**) OR a sleek **2D/Canvas Solar-Elevation Arc + Radiant Heat Field** that shows the sun climbing overhead, casting live radiant heat waves onto an outdoor site while a precision **WBGT vs. Air Temp Comparison Gauge** updates in real time.
    - Clicking any city beacon on the radar updates the live HUD readout AND pre-selects that city when clicking Start!
  - **The "3-Second Aha!" Live HUD Readout:**
    - Displays two synchronized numbers as the clock scrubs:
      - `Suhu Udara (Aplikasi Cuaca): 33.4°C` *(muted, looks ordinary)*
      - `Estimasi ISBB Luar Ruang: 30.8°C` *(glows crimson at midday — `MELAMPAUI BATAS KERJA BERAT · NAB 27.5°C`)*
    - Subtle honest micro-caption: *"Simulasi ilustratif berbasis model Liljegren (2008) — pilih lokasi nyata di langkah berikutnya."*
  - **Editorial Left Column (Clean, Confident, Zero Clutter):**
    - Subtle kicker: `PERMENAKER NO. 5/2018 · ZERO-HARDWARE FIELD TOOL`
    - Bold display headline (`Plus Jakarta Sans` / `Space Grotesk`, tight tracking):
      **"33°C terlihat biasa. Di bawah terik matahari, pekerja sudah di batas bahaya."**
    - 1-sentence value prop: *"JadwalTeduh menghitung estimasi panas radiasi (ISBB) dan menyusun ulang jam kerja berat kru lapangan menjadi kartu WhatsApp siap pakai."*
    - **Primary CTA:** Bold warm-amber button **`Mulai Susun Jadwal →`** (smooth GSAP exit transition into Step 1).
    - **Direct Stage-Demo Shortcuts (Subtle Ghost Links Underneath):**
      - `Demo: Hari Panas Biasa (Bandung)`
      - `Demo: Panas Ekstrem (Surabaya, Okt 2025)`
      *(Clicking either skips straight to Step 2 or Step 3 with that real preset pre-loaded so a live 3-minute hackathon pitch is effortless!)*

---

## 2. MINIMIZE DATA ENTRY (MAKE STEPS 1 & 2 EFFORTLESS, NOT AWKWARD)

Cut user friction from ~15 awkward form clicks down to **2–3 natural taps**:

### Step 1 — Lokasi & Tanggal (Instant Defaults)
- **Zero raw lat/lon inputs.**
- Top row: **Search bar** (Open-Meteo Geocoding + 25-city offline fallback) + **1-tap `Lokasi Saya (GPS)` button**.
- Right below search: **1-tap Quick City & Demo Chips** (`Bandung · Demo Biasa`, `Surabaya · Ekstrem Okt 2025`, `Jakarta Utara`, `Bekasi`, `Semarang`).
- Clean interactive **Leaflet Map** (`height: 240px–280px`) showing the dropped pin—tap anywhere to move it.
- Compact single-row **Date & Shift Bar**: Quick chips (`Hari Ini`, `Besok`, `Pilih Tanggal`) + simple shift window pill (`07:00 – 16:00`, expandable only if someone wants to edit).

### Step 2 — Pekerjaan & Tim ("Paket Proyek" First, Details Hidden Until Needed)
Stop showing an awkward multi-column CRUD table with start hours, dropdowns, and locks exposed for every row.
1. **Top Section — 1-Tap "Paket Proyek" Templates (Instant Setup):**
   - **`Struktur & Drainase`** *(Default — pre-loads exact `SPEC.md` 4 tasks = 7.0h: Pembesian 2j, Angkut Material 2j, Bekisting 2j, Rapih Alat 1j)*
   - **`Pasang Bata & Plester`** *(Aduk semen manual 2j, Angkut bata 2j, Pasang bata 2j, Cek & rapih 1j)*
   - **`Galian & Jalan`** *(Gali parit 2j, Angkut tanah 2j, Pemadatan/bekisting 2j, Rapih alat 1j)*
   *(Ensure switching to either `demo_normal` or `demo_extreme_2025` always uses the exact identical `SPEC.md` 7.0h task list so comparisons remain 100% fair!)*
2. **Active Task List — Ultra-Clean Single-Line Rows:**
   - Each row shows ONLY:
     - Left: Effort color dot + **Task Name** + subtle Indonesian effort label (`Berat`, `Sedang`, `Ringan`)
     - Right: Compact `-  2 jam  +` stepper + tiny `⋮` / `Atur` button (clicking expands optional start-time & `Kunci jam tetap` toggle inline) + `×` remove.
   - **Add Task (`+ Tambah Pekerjaan`):** Opens a clean popover/sheet with 1-tap Indonesian job chips grouped by plain-language effort cues (*Ringan — bisa ngobrol santai*, *Sedang — gerak stabil*, *Berat — angkat beban / tenaga penuh*, *Sangat Berat — maksimal terus-menerus*) so nobody ever guesses Permenaker terminology.
3. **Compact Acclimatization Strip (1-Tap Toggle):**
   - Single clean card: **"Ada pekerja baru (Hari 1–4) atau baru masuk setelah libur ≥1 minggu?"** `[Toggle]`
   - When ON, defaults immediately to the most common risk case (**`2 Pekerja Baru · Hari ke-1 (Batas 20%) · Tugas: Pembesian`**) with simple pill selectors if they want to change Day 1–4, count, or returning status, plus the concise 1-sentence OSHA note (*real task intensity at capped duration → Shade/Rest*).
4. **Primary CTA:** **`Susun Jadwal Teduh →`**

---

## 3. DEDICATED COMPILING / LOADING STAGE (STEP 2 → STEP 3 TRANSITION)

When the user clicks **`Susun Jadwal Teduh →`**, transition smoothly into a dedicated, reassuring **Compiling Screen** (minimum `1.5s` visual duration synchronized with the real `POST /api/compile` Promise, so it never flashes awkwardly or hangs):
- Clean centered card on soft surface (or matching dark precision strip) with a smooth animated thermal progress bar and **3 live sequential engineering steps** checking off one by one:
  1. `✓ Mengambil data cuaca per jam — {site_name} ({date})` *(Open-Meteo)*
  2. `✓ Menghitung Estimasi ISBB / WBGT luar ruang` *(Model fisika Liljegren 2008)*
  3. `✓ Menyusun ulang tugas berat sesuai NAB Permenaker 5/2018` *(+ jalur aklimatisasi jika aktif)*
- Once API responds + animation finishes, glide smoothly into Step 3. Handle API errors cleanly with an automatic offline-cache fallback notice rather than getting stuck.

---

## 4. STRICT ANTI-SLOP BLUEPRINT FOR THE TIMELINE (STEP 3)

**CRITICAL:** Do NOT improvise a messy two-column stack of chunky rounded cards with 5 badges each. Build the Step 3 timeline strictly following this **Synchronized Thermal-Diff Grid** specification:

### Top of Step 3 (Calm Executive Strip)
- Clean location/date/source metadata bar (`📍 {site_name} · 📅 {date} · 📡 {data_source}`).
- **2 Separate KPI Cards** (clean white surface, `1px solid #E2E8F0`, large `tabular-nums`, generous whitespace — zero loud gradient fills):
  1. **Keamanan Permenaker 5/2018:** `4 → 0` jam lewat batas (`4 pelanggaran NAB dihapus` in emerald)
  2. **Output & Jeda Panas:** `7.0 jam` kerja aman dipertahankan · `+1.5 jam` jeda teduh wajib *(Catatan: berlaku untuk harian & borongan)*
- **Extreme-Day Shortfall Alert** (only when `!feasible_all_tasks`): Crisp hairline red-tinted callout with exact live `unschedulable_hours` + `lookahead_tomorrow` cooler morning slots.

### Segmented View Switcher (Keep Step 3 Uncluttered!)
Clean 2-tab pill control right above the schedule:
- **`Perbandingan Jadwal`** *(Default active)*
- **`Grafik Panas (ISBB vs Suhu)`** *(Clean Recharts chart + collapsible raw meteorological data drawer)*

### Exact Timeline Layout Blueprint (`Perbandingan Jadwal`)
Use a **single unified hour-aligned grid** (`07:00` to `15:00`, one fixed-height row per hour, `min-h-[58px]`, separated ONLY by `1px solid #E5E7EB` hairlines — NO nested outer card boxes around every hour!):

```text
+--------+----------+------------------------------------+------------------------------------------+
| JAM    | ISBB     | JADWAL AWAL (SEBELUM)              | JADWAL TEDUH (SESUDAH)                   |
+--------+----------+------------------------------------+------------------------------------------+
| 07:00  | [▪] 26.2°| │ Rapih Alat (Teduh)               | ┃ Pembesian (Berat)          45m / 15m   |
|        |          | │ 60m kerja                        | ┃ [========|---]  ↗ Digeser lebih pagi   |
+--------+----------+------------------------------------+------------------------------------------+
| 08:00  | [▪] 26.9°|   Jeda / Kosong                    | ┃ Pembesian (Berat)          45m / 15m   |
|        |          |                                    | ┃ [========|---]  ↗ Digeser lebih pagi   |
+--------+----------+------------------------------------+------------------------------------------+
| 11:00  | [▪] 29.8°| ┃ Pembesian (Berat)   LEWAT BATAS  | · Istirahat / Teduh — Puncak Panas       |
|        |          | ┃ 60m nonstop (Batas 30m)          |   (ISBB 29.8°C · Hindari kerja berat)    |
+--------+----------+------------------------------------+------------------------------------------+
```

**Strict Visual Rules for Every Row (DO NOT BREAK):**
1. **Shared Left Heat Column (`JAM` + `ISBB`):** Every row shares one exact time (`07:00`, `tabular-nums`) and one compact thermal pill whose dot/tint maps cleanly to WBGT severity (`≤27.5°C` emerald, `27.6–29.0°C` amber, `>29.0°C` red).
2. **Strict 2-Line Cell Budget:** Inside each schedule cell, show AT MOST:
   - Line 1: **Task Name** (left) + crisp short status/split (`45m / 15m` or `LEWAT BATAS` on right).
   - Line 2: A sleek **4px micro-ratio bar** (solid work segment + soft rest segment) OR subtle 3-word note (`↗ Digeser lebih pagi` / `Jeda puncak panas`).
   - **NO** multi-badge clutter, **NO** redundant temperature text inside the task cell (it's already in the shared `ISBB` column!), **NO** heavy borders or drop-shadows per row.
3. **Mobile Responsive (`< 768px`):** Automatically switch the two right columns into a crisp **`Jadwal Awal` | `Jadwal Teduh`** toggle while keeping the exact same `JAM | ISBB | JADWAL` 3-column grid so nothing squishes or wraps awkwardly!
4. **Track B (Acclimatization):** When enabled, add a clean third pill to the top toggle (or a clean aligned tab right above the table): **`Tim Utama (Veteran)` | `Tim Baru · Hari {day} ({cap_pct}%)`** rendering in the **exact same clean grid** (real task hours in amber/navy, remaining hours in calm sky-blue `Teduh / Istirahat`).

---

## 5. STRICT ANTI-SLOP BLUEPRINT FOR THE WHATSAPP SHIFT CARD (STEP 4)

Redesign `WhatsappCard.tsx` as a **razor-sharp Swiss-grid Field Dispatch Ticket** (NOT a colorful dashboard screenshot). Self-contained inside `cardRef` using **system sans + monospace fonts and inline SVGs only** (`width: 420px`, exported at `pixelRatio: 2` via `html-to-image`).

### Exact Structural Wireframe
```text
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃ ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄ ┃  <- 4px solid #F59E0B amber top stripe
┃ JADWAL TEDUH                SAB, 18 OKT 2025 ┃  <- Deep charcoal #111827 masthead
┃ Proyek Jalan Surabaya                        ┃  <- Clean 18px bold white title
┃ Puncak Estimasi ISBB: 30.8°C  •  NAB 5/2018  ┃  <- Crisp single-line metadata
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃ JADWAL TIM UTAMA                             ┃  <- 10px uppercase tracked section label (#64748B)
┃ ──────────────────────────────────────────── ┃
┃ 07:00–08:00  Pembesian (Berat)     45m / 15m ┃  <- Clean white surface, 1px #E5E7EB hairlines
┃ 08:00–09:00  Pembesian (Berat)     45m / 15m ┃     Monospace hours left, right-aligned work/rest
┃ 09:00–10:00  Angkut Material       30m / 30m ┃     Subtle 3px left accent bar per intensity
┃ 10:00–11:00  Bekisting (Sedang)    45m / 15m ┃
┃ 11:00–14:00  ISTIRAHAT / TEDUH     Puncak    ┃  <- Soft #F1F5F9 muted band (merges consecutive
┃ 14:00–15:00  Bekisting (Sedang)    45m / 15m ┃     rest hours cleanly so card stays compact!)
┃ 15:00–16:00  Rapih Alat (Ringan)   60m kerja ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃ TIM PEKERJA BARU (2 ORG · HARI 1 · BATAS 20%)┃  <- Only shown if acclimatization enabled
┃ • 07:00–09:00: Pembesian (tugas asli, bertahap)
┃ • 09:00–16:00: Teduh / Istirahat & Hidrasi   ┃  <- Soft #FFFBEB tint + 3px amber left border
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃ ! CATATAN PANAS EKSTREM                      ┃  <- Only shown if shortfall > 0
┃ Tunda 1.5 jam Angkut Material ke besok pagi  ┃  <- Soft #FEF2F2 tint + 3px red left border
┃ (Slot sejuk besok: 07:00–09:00, ISBB ~26.9°C)┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃ MINUM ±250ml / 15–20m  │  STOP jika pusing   ┃  <- Clean 2-col dark-ink safety bar
┃ ──────────────────────────────────────────── ┃
┃ Estimasi ISBB luar ruang dari Open-Meteo     ┃  <- 9.5px #64748B honest disclaimer
┃ (Liljegren 2008). Acuan harian Permenaker    ┃
┃ 5/2018 Pasal 9 — bukan uji KAN (Pasal 62).   ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
```

**Key Craft Details That Make It Look Studio-Designed:**
- **Merge consecutive identical Rest/Shade hours** on the WhatsApp card (e.g., `11:00–14:00  ISTIRAHAT / TEDUH`) so the PNG stays tight, scannable, and tall-phone-friendly without repeating 3 blank rows.
- **Strictly max 3 colors** (Charcoal `#111827`, Crisp White `#FFFFFF`, Warm Amber `#D97706`, plus `#DC2626` ONLY if an extreme shortfall exists). Zero rainbow badges, zero inner box borders, zero drop shadows inside the ticket.
- Present the ticket in Step 4 inside a clean centered preview stage with 3 crisp buttons below: **`Simpan Gambar (PNG)`**, **`Salin Teks WhatsApp`**, and conditional **`Bagikan`**.

---

## 6. VERIFICATION IN REAL CHROME (MANDATORY BEFORE FINISHING)

1. Run `cd web && npm run build` — must pass with **0 TypeScript / Vite errors**.
2. Open `http://localhost:5173` in **real Chrome** (with live backend on `http://localhost:8000`) and inspect both desktop (`1280×800`) and mobile (`390×844`):
   - **Step 0 (Radar ISBB):** Verify the interactive thermal contour/city radar renders smoothly at 60fps, time scrubbing updates Air Temp vs. WBGT live, and clicking `Mulai Susun Jadwal` transitions cleanly.
   - **Step 1 & 2:** Verify 1-tap Paket Proyek switching, minimal uncluttered task rows, GPS/map pin working, and zero awkward lat/lon fields.
   - **Step 2 → 3:** Verify the dedicated compiling interstitial plays smoothly (~1.5s) with the 3 engineering steps checking off.
   - **Step 3:** Verify the Synchronized Thermal-Diff Timeline aligns cleanly hour-by-hour with zero overlapping text, zero badge clutter, and clear Before/After contrast on both **Bandung (Sep 3, 2025)** and **Surabaya (Oct 18, 2025)**.
   - **Step 4:** Verify the Swiss-grid WhatsApp ticket renders razor-sharp, merges consecutive rest hours, and downloads a clean non-blank PNG.
   - Confirm `git status` shows ONLY files inside `/web` were modified.
