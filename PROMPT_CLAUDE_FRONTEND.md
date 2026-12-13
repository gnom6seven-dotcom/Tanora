# Frontend Build Guide — JadwalTeduh (`/web`)

Read `CLAUDE.md` and `SPEC.md` first. Build a mobile-first PWA in `/web` (`http://localhost:5173`) connecting to `http://localhost:8000`.

## Visual Direction
- **Industrial Field Clarity (No generic SaaS purple):** Navy/Slate (`#0F172A`, `#1E293B`), Paper (`#F8FAFC`, `#FFFFFF`), Amber (`#D97706`), Breach Red (`#DC2626`), Safe Teal (`#0F766E`), Shade Sky (`#0284C7`). Use `tabular-nums` for all numbers.
- Include `/web/public/manifest.json` for PWA installability.

## Required Components (`/web/src/components/`)
1. **`HeaderBar.tsx`:** **JadwalTeduh** title, `Live Engine` / `Preview Mock` status pill, and **"What This Doesn't Do"** modal trigger button.
2. **`PresetBar.tsx`:** 1-click pills for **Normal Hot Day** (`demo_normal`) and **Extreme Heat Day — Oct 2025 Archive** (`demo_extreme_2025`), collapsible custom city/date inputs, and a permanent transparency strip showing `Site Name • Real Date • Coordinates • Data Source • WBGT Model`.
3. **`WbgtChart.tsx`:** Recharts `ComposedChart` (`height: 280px`) plotting **Air Temp (°C)** (dashed slate) vs. **Estimated Outdoor WBGT (°C)** (solid amber area), with Permenaker horizontal reference lines at `27.5°C`, `29.0°C`, and `30.5°C`.
4. **`ControlsPanel.tsx`:** Editable task list (identical 7h defaults from `SPEC.md`) + **Mixed-Crew Acclimatization Toggle** (`new_hire` Days 1–4 / `returning` Days 1–4, headcount, assigned real task, and OSHA real-task-then-shade note citing Tustin et al. 2018's 38-investigation / 66-illness series) + primary CTA **"Re-Sequence Shift (Susun Ulang Jadwal)"**.
5. **`MetricsSummary.tsx`:** Two separate KPI cards (**Permenaker Breaches Removed** vs. **Productive Hours Retained & Mandatory Rest Added**, noting hourly & *borongan* crews) + high-contrast **Extreme Heat Shortfall Banner** whenever `!feasible_all_tasks || unschedulable_hours.length > 0` showing unschedulable hours and `lookahead_tomorrow` slots.
6. **`ShiftCompare.tsx`:** Side-by-side (stacked on mobile) **Original Schedule (*Jadwal Awal*)** with red `PELANGGARAN NAB` highlights vs. **Re-Sequenced Schedule (*Jadwal Teduh*)** with `45m kerja · 15m istirahat` pills. Render **Track B — Pekerja Baru / Kembali Kerja** underneath when `acclimatization_track` is active.
7. **`WhatsappCard.tsx`:** Phone-width (`max-w-[400px]`) Bahasa Indonesia card (`JADWAL KERJA TEDUH`) using **system fonts and inline SVGs only** so `html-to-image` (`toPng`, `pixelRatio: 2`) exports cleanly. Include **"Download WhatsApp Card (PNG)"** and **"Copy WhatsApp Text"**.
8. **`LimitsBanner.tsx`:** Permanent compact footer + **"What This Doesn't Do"** modal covering: estimated-not-measured (Permenaker Pasal 62), outdoor-only scope, no guaranteed zero-loss on extreme days, and Permenaker Pasal 9 vs. CDC/NIOSH attribution.

## Verification Gate
Run `npm install` and `npm run build` inside `/web` with zero TypeScript/Vite errors. Print: `cd web && npm run dev`.