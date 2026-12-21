# ATHLETE IQ — Project Submission Report
**AI-Powered Grassroots Sports Talent Identification & Athlete Development Platform**

| Field | Details |
| :--- | :--- |
| **Project Name** | ATHLETE IQ (`athlete-iq-preview`) |
| **Team Name** | Knit Wits (Solo Participant) |
| **Author** | Mohit S S |
| **Degree / Department** | B.Tech Artificial Intelligence and Data Science |
| **Institution** | Misrimal Navajee Munoth Jain Engineering College |
| **Submission Date** | December 21, 2026 |
| **Target Audience** | Rural & Underserved Athletes (Primary), Coaches & Scouts (Secondary), School PE Facilitators |
| **Deployment Model** | 100% Browser-Native, Offline-First PWA (Zero External Paid APIs) |
| **Latest Verified Build** | Git Commit `4d11968` · `12` Vitest Suites (`42` Tests Passed) · Production Vite Build Clean |

---

## 1. Executive Summary

Millions of talented young athletes across rural and semi-urban India lack access to qualified coaches, timing gates, force plates, or structured physical talent camps. **ATHLETE IQ** bridges this gap by turning any standard laptop or smartphone camera into a self-service biomechanics assessment, talent scorecard, and structured beginner training coach.

Using **local on-device Computer Vision (`@mediapipe/tasks-vision`)**, deterministic biomechanical state machines, and an offline-first Progressive Web App architecture, athletes independently record fitness tests, receive instant audio-visual coaching feedback in regional languages, track long-term progress, and voluntarily share a tamper-conscious QR Growth Passport with verified scouts—at **zero recurring cloud AI cost per athlete**.

---

## 2. Problem Statement & Solution Approach

### 2.1 The Grassroots Challenge
- **Inaccessible Testing Infrastructure:** Standard sports talent centers are concentrated in metro cities, leaving school and district-level athletes unseen.
- **Subjective Screening:** Manual rep counting suffers from inconsistent depth standards and fatigue bias.
- **Connectivity & Cost Barriers:** Cloud-based video AI APIs require high upload bandwidth, server GPUs, and recurring API fees unsuitable for rural schools.
- **Youth Data Privacy:** Young athletes' personal videos and identities must stay protected rather than exposed publicly by default.

### 2.2 The ATHLETE IQ Solution
1. **On-Device Pose AI:** Runs Google MediaPipe Pose Landmarker (`pose_landmarker_lite.task`) directly inside the browser via local WebAssembly (`public/mediapipe/wasm`), requiring no video uploads to external servers.
2. **Genuine Form Verification:** Rejects half squats, incomplete sit-ups, panning sprint clips, and low-visibility frames instead of inflating rep counts or fabricating scores.
3. **Consent-First Discovery:** Profiles are private by default (`isPublicPassport: false`, `sharedWithCoaches: false`), include guardian consent capture for under-18 athletes, and never expose raw assessment videos to coaches.

---

## 3. User Roles & End-to-End Workflow

ATHLETE IQ enforces strict prototype **Role-Based Access Control (RBAC)** separating **Athlete** (`/athlete/*`) and **Coach** (`/coach/*`) namespaces:

```mermaid
flowchart LR
    L["Role Selection & Demo Login (/login)"] -->|"Athlete Role"| AD["Athlete Dashboard (/athlete/dashboard)"]
    L -->|"Coach / Scout Role"| CD["Coach Dashboard (/coach/dashboard)"]
    L -->|"QR Scan (#passport?data=...)"| QR["Public Opt-In QR Passport View"]

    AD --> A1["Live AI Camera: Squat & Sit-up"]
    AD --> A2["Video Analysis: Vertical Jump & Sprint"]
    A1 --> R["Results Scorecard & Sport Fit"]
    A2 --> R
    R --> P["3D Growth Passport & QR Share"]
    R --> T["7-Day Personal Training Plan"]
    R --> PR["Progress Charts & Leaderboard"]

    CD --> C1["Discover Voluntarily Shared Athletes"]
    C1 --> C2["Side-by-Side Pillar Comparison"]
    C1 --> C3["Shortlist & Scouting Notes"]
    C1 --> C4["Send Physical Trial Invitation"]
    C4 -->|"Athlete Decides (Accept / Reject)"| AD
```

| Role | Primary Capabilities | Restricted / Protected Boundaries |
| :--- | :--- | :--- |
| **Athlete (Primary User)** | Self-registration, live/video AI assessments across all 4 tests, personal scorecard, sport recommendations, 7-day training plan, progress charts, leaderboard, opt-in QR & coach sharing, accept/reject trial invites. | Cannot open `/coach/*` routes or coach scouting tools. |
| **Coach / Scout (Secondary User)** | Search & filter voluntarily shared athletes by district, age group, and score; inspect authorized scorecards; compare two athletes side by side; shortlist & save notes; send read-only trial invitations. | Cannot open `/athlete/*` routes, access private (unshared) athletes, view raw videos, view personal contacts, or accept/reject invitations on an athlete's behalf. |
| **PE Teacher / Facilitator (Optional Mode)** | Optional toggle on shared school laptops allowing quick athlete switching on community devices while keeping each athlete as the owner of their assessment record. | Optional helper state only; athlete remains the primary assessed profile. |

---

## 4. Key Functional & Technical Modules

### 4.1 Four AI-Driven Physical Fitness Assessments
1. **Live Squat Assessment (Movement Control):**
   - Tracks hip, knee, and ankle landmarks on the stronger visible side (`selectVisibleSquatSide`, enforcing individual joint visibility rather than upper-body averages).
   - Applies a **3-frame sliding MedianFilter** (eliminates single-frame landmark glitches) + **Exponential Moving Average (`ExponentialSmoother`)**.
   - Executes a calibrated state machine: `WAITING_FOR_STANDING → READY → DESCENDING → BOTTOM_REACHED → ASCENDING → COMPLETED`.
   - Enforces standing baseline calibration, sustained descent checks, target depth (`<= 112°` in Balanced preset for laptop webcams, adjustable live via **Tune Angles**), cooldown hysteresis, and duplicate-count prevention. Incomplete half squats (`113°–132°`) and premature drops are flagged separately as invalid reps.
2. **Sit-up Assessment (Core Endurance):**
   - Evaluates shoulder–hip–knee angles in side view across `WAITING`, `LIFTING`, `COMPLETED_TOP`, `RETURNING`, and `COMPLETED` states, separating valid full-range sit-ups from partial torso curls.
3. **Vertical Jump Assessment (Lower-Body Power):**
   - Analyzes uploaded video timestamps to detect standing ankle floor baseline (or 80th-percentile floor reference in mid-motion clips), adaptive takeoff threshold relative to body height, flight arc (`140–950 ms`), and landing.
   - Computes jump height in centimetres using ballistic flight time **`h = gT² / 8`** alongside a clear non-laboratory uncertainty warning.
4. **Short Sprint Assessment (Speed):**
   - Tracks athlete hip midpoint across user-configured measured course distance (`5–100 m`), **Start Line**, and **Finish Line** references (with Left→Right / Right→Left swap support).
   - Computes crossing times via linear frame interpolation and verifies tracking continuity specifically inside the active course segment while rejecting panning-camera shots that lack true reference crossings.

### 4.2 Quality, Integrity & Reliability Separation
- **Smart Camera Quality Check:** Verifies single-person framing (`no_person`, `multiple_people`), full head-to-ankle bounds (`move_back`), and per-joint visibility (`low_visibility`) before accepting squat/sit-up repetitions.
- **Anti-Cheat Integrity Indicators:** Tracks multi-person frames, timestamp discontinuities (`> 600 ms`), and an optional pre-test random live movement challenge (e.g., raise both wrists / left hand / right hand above shoulders).
- **Assessment Reliability Index (`0–100`):** Computed independently from fitness performance using average visibility (`40%`), tracking continuity (`35%`), and framing pass rate (`25%`), penalized for multi-person frames or discontinuities, and explicitly labeled as a heuristic quality indicator.

### 4.3 Provisional Scoring, Sport Matching & Training Plan
- **Age-Category-Isolated Scoring:** Athletes are evaluated strictly within their own age category (`U14`, `U16`, `U19`, `OPEN`) using provisional targets and transparent weights: **Speed (`0.28`)**, **Lower-Body Power (`0.27`)**, **Movement Control (`0.23`)**, and **Core Endurance (`0.22`)**. Missing tests show `INSUFFICIENT DATA` rather than fabricated scores.
- **Explainable Rule-Based Sport Recommender:** Scores suitability across Athletics Sprints (`100m/200m`), Kabaddi / Kho-Kho, Volleyball / Long Jump, and Football / Field Hockey with explicit human-readable reasons and disclaimers.
- **Personal 7-Day Training Roadmap:** Automatically identifies the athlete's lowest-scoring fitness pillars (`scores` ranked ascending) and generates a beginner 7-day drill, set/rep, rest-interval, and active-recovery schedule with interactive completion syncing.

### 4.4 Engagement, Growth Passport & Accessibility
- **3D Interactive Hero & Growth Passport:** Uses lazy-loaded Three.js (`Hero3DStage`, automatically unmounted during live camera inference) and a perspective-tilting 3D Player Card (`QrPassportCard`) showing Fitness Index rings, Personal Bests, unlocked milestones, and a QR code encoding an opt-in snapshot (`#passport?data=...`) verifiable unauthenticated on mobile phones over LAN (`--host`) or deployed domains.
- **Multilingual Voice & Visual Coaching:** Reviewed coaching translations across **English (`en-IN`)**, **Tamil (`ta-IN`)**, and **Hindi (`hi-IN`)** via `window.speechSynthesis`, retaining full visual alerts as a fallback when native TTS voices are unavailable.
- **Offline-First PWA & Data Portability:** Persists structured JSON records (`AthleteIQStoreV1`) in browser `localStorage`, caches app shell and local MediaPipe WASM/model files via `public/sw.js` (`athlete-iq-offline-v2`), and supports full JSON export/import.

---

## 5. System Architecture & Technology Stack

### 5.1 Architecture Diagram

```mermaid
flowchart TB
    UI["React 18 + TypeScript + Motion UI Layer"]
    R3F["Lazy 3D Hero (Three.js + R3F v8)"]
    CANVAS["HTML5 2D Canvas Pose Overlay & Custom SVG Charts"]
    ENGINE["Pure TS Engines (Geometry, State Machines, Jump/Sprint, Scoring, Recommender, Planner)"]
    MP["Local MediaPipe Pose Landmarker (WASM + pose_landmarker_lite.task)"]
    STORE["Offline Persistence (LocalStorage + Service Worker + JSON Export/Import)"]

    UI --> R3F
    UI --> CANVAS
    UI --> ENGINE
    UI --> STORE
    MP -->|"33 Landmarks per frame"| ENGINE
    MP -->|"33 Landmarks"| CANVAS
    ENGINE -->|"Scores, Rep Counts & Reliability"| UI
```

### 5.2 Key Directory & File Map

| Layer | Purpose | Key Files |
| :--- | :--- | :--- |
| **Access Control** | Athlete/Coach route guards & consent filters | `src/auth/rbac.ts`, `src/App.tsx` |
| **Configuration** | Age benchmarks, angle calibration presets, EN/TA/HI strings | `src/config/calibration.ts`, `src/config/benchmarks.ts`, `src/config/i18n/index.ts` |
| **Biomechanics & Rules** | Angle math, filtering, rep detectors, physics, scoring, plans | `src/engine/geometry.ts`, `src/engine/squatDetector.ts`, `src/engine/situpDetector.ts`, `src/engine/jumpAnalyzer.ts`, `src/engine/sprintAnalyzer.ts`, `src/engine/scoring.ts`, `src/engine/reliability.ts`, `src/engine/sportRecommender.ts`, `src/engine/trainingPlanner.ts` |
| **Browser Services** | Local MediaPipe loader, webcam fallback, QR, voice, LocalStorage | `src/services/mediaPipeService.ts`, `src/services/cameraService.ts`, `src/services/qrService.ts`, `src/services/voiceCoach.ts`, `src/services/storageService.ts` |
| **3D, Charts & Camera UI** | Lazy 3D hero, animated SVG/Motion charts, skeleton canvas | `src/components/hero/Hero3DStage.tsx`, `src/components/charts/AnimatedMetrics.tsx`, `src/components/charts/ProgressChart.tsx`, `src/components/camera/poseRenderer.ts`, `src/components/cards/QrPassportCard.tsx`, `src/components/cards/PublicQrPassportView.tsx` |
| **Offline PWA** | Asset & MediaPipe offline cache worker & web manifest | `public/sw.js`, `public/manifest.webmanifest` |

### 5.3 Technology Stack Summary

| Category | Technology & Version | Role in ATHLETE IQ |
| :--- | :--- | :--- |
| **UI & Language** | React `^18.3.1`, TypeScript `^5.7.2`, Custom CSS | Typed modular UI, light editorial sports theme (`#F7F7F4`), responsive views |
| **Build & Testing** | Vite `^6.0.7`, Vitest `^2.1.8` | Fast bundling, lazy chunking, automated unit & logic verification |
| **On-Device Vision AI** | `@mediapipe/tasks-vision` `^0.10.18` (local WASM) | Real-time 33-landmark pose estimation with GPU→CPU fallback |
| **3D & Animations** | `three` `^0.170.0`, `@react-three/fiber` `^8.18.0`, `@react-three/drei` `^9.122.0`, `motion` `^15.0.3` | Procedural 3D hero scene, interactive 3D passport tilt, reduced-motion aware transitions |
| **Icons & QR** | `lucide-react` `^0.468.0`, `qrcode` `^1.5.4` | Accessible UI iconography and client-side QR passport generation |
| **Browser Platform APIs** | WebRTC (`getUserMedia`), HTML5 Canvas & Video, `localStorage`, `speechSynthesis`, Service Worker | Live/video capture, skeleton overlay, offline persistence, regional voice feedback |

---

## 6. Privacy, Ethics & Scientific Honesty Safeguards

- **Private by Default:** Registered athlete records keep `isPublicPassport = false` and `sharedWithCoaches = false` until explicitly enabled by the athlete. Raw camera video is processed in memory and **never** saved to storage or shared with coaches.
- **Minor Protection:** Under-18 age categories (`U14`, `U16`, `U19`) require guardian consent status tracking, displayed to authorized coaches during discovery.
- **Clear Demo Labeling:** Sample profiles, leaderboards, and scores carry explicit **`DEMO DATA`** tags; private athletes without public sharing appear masked (`Private Athlete (ID)`).
- **Non-Clinical Disclaimers:** Benchmark weights are explicitly marked as provisional prototype values; the platform makes no medical diagnoses, injury guarantees, or definitive champion predictions.
- **Prototype Auth Transparency:** Current login and RBAC use client-side `localStorage` sessions for hackathon demonstration and must be paired with server-side authentication before public deployment.

---

## 7. Verification & Quality Assurance Results

| Verification Check | Scope & Method | Observed Result |
| :--- | :--- | :--- |
| **Automated Test Suite (`npx.cmd vitest run`)** | `12` test files (`geometry`, `squatDetector` 8+ scenarios including 30s standing still & partial-squat hold, `situpDetector`, `jumpAnalyzer`, `sprintAnalyzer`, `cameraQuality`, `reliability`, `scoring`, `sportRecommender`, `trainingPlanner`, `rbac`, `trialInvitation`, `qrService`) | **42 / 42 tests passed (`0` failures)** |
| **Type Check & Production Build (`tsc -b && vite build`)** | Full TypeScript strict compilation and production bundle with lazy-loaded `Hero3DCanvas` chunk | **Exited `0` (`0` errors)** |
| **Responsive Browser QA** | Verified rendered app across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`375×812`) covering login, dashboard, live camera UI, video controls, 3D passport, mobile QR view, training roadmap, leaderboard, and coach views | **0 JS console errors; 0 horizontal page overflow** |
| **Live MediaPipe & Webcam** | Verified local `/mediapipe/wasm/*` and `/mediapipe/pose_landmarker_lite.task` HTTP `200`, `FRAMING OK` tracking (`78%–83%` visibility), `0` false reps while stationary, and unmounted 3D scene during live inference | **Passed cleanly** |
| **Mobile QR Scan Verification** | Verified unauthenticated load of encoded `#passport?data=...` over both `localhost:4180` and LAN `10.133.142.172:4180` at `375×812` | **Rendered Public QR Passport cleanly (`0` console errors)** |

---

## 8. Limitations & Production Roadmap

1. **Server-Side Authentication & Cloud Database (Phase 2 Production):** Replace client-side `localStorage` demo login with encrypted backend authentication (e.g., JWT/OAuth with signed coach verification) and selective background sync when rural connectivity returns.
2. **Expanded Exercise Benchmarks & Longitudinal Validation:** Calibrate age-category targets (`U14`, `U16`, `U19`, `OPEN`) against certified regional SAI / Khelo India physical datasets.
3. **Physical Trial Verification & Native Packaging:** Package as a signed mobile/desktop PWA over HTTPS so mobile webcams can also run live `getUserMedia` inference cleanly in field camps without requiring a laptop.
