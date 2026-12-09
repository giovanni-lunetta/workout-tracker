# RepForge — Strength & Split Tracker (PWA)

An offline-first, mobile-first strength & hypertrophy workout tracking PWA built to deliver every feature typically locked behind \$30–\$300/yr fitness subscriptions — for **\$0 forever**.

## Features
- **Unlimited Splits & Routines**: Pre-loaded with Push/Pull/Legs (6-day), Upper/Lower (4-day), and Full Body (3-day), plus an unlimited custom split & routine builder with rep ranges, RIR targets, rest intervals, and supersets.
- **Fast Gym-Floor Logging**: Previous-session ghost numbers, 1-tap set completion, Warm-up (`W`) / Drop (`D`) / Failure (`F`) / Myo-Rep (`M`) set tags, supersets, mid-workout exercise swap, pinned per-exercise notes, and sticky background session bar.
- **Smart Progressive Overload Engine**: Double progression + RIR-aware next-session weight/rep recommendations with 1-tap apply.
- **Built-In Gym Tools**: Timestamp-accurate auto rest timer with Web Audio chime & Screen Wake Lock, color-coded Barbell Plate Calculator (lbs & kg), and Warm-Up Ramp Generator.
- **All-Time Analytics**: Est. 1RM, Max Weight, and Volume charts (zero 3-month cap), PR Trophy Cabinet, interactive Front/Back SVG Muscle Volume & Recovery Heatmap, workout calendar, and Bodyweight/Measurements log.
- **100% Data Ownership**: Offline IndexedDB persistence, 1-tap JSON full backup/restore, CSV export, and Hevy / Strong CSV importer.

## Modular Architecture (React Native / Expo Ready)
Business logic is strictly decoupled from DOM/browser APIs:
- `src/core/` — Pure TypeScript domain models, 55+ exercise library, 1RM & plate calculators, progressive overload engine, muscle analytics, and CSV/JSON portability. Transfers 1:1 to React Native / Expo.
- `src/adapters/` — Swappable platform layer (`IndexedDbStorageAdapter`, Web Audio chimes, Wake Lock).
- `src/store/` — Zustand store (compatible with both React Web and React Native).
- `src/pages/` & `src/components/` — Mobile-first Dark Athletic UI.

## Local Development
```bash
npm install
npm run dev
```

## Deploy Free to Your iPhone (GitHub Pages)
1. Push `main` to GitHub.
2. In your GitHub repository go to **Settings → Pages → Source** and select **GitHub Actions**.
3. Open your live GitHub Pages URL in **Safari on iPhone**, tap **Share → Add to Home Screen**.
