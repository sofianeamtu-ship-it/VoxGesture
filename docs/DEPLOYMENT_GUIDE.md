# VoxGesture: GitHub Publishing & Live Hosting Guide

> **Target**: **GitHub Pages** (Free HTTPS demo URL for Infomatrix & MoldSEF Jury)

---

## 1. Upload All Project Folders Completely

Because VoxGesture bundles local **MediaPipe Hands WASM** assets inside `vendor/mediapipe/` (`hand_landmarker.task` = 7.8 MB; `.wasm` files ~9.4 MB each — all safely below GitHub's 25 MB web upload limit), make sure **every folder** is uploaded cleanly:

- **Recommended (Zero Missed Subfolders)**: Use **[GitHub Desktop](https://desktop.github.com/)** to commit and push the entire `voxgesture/` directory in one click.
- **Browser Upload Method (`github.com/new` → `Add file → Upload files`)**: Upload each directory carefully:
  1. Root files: `index.html`, `README.md`, `run.bat`, `server.ps1`
  2. `css/` (`styles.css` — self-contained with zero external Google Fonts links)
  3. `js/` (`app.js`, `landmark-engine.js`, `gesture-classifier.js`, `audio-bridge.js`, `triage-manager.js`)
  4. `vendor/mediapipe/` (`vision_bundle.mjs`, `hand_landmarker.task`) and `vendor/mediapipe/wasm/` (`vision_wasm_internal.js`, `.wasm`, `nosimd`)
  5. `benchmarks/` (`run_benchmarks.ps1`, `mlp_weights.json`, `gesture_benchmark_results.csv`, `gesture_benchmark_summary.json`)
  6. `ai-transparency/` (`AI_MANIFESTO.md`, `GESTURE_DATASET_CARD.md`, `PROMPT_LOG.jsonl`)
  7. `docs/` (all MoldSEF Template A/B documents, Economic ROI study, A0 Poster HTML, MTS Protocol)

---

## 2. Enable GitHub Pages

1. Go to **Repository → Settings → Pages**.
2. Set **Branch** to `main` and **Folder** to `/(root)` → **Save**.
3. Wait 60–90 seconds for your live HTTPS URL:  
   `https://<your-username>.github.io/voxgesture/`

---

## 3. Post-Upload Verification Checklist (30 Seconds)

1. Open your GitHub Pages link and confirm the header says **Methodology & Benchmarks** (no self-grading `5/5 Rubric Audit` button).
2. Confirm the HUD badge updates cleanly to `🛡 MEDIAPIPE LOCAL WASM (0 BYTES VIDEO EGRESS)` and keys `1–8` switch symptoms cleanly without `Need Help` turning into `Bleeding` or `Yes` turning into `Chest Pain`.
3. Disconnect Wi-Fi and test keys `1–8`, the **Offline Visual Prompt Bar**, and **Export Handover JSON**.
