# VoxGesture: Stand Design & Jury Demonstration Guide
## Infomatrix Category 01 & MoldSEF Emergency Triage Bay Setup

> **Printable A0 Poster**: `docs/POSTER_A0_PRINT.html`

---

## 1. Booth Layout ("Emergency Triage Bay")

- **Primary Laptop (`http://localhost:8001/`)**: Runs live offline MediaPipe `HandLandmarker` + MLP classifier (`model selector` set to `2-Layer MLP 98.3% F1`).
- **Two-Way Demo Cards**: Show the 8 clear signs (`1. Chest Pain = closed fist`, `2. Choking = throat grab`, `3. Allergy = thumb-index pinch`, `4. Bleeding = flat steady palm`, `5. Dizziness = index at temple`, `6. Need Help = elevated wave`, `7. Yes = Thumb-Up`, `8. No = two fingers`) + sample hand photos for instant upload testing if a judge prefers photo testing.
- **Offline Proof**: Disconnect Wi-Fi during the stand demo — MediaPipe landmarks, MLP classification, Web Audio chimes, offline visual prompt bar, and JSON handover export all continue running with **0 network errors**!
- **Printed Documentation Binder**: Abstract (`MOLDSEF_ABSTRACT_RO_EN.md`), Visual Annex (`MOLDSEF_VISUAL_ANNEX.md`), Lab Logbook (`JURNAL_DE_EVIDENTA_LOGBOOK.md`), Hospital ROI (`MOLDSEF_ECONOMIC_BENEFIT.md`), and `AI_MANIFESTO.md`.

*(See [`docs/STAND_AND_PITCH_BILINGUAL.md`](STAND_AND_PITCH_BILINGUAL.md) for full RO and EN 3-minute pitch scripts and Q&A defense.)*
