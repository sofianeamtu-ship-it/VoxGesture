# VoxGesture — AI Transparency Manifesto & Privacy Ethics Audit

> **Competitions**: Infomatrix International Contest (Cat. 01) & MoldSEF (Grade 12 Advanced R&D)  
> **Ethics Standards**: UNESCO Recommendation on the Ethics of AI (2021), W3C WCAG 2.2 AAA, HIPAA / GDPR Privacy-by-Design

---

## 1. Architectural Restraint & Clinical Privacy

Emergency triage encounters require strict medical confidentiality and rapid execution inside cellular dead zones (ambulances, underground triage bays). VoxGesture enforces two architectural safeguards:

1. **Zero Video Egress (Locally Bundled MediaPipe WASM)**: Hand landmark detection (`@mediapipe/tasks-vision` `HandLandmarker` + `hand_landmarker.task` inside `vendor/mediapipe/`) runs strictly inside volatile browser WebAssembly/WebGL memory. **No camera video frame is transmitted to cloud servers or saved to disk.**
2. **Skin-Tone & Lighting Fairness via Skeletal Vectors**: Downstream sign classification never inspects raw RGB skin pixels; it evaluates **22 translation- and scale-invariant 3D skeletal & velocity features** derived from the 21 MediaPipe joints.

---

## 2. Offline Boundary Transparency (Full Honesty Audit)

| System Module | Runtime Implementation | Network Egress | Notes & Offline Fallback |
| :--- | :--- | :---: | :--- |
| **Hand Tracking** | Local `vendor/mediapipe/` WASM + `hand_landmarker.task` | **0 bytes** | Real `HandLandmarker` on webcam or uploaded image; explicit Keys 1–8 simulation toggle |
| **Sign Classification** | Pure JS ES6 (`mlp` `22→16→8`, `centroid`, `rule`) using `benchmarks/mlp_weights.json` | **0 bytes** | Trained offline; computes real Softmax probability (`0–99%`) |
| **Audio Dispatch** | Web Audio API Chime Synthesizer + `window.speechSynthesis` | **0 bytes** | Local OS TTS & synthesized emergency chimes |
| **Visual Intercom (Offline)** | Typed Text Prompt Bar & Quick Emergency Chips | **0 bytes** | Renders instant high-contrast patient visual captions |
| **Live Mic STT (Optional)** | Browser `SpeechRecognition` / `webkitSpeechRecognition` | *Browser-dependent* | In Chrome/Edge, live mic STT uses browser speech services; automatically yields to Offline Typed Prompt Bar without connectivity |

---

## 3. Empirical ML Evaluation (`N = 120` Held-Out Trials — `benchmarks/gesture_benchmark_summary.json`)

Reproducible locally via `powershell -ExecutionPolicy Bypass -File benchmarks/run_benchmarks.ps1` (`N = 400` training / `N = 120` held-out test trials across `0.5m–2.0m` camera distances, $\pm 18^\circ$ rotation, and biological jitter):

| Algorithm Evaluated | Accuracy | Macro F1-Score | Far-Distance (`1.5–2.0m`) Acc | Mean Inference Latency |
| :--- | :---: | :---: | :---: | :---: |
| **Baseline 1: Raw Unscaled Rule Heuristic** | $36.67\%$ | $35.82\%$ | $52.5\%$ | $0.607\text{ ms}$ |
| **Algorithm 2: Normalized Nearest-Centroid** | $80.00\%$ | $80.73\%$ | — | $2.846\text{ ms}$ |
| **Algorithm 3: Trained 2-Layer MLP (`22→16→8` Softmax)** | **$98.33\%$** | **$98.33\%$** | **$100.0\%$** | **$1.229\text{ ms}$** |

- **Gain over Unscaled Rule Baseline**: **`+62.51 percentage points`** Macro F1-score.
- **Misclassifications (`2 / 120`)**: One `GEST_CHEST_PAIN` sample confused with `GEST_BLEEDING`, and one `GEST_BLEEDING` sample confused with `GEST_CHEST_PAIN` at extreme tremor/tilt boundaries.

---

## 4. Originality Declaration

Student A and Student B engineered the 22D skeletal normalization pipeline, offline MediaPipe bundling, multi-algorithm ML benchmark suite, classifier bug fixes, and MoldSEF hospital ROI model. Coding assistant prompts used during refactoring are logged in `ai-transparency/PROMPT_LOG.jsonl`.
