# VoxGesture: Offline MediaPipe Sign Language & Emergency Triage Bridge

> **Competitions**: Infomatrix International Project Contest (Category 01) & MoldSEF (Grade 12 Advanced R&D)  
> **Primary UN SDGs**: **SDG 10** (Reduced Inequalities) & **SDG 16** (Peace, Justice & Strong Institutions)  
> **Team Roles**: `[Student A Full Name]` (Tech, Computer Vision & ML Lead) & `[Student B Full Name]` (Clinical Research, UI/UX & Economics Lead)

---

## 🌟 Executive Overview

**VoxGesture** is a locally executing, two-way assistive emergency communication bridge for deaf and hard-of-hearing patients in emergency rooms and ambulances. Unlike cloud VRI platforms (which fail in cellular dead zones) or wearable sensor gloves (which raise trauma biohazard issues), VoxGesture operates directly on existing triage computers/tablets:

1. **100% Offline MediaPipe 3D Hand Perception (`vendor/mediapipe/` + `js/landmark-engine.js`)**: Bundles `@mediapipe/tasks-vision` WASM and `hand_landmarker.task` locally — running real webcam and photo landmark extraction with **0 bytes of video egress**.
2. **22D Invariant Normalization + Trained 2-Layer MLP (`js/gesture-classifier.js`)**: Transforms 21 raw 3D joints into wrist-centered, palm-scale-invariant spatial + temporal velocity vectors (`22D`), feeding a **trained 2-Layer Neural Network (`22→16 ReLU→8 Softmax`)** from `benchmarks/mlp_weights.json`.
3. **Manchester Triage System (MTS) Mapping (`js/triage-manager.js`)**: Translates 8 disambiguated emergency signs (`Chest Pain`, `Choking`, `Allergy`, `Bleeding`, `Dizziness`, `Need Help`, `Yes [Thumb-Up]`, `No [2-Finger]`) into MTS severity cards, synthesized voice alerts, and downloadable JSON handover reports.
4. **Two-Way Offline Clinical Intercom (`js/audio-bridge.js`)**: Pairs zero-egress typed/quick-reply paramedic captions with optional browser microphone STT (honestly documented).

---

## 📊 Reproducible ML Benchmark (`N = 120` Held-Out Trials Across `0.5m–2.0m`, `±75°` Tilt)

Reproduce locally with `powershell -ExecutionPolicy Bypass -File benchmarks/run_benchmarks.ps1` ([`benchmarks/gesture_benchmark_summary.json`](benchmarks/gesture_benchmark_summary.json)), and capture/evaluate real webcam MediaPipe recordings via [`benchmarks/capture_and_eval_real.html`](benchmarks/capture_and_eval_real.html):

| Algorithm Evaluated | Overall Accuracy | Macro F1-Score | Far-Distance (`1.5–2.0m`) Acc | Mean CPU Latency |
| :--- | :---: | :---: | :---: | :---: |
| **Baseline 1: Raw Unscaled Rule Heuristic** | $31.67\%$ | $29.47\%$ | $40.0\%$ | — |
| **Algorithm 2: Rotation-Invariant Nearest-Centroid (`22D`)** | $81.67\%$ | $82.40\%$ | — | — |
| **Algorithm 3: Trained 2-Layer MLP (`22→16→8` Softmax)** | **$96.67\%$** | **$96.69\%$** | **$97.5\%$** | **$0.536\text{ ms}$** |

- **Macro F1 Gain over Raw Rules**: **`+67.22 percentage points`**, confirming Hypothesis $\mathcal{H}_1$ across both `0.5m–2.0m` scale and `±75°` planar hand rotation at `0.536 ms <= 5 ms` CPU inference latency (`116/120` held-out accuracy).
- **Real Webcam Validation Studio**: Use the in-app `Record Sample` / `Export Real JSON` buttons or `benchmarks/capture_and_eval_real.html` to record `N = 80–120` live MediaPipe frames from both teammates and export `real_benchmark_summary.json`.

---

## 💰 Hospital Economic ROI (`docs/MOLDSEF_ECONOMIC_BENEFIT.md`)

Evaluated for emergency triage units in Chișinău, Moldova (replaces €4,800/yr VRI SaaS & ~45-minute human interpreter wait at **0 MDL additional hardware**):
- **Annual Net Savings per Emergency Triage Bay**: **118.200 MDL / year (€5,991)** (Payback: **< 11 days** on 3,600 MDL/yr maintenance).
- **5-Year National Projection (15 Hospitals/Stations)**: **8.865.000 MDL (€449.300)** saved + triage intake delay cut from **~45 minutes to < 5 seconds**.

---

## 🚀 Quick Start (Zero External Dependencies)

- **Windows**: Double-click `run.bat` (or run `powershell -ExecutionPolicy Bypass -File .\server.ps1` to launch at `http://localhost:8001/`).
- **Live Controls**: Toggle `Start Live MediaPipe Cam`, upload any hand gesture photo (`Scan Hand Photo`), switch runtime classifiers (`MLP` / `Centroid` / `Rules`), or press Simulation Hotkeys `1–8`, `C` (Camera), `M` (Mic), `E` (Export JSON).

---

## 📂 Complete Project Structure

```
voxgesture/
├── index.html                               # Offline Triage Cockpit UI (no self-grading audit popups)
├── run.bat / server.ps1                     # Local PowerShell server with .wasm/.mjs/.task MIME types
├── css/styles.css                           # Offline-safe WCAG AAA system styles (no Google Fonts CDN)
├── vendor/mediapipe/                        # Local offline @mediapipe/tasks-vision WASM + hand_landmarker.task
├── js/
│   ├── app.js                               # App coordinator, model switcher, offline intercom & hotkeys
│   ├── landmark-engine.js                   # Offline MediaPipe Video/Image tracking + simulation fallback
│   ├── gesture-classifier.js                # 22D MLP + Nearest-Centroid + fixed deterministic rules
│   ├── audio-bridge.js                      # Offline Web Audio + SpeechSynthesis + transparent mic boundary
│   └── triage-manager.js                    # MTS cards, action checklists & JSON handover export
├── benchmarks/
│   ├── run_benchmarks.ps1                   # Reproducible N=400 train / N=120 test benchmark script
│   ├── mlp_weights.json                     # Exported neural weights & centroids loaded by browser JS
│   ├── gesture_benchmark_results.csv        # 120 raw trial records across 0.5m-2.0m
│   └── gesture_benchmark_summary.json       # Precision/Recall/F1, latency & 8x8 confusion matrix
├── ai-transparency/
│   ├── AI_MANIFESTO.md                      # Honest privacy & offline capability boundary documentation
│   ├── GESTURE_DATASET_CARD.md              # 22D feature vectors & MTES-120 class specs
│   └── PROMPT_LOG.jsonl                     # Audited engineering & prompt log
└── docs/
    ├── MOLDSEF_ABSTRACT_RO_EN.md            # Template A 2-Page RO/EN Abstract + 6 academic references
    ├── MOLDSEF_ECONOMIC_BENEFIT.md          # MoldSEF 30-pt ROI financial comparison & Moldova projection
    ├── MOLDSEF_VISUAL_ANNEX.md              # Architecture diagram, 8x8 confusion matrix & F1 charts
    ├── JURNAL_DE_EVIDENTA_LOGBOOK.md        # Template B 11-week laboratory logbook
    ├── STAND_AND_PITCH_BILINGUAL.md         # RO & EN 3-minute pitch scripts & Q&A defense
    ├── POSTER_A0_PRINT.html                 # Printable 3-column A0 competition poster
    ├── TRIAGE_PROTOCOL_MTS.md               # Manchester Triage System clinical workflow
    └── DEPLOYMENT_GUIDE.md                  # GitHub Pages publishing & verification guide
```
