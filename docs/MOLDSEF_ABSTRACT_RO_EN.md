# REZUMATUL PROIECTULUI DE CERCETARE (ȘABLON A — MOLDSEF)
## VoxGesture: Sistem Offline de Traducere a Limbajului Semnelor și Triaj Medical de Urgență bazat pe MediaPipe 3D și Rețea Neuronală MLP

**Categoria**: Științe Aplicate & Tehnologia Informației (Clasa a XII-a R&D)  
**Autor 1 (Tehnic, CV & ML Architecture Lead)**: `[Completați: Nume Prenume Elev 1]`  
**Autor 2 (Cercetare Clinică, UI/UX & Economie)**: `[Completați: Nume Prenume Elev 2]`  
**Conducător Științific**: `[Completați: Nume Prenume Profesor]`  
**Instituția**: `[Completați: Numele Liceului, Chișinău, Republica Moldova]`

---

### 1. SCOPUL LUCRĂRII
Lucrarea proiectează, dezvoltă și evaluează experimental **VoxGesture**, un sistem bidirecțional offline de asistență în triajul medical de urgență pentru pacienții cu deficiențe de auz. Sistemul traduce în timp real 8 semne medicale critice în coduri de prioritate **Manchester Triage System (MTS)**, generează alerte vocale pentru paramedici și oferă un interfon vizual cu contrast ridicat, procesând fluxul video exclusiv în memoria locală (0 octeți transmiși către cloud).

### 2. IPOTEZA ȘTIINȚIFICĂ
$$\mathcal{H}_1: \text{Transformarea coordonatelor scheletale 3D în vectori 22D invarianți la translație, scală și rotație planară (prin alinierea } L_0\rightarrow L_9\text{)}$$
$$\text{cu viteză temporală și clasificarea printr-un MLP antrenat (}22\rightarrow 16\rightarrow 8\text{) crește scorul Macro F1 cu } \ge 20\text{ p.p.}$$
$$\text{la distanțe variabile } (0.5\text{m–}2.0\text{m}) \text{ și înclinări } \pm 75^\circ \text{ față de regulile brute, la latență CPU } \le 5\text{ ms.}$$

### 3. METODOLOGIE & ARHITECTURĂ TEHNICĂ
1. **Extracție Scheletală Offline (`js/landmark-engine.js`)**: Integrează local `@mediapipe/tasks-vision` (`HandLandmarker` WASM + `hand_landmarker.task` în `vendor/mediapipe/`) pentru urmărirea a 21 de articulații 3D ($x, y, z$) fără acces la internet.
2. **Normalizare Invariantă la Rotație & Vector 22D (`js/gesture-classifier.js`)**: Centrează articulațiile în originea încheieturii $L_0$, divide la scara palmară $S = \|L_9 - L_0\|_2$, rotește planul $(x', y')$ astfel încât axa $L_0 \rightarrow L_9$ să fie aliniată vertical la $(0, -1)$ și calculează rapoartele de flexie falangiană, pensare policar-index și viteza $(v_x, v_y)$.
3. **Clasificare Multi-Algoritm & Triaj MTS (`benchmarks/run_benchmarks.ps1`, `capture_and_eval_real.html`)**: Compară empiric trei metode — **Baseline 1 (Reguli Brute)**, **Algoritm 2 (Nearest-Centroid)** și **Algoritm 3 (MLP 2 Straturi antrenat pe 400 secvențe)** — și oferă studio offline de captură/evaluare pe cadre webcam reale MediaPipe.

### 4. REZULTATE EXPERIMENTALE ($N = 120$ TESTE DE STRES + STUDIO WEBCAM REAL)
Evaluarea pe setul sintetic controlat `MTES-120` ($0.5\text{m–}2.0\text{m}$ și rotație planară extremă $\pm 75^\circ$) a confirmat ipoteza $\mathcal{H}_1$:
- **Baseline 1 (Reguli Brute Ne-scalate)**: **$31.67\%$ acuratețe / $29.47\%$ Macro F1** ($40.0\%$ la $1.5\text{–}2.0\text{m}$).
- **Algoritm 2 (Nearest-Centroid Invariant la Rotație 22D)**: **$81.67\%$ acuratețe / $82.40\%$ Macro F1**.
- **Algoritm 3 (MLP Antrenat `22→16→8` Softmax)**: **$96.67\%$ acuratețe / $96.69\%$ Macro F1 ($+67.22\text{ p.p.}$ față de regulile brute; $97.5\%$ la $1.5\text{–}2.0\text{m}$)**, cu o latență medie pe CPU de **$0.536\text{ ms} \le 5\text{ ms}$** ($116/120$). Validarea suplimentară pe cadre umane reale se execută local prin `benchmarks/capture_and_eval_real.html`.

### 5. IMPACT ECONOMIC & CONCLUZII
Prin utilizarea camerelor și tabletelor deja existente în unitățile UPU și ambulanțele CNAMUP (cost hardware suplimentar **0 MDL**), VoxGesture înlocuiește abonamentele costisitoare VRI (€4.800/an) și elimină mănușile cu senzori incompatibile cu mediile cu sânge/traumă, aducând o **economie netă de 118.200 MDL/an (€5.991) per post de triaj** și reducând întârzierea comunicării critice de la ~45 minute la $< 5$ secunde.

### 6. BIBLIOGRAFIE ȘI REFERINȚE
1. Zhang, F., et al. (2020). *MediaPipe Hands: On-device Real-time Hand Tracking*. CVPR Workshop on Computer Vision for AR/VR.
2. Mackway-Jones, K., Marsden, J., & Windle, J. (2014). *Emergency Triage: Manchester Triage Group* (3rd Ed.). Wiley-Blackwell.
3. Rumelhart, D. E., Hinton, G. E., & Williams, R. J. (1986). *Learning representations by back-propagating errors*. Nature, 323, 533–536.
4. World Health Organization (2024). *Deafness and Hearing Loss — Key Facts & Healthcare Accessibility*. WHO Report.
5. UNESCO (2021). *Recommendation on the Ethics of Artificial Intelligence* (Privacy-by-Design & Bias Mitigation).
6. European Parliament (2016). *GDPR Regulation (EU) 2016/679, Article 9 (Special Categories of Health Data)*.

---
---

# RESEARCH PROJECT ABSTRACT (TEMPLATE A — MOLDSEF ENGLISH VERSION)
## VoxGesture: Offline Emergency Sign Language Translation & Triage Bridge Using 3D MediaPipe Landmarks and a Trained MLP Classifier

**Category**: Applied Computer Science & Software Engineering (Grade 12 R&D)  
**Author 1 (Tech, Vision & ML Lead)**: `[Fill in: Student A Full Name]`  
**Author 2 (Clinical Research, UI/UX & Economics)**: `[Fill in: Student B Full Name]`  
**Scientific Advisor**: `[Fill in: Advisor Full Name]`  
**Institution**: `[Fill in: High School Name, Chișinău, Republic of Moldova]`

---

### 1. RESEARCH OBJECTIVE
VoxGesture is an offline, zero-egress assistive emergency communication bridge connecting deaf/hard-of-hearing patients and paramedics. It translates 8 critical emergency signs directly into **Manchester Triage System (MTS)** urgency codes, dispatches vocalized speech alerts, and provides a high-contrast two-way caption display inside standard browsers without cloud streaming.

### 2. FORMAL TESTABLE HYPOTHESIS
$$\mathcal{H}_1: \text{Mapping 3D hand skeletons into translation-, scale-, and planar rotation-invariant 22D geometric + velocity features}$$
$$\text{classified via a trained 2-Layer MLP (}22\rightarrow 16\rightarrow 8\text{) increases Macro F1-score by } \ge 20\text{ percentage points}$$
$$\text{across varying camera distances (0.5m–2.0m) and } \pm 75^\circ \text{ tilt compared to raw rules within } \le 5\text{ ms CPU latency.}$$

### 3. METHODOLOGY & ARCHITECTURE
1. **100% Offline Hand Perception (`js/landmark-engine.js`)**: Bundles `@mediapipe/tasks-vision` WASM and `hand_landmarker.task` locally (`vendor/mediapipe/`) for zero-network 21-joint 3D tracking.
2. **Rotation-Invariant 22D Normalization (`js/gesture-classifier.js`)**: Translates joints to wrist origin $L_0$, scales by palm Euclidean length $S = \|L_9 - L_0\|_2$, aligns the $L_0 \rightarrow L_9$ palm axis vertically onto $(0, -1)$, and extracts phalanx ratios, pinch distances, and wrist velocities $(v_x, v_y)$.
3. **3-Algorithm Benchmark & Real Webcam Studio (`benchmarks/run_benchmarks.ps1`, `capture_and_eval_real.html`)**: Compares Raw Unscaled Rules vs. Rotation-Invariant Nearest-Centroid vs. a trained 2-Layer MLP (`22→16 ReLU→8 Softmax`) on 120 stress trials, paired with an offline webcam capture/evaluation studio for real human trials.

### 4. EXPERIMENTAL RESULTS (`N = 120` STRESS TRIALS, `0.5m–2.0m`, `±75°` TILT)
- **Baseline 1 (Raw Unscaled Rules)**: `31.67%` accuracy / `29.47%` Macro F1 (`40.0%` at `1.5–2.0m`).
- **Algorithm 2 (Rotation-Invariant Nearest-Centroid)**: `81.67%` accuracy / `82.40%` Macro F1.
- **Algorithm 3 (Trained 2-Layer MLP)**: **`96.67%` accuracy / `96.69%` Macro F1 (`+67.22 pp` gain; `97.5%` at `1.5–2.0m`)** at **`0.536 ms`** CPU latency (`116/120`). Real-hand webcam recordings are collected and evaluated locally in `benchmarks/capture_and_eval_real.html`.

### 5. ECONOMIC & SOCIAL IMPACT
Deployed with **0 MDL additional hardware** on existing Chișinău emergency tablets, VoxGesture replaces €4,800/yr commercial VRI cloud subscriptions and trauma-incompatible sensor gloves — delivering **118,200 MDL/year (€5,991) net savings per triage bay** (<11-day payback) while reducing intake delay from ~45 minutes to <5 seconds.

### 6. REFERENCES
1. Zhang, F., et al. (2020). *MediaPipe Hands: On-device Real-time Hand Tracking*. CVPR Workshop.
2. Mackway-Jones, K., et al. (2014). *Emergency Triage: Manchester Triage Group* (3rd Ed.). Wiley-Blackwell.
3. Rumelhart, D. E., Hinton, G. E., & Williams, R. J. (1986). *Learning representations by back-propagating errors*. Nature, 323.
4. World Health Organization (2024). *Deafness and Hearing Loss: Global Accessibility Report*.
5. UNESCO (2021). *Recommendation on the Ethics of Artificial Intelligence*.
6. EU GDPR (2016/679) Article 9 — Processing of Special Categories of Health Data.
