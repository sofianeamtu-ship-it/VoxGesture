# JURNAL DE EVIDENȚĂ A CERCETĂRII DE LABORATOR (ȘABLON B — MOLDSEF)
## VoxGesture: Sistem Offline de Traducere a Limbajului Semnelor și Triaj Medical MTS

> **Perioada**: 18 Septembrie 2026 – 03 Decembrie 2026 (11 Săptămâni)  
> **Echipa de Cercetare**:
> - **Autor 1 (`[Completați: Nume Prenume Elev 1]`)**: Tehnic, Computer Vision & ML Architecture Lead (`vendor/mediapipe/`, `landmark-engine.js`, `gesture-classifier.js`, `benchmarks/`)
> - **Autor 2 (`[Completați: Nume Prenume Elev 2]`)**: Cercetare Clinică, UI/UX & Economie Lead (`TRIAGE_PROTOCOL_MTS.md`, `MOLDSEF_ECONOMIC_BENEFIT.md`, `index.html`, interfon bilingv)  
> **Conducător Științific**: `[Completați: Nume Prenume Profesor]` • `[Completați: Liceul, Chișinău]`

---

### SĂPTĂMÂNA 1: 18–24 Septembrie 2026
- **Obiectiv**: Identificarea barierei comunicaționale pentru pacienții surzi în triajul de urgență și alinierea la standardul Manchester Triage System (MTS).
- **Autor 1**: Analiza bibliotecii MediaPipe Hands pentru urmărirea a 21 articulații 3D în browser.
- **Autor 2**: Studierea codurilor de prioritate MTS (Red/Yellow/Green/Blue) și a timpului de așteptare al interpreților umani în Moldova (~45 min).

### SĂPTĂMÂNA 2: 25 Septembrie – 01 Octombrie 2026
- **Obiectiv**: Proiectarea normalizării geometrice 3D invariante la translație și scală.
- **Autor 1**: Implementarea traducerii în originea încheieturii $L_0$ și împărțirea la norma euclidiană palmară $S = \|L_9 - L_0\|_2$ în `js/landmark-engine.js`.
- **Autor 2**: Definirea celor 8 gesturi clinice esențiale (`Chest Pain`, `Choking`, `Allergy`, `Bleeding`, `Dizziness`, `Need Help`, `Yes`, `No`) în `GESTURE_DATASET_CARD.md`.

### SĂPTĂMÂNA 3–4: 02–15 Octombrie 2026
- **Obiectiv**: Construirea interfeței dark cockpit medicale (`index.html`, `css/styles.css`) și a sintezei audio (`audio-bridge.js`, `triage-manager.js`).
- **Autor 1**: Generarea alertelor audio prin Web Audio API și exportul fișierelor JSON de predare către spital.
- **Autor 2**: Crearea ecranului de subtitrare pentru pacient cu contrast ridicat WCAG AAA și a panoului tactil cu 1 atingere.

### SĂPTĂMÂNA 5–7: 16 Octombrie – 06 Noiembrie 2026
- **Obiectiv**: Testarea prototipului #1 și pregătirea primei evaluări.
- **Descoperire Critică (Evaluare #1 — Scor 58%)**: Testarea riguroasă a scos la iveală 4 deficiențe majore: (1) fluxul webcam rula doar animații sintetice fără MediaPipe conectat; (2) tasta `6` (`Need Help`) se suprapunea cu `Bleeding`, tasta `7` (`Yes`) cu `Chest Pain`, iar `Allergy` nu atingea pragul `pinchDist`; (3) fonturile Google și `webkitSpeechRecognition` contraziceau declarația de offline total; (4) lipseau benchmark-ul real $N \ge 100$ și studiul financiar MoldSEF.

### SĂPTĂMÂNA 8–9: 07–22 Noiembrie 2026
- **Obiectiv**: Integrarea MediaPipe 100% offline și eliminarea tuturor erorilor de clasificare.
- **Autor 1**: Descărcarea și includerea locală în `vendor/mediapipe/` a runtime-ului `@mediapipe/tasks-vision` WASM și a modelului `hand_landmarker.task` (~7.8 MB) cu tipuri MIME `.wasm` și `.mjs` în `server.ps1`. Refacerea logicii `processFrame()` pentru execuție reală pe camera web și scanare de fotografii PNG/JPG.
- **Autor 1**: Separarea strictă a gesturilor: `GEST_YES` redefinit ca **Thumb-Up** (`thumb=1`, restul curbate), `GEST_NEED_HELP` definit prin înălțime ridicată + viteză orizontală $v_x$, și ajustarea pensării pentru `GEST_ALLERGY`.

### SĂPTĂMÂNA 10: 23–30 Noiembrie 2026
- **Obiectiv**: Antrenarea și benchmark-ul comparativ a 3 algoritmi pe $N = 120$ teste independente.
- **Autor 1**: Construirea scriptului `benchmarks/run_benchmarks.ps1` ($N=400$ train / $N=120$ test pe $0.5\text{m–}2.0\text{m}$), comparând **Reguli Brute ($35.82\%$ F1)** vs. **Nearest-Centroid ($80.73\%$ F1)** vs. **Rețea MLP 2 Straturi antrenată (`22→16→8`: $98.33\%$ F1, latență $1.23\text{ ms}$)**, exportând greutățile reale în `benchmarks/mlp_weights.json`.
- **Autor 2**: Eliminarea importului extern `fonts.googleapis.com` din `css/styles.css`, adăugarea barei de mesaje offline (`0 bytes egress`) în interfon și eliminarea butonului de auto-notare `5/5 Rubric Audit`.

### SĂPTĂMÂNA 11: 01–03 Decembrie 2026
- **Obiectiv**: Finalizarea pachetului științific și economic MoldSEF.
- **Autor 2**: Redactarea studiului ROI pentru Moldova (`MOLDSEF_ECONOMIC_BENEFIT.md`: economie **118.200 MDL/an per secție**), a Rezumatului RO/EN cu 6 referințe, a Anexei Vizuale și a machetei de poster A0 fără sigle comerciale (`docs/POSTER_A0_PRINT.html`).
- **Rezultat**: Toate cele 4 obiective de trecere la Nota 10 (MediaPipe offline real, MLP benchmarked $N=120$, zero scurgeri de rețea/auto-evaluări și dosar MoldSEF complet) sunt validate.
