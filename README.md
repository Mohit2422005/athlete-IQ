# ATHLETE IQ — Grassroots AI Sports Talent Identification & Development Platform

**Team:** Knit Wits (Solo Participant)  
**Author:** Mohit S S — *B.Tech Artificial Intelligence and Data Science, Misrimal Navajee Munoth Jain Engineering College*

ATHLETE IQ turns any laptop or mobile browser into an offline-first biomechanics screening tool, athlete scorecard, and beginner training companion for underserved and rural grassroots athletes — running **100% locally in the browser with zero paid AI APIs or backend costs**.

Full project documentation: [PROJECT_REPORT.md](./PROJECT_REPORT.md) | Print-ready A4 report: [ATHLETE_IQ_PROJECT_REPORT.html](./ATHLETE_IQ_PROJECT_REPORT.html)

---

## Key Capabilities

- **On-Device MediaPipe Pose AI (`@mediapipe/tasks-vision`):** Tracks 33 body landmarks using locally hosted WASM & model assets (`public/mediapipe/`), with GPU-to-CPU fallback.
- **4 Fitness Assessments:**
  - **Live Squat Assessment:** Standing calibration baseline, 3-frame median + EMA smoothing, calibrated state machine rejecting half squats and incomplete returns, plus live angle tuning (`Tune Angles`).
  - **Sit-up Assessment:** Side-view torso lift and return verification.
  - **Vertical Jump Assessment:** Flight-time height estimation (`h = gT²/8`) with uncertainty disclaimer.
  - **Short Sprint Assessment:** Measured distance + Start/Finish line hip-midpoint interpolation (Left→Right / Right→Left) with panning rejection.
- **Role-Based Access Control (Prototype RBAC):** Strict separation between `/athlete/*` and `/coach/*` routes, private-by-default athlete profiles, guardian consent tracking for under-18 athletes, and read-only coach trial invitations.
- **3D Experience & Visualizations:** Lazy-loaded Three.js athletics hero (automatically unmounted during live camera sessions), Motion animations, interactive SVG progress charts, and an interactive 3D Athlete Growth Passport with scannable QR sharing.
- **Regional Voice & Offline Support:** Coaching cues in **English**, **Tamil**, and **Hindi** via Web Speech API with text fallback, plus browser `localStorage`, JSON backup export/import, and PWA Service Worker (`public/sw.js`).

---

## Quick Start

```bash
npm install
npm run dev
```

Run automated tests (`12` test suites, `42` deterministic tests) and production build:

```bash
npx vitest run
npm run build
```

### Demo Accounts (Prototype)
- **Athlete View:** Click `Demo Login: Karthik M. (DEMO DATA)` on `/login`
- **Coach / Scout View:** Click `Demo Login: Coach Sundar V. (DEMO DATA)` on `/login`

*(Note: Role login uses client-side `localStorage` for prototype demonstration only and is not production-grade authentication. Provisional benchmarks and `DEMO DATA` profiles are explicitly labeled.)*
