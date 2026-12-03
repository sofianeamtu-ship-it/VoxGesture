# GHID DE PREZENTARE STAND & APĂRARE BILINGVĂ (RO / EN)
## VoxGesture: Offline MediaPipe Sign Language & Emergency Triage Bridge

> **Competiții**: MoldSEF (Clasa a XII-a R&D) & Infomatrix Category 01  
> **Poster A0 Imprimabil**: [`docs/POSTER_A0_PRINT.html`](POSTER_A0_PRINT.html)

---

## 1. Pitch Oral în Limba Română (3 Minute — Juriul MoldSEF)

> *„Bună ziua, stimați membri ai juriului! Suntem `[Completați: Numele Dvs.]` și vă prezentăm **VoxGesture** — un sistem bidirecțional offline care conectează pacienții cu deficiențe de auz și personalul de urgență în primele secunde critice ale triajului medical.*
>
> *Peste 70 de milioane de persoane din lume folosesc limbajul semnelor. În secțiile UPU sau în ambulanțele aflate în deplasare, chemarea unui interpret durează ~45 de minute, iar aplicațiile video din cloud nu funcționează fără semnal și încalcă confidențialitatea GDPR a datelor medicale.*
>
> *Soluția noastră rulează integral în browser cu pachetul **MediaPipe HandLandmarker WASM integrat local (`vendor/mediapipe/`)** — fără niciun octet video trimis pe internet:*
> 1. *Extragem 21 articulații 3D ale mâinii și le transformăm într-un vector de **22 de trăsături invariante la distanță și scară**, incluzând viteza de mișcare a încheieturii.*
> 2. *Am demonstrat în benchmark-ul nostru pe **120 de secvențe de test** (`0.5m–2.0m`) că regulile fixe brute ating doar `35.8%` F1, clasificatorul Nearest-Centroid urcă la `80.7%`, iar **rețeaua noastră neuronală MLP cu 2 straturi (`22→16→8`)** atinge **`98.33%` Macro F1 (`+62.51 p.p.`)** într-o latență medie de doar **`1.23 ms`**!*
> 3. *Fiecare semn recunoscut declanșează automat protocolul clinic **Manchester Triage System (RED/YELLOW/INFO)**, alerte vocale pentru paramedici, export JSON și un interfon vizual bidirecțional cu mesagerie offline (0 bytes egress).*
>
> *Economic, fără a cumpăra mănuși cu senzori (€350–€1.000, greu de dezinfectat în prezența sângelui) sau abonamente VRI (€4.800/an), VoxGesture aduce o **economie netă de 118.200 MDL/an per secție de triaj** pe tabletele deja existente în spitalele din Moldova. Vă invităm să testați camera sau simularea live!”*

---

## 2. English 3-Minute Pitch Script (Infomatrix Jury)

> *"Good morning, distinguished jury members! We are `[Fill in Names]`, presenting **VoxGesture** — an offline emergency sign language and Manchester Triage communication bridge.*
>
> *Over 70 million deaf people face dangerous communication delays during medical emergencies. Waiting for an on-call interpreter takes ~45 minutes, commercial cloud Video Remote Interpreting costs ~€4,800/year per bay and fails without cellular signal, and sensor gloves create biohazard issues around bleeding trauma.*
>
> *VoxGesture runs locally by bundling **MediaPipe HandLandmarker WASM** inside the app:*
> - *We normalize 21 3D hand joints relative to wrist origin and palm Euclidean scale into a **22D spatial + velocity vector**, making classification skin-tone agnostic and distance-invariant from `0.5m` to `2.0m`.*
> - *Across **120 held-out test trials**, our **trained 2-Layer MLP (`22→16→8` Softmax)** achieved **`98.33%` Macro F1** at **`1.23 ms`** CPU latency — a **`+62.51 pp`** gain over unscaled baseline rules (`35.82%`) and outperforming Normalized Nearest-Centroid (`80.73%`).*
> - *Clinically, recognized signs trigger real-time Manchester Triage severity cards, synthesized voice dispatches, and a two-way offline text/preset caption bridge for paramedics.*
>
> *Deployed with **0 MDL extra hardware**, VoxGesture saves **118,200 MDL/year (~€5,991)** per triage station. We welcome you to test live webcam hand tracking or upload a gesture photo!"*

---

## 3. Apărare Q&A (Română & Engleză)

- **Q1: Cum garantați că sistemul chiar recunoaște mâini reale offline?**  
  *Răspuns*: „Am inclus local toate fișierele `@mediapipe/tasks-vision` (`.mjs`, `.wasm`, și modelul `hand_landmarker.task` în `vendor/mediapipe/`). Când porniți camera web sau încărcați o poză prin *Scan Hand Photo*, browserul rulează `HandLandmarker` 100% local, fără cereri externe — am eliminat chiar și importul Google Fonts din CSS.”
- **Q2: Dar microfonul `SpeechRecognition` nu folosește serverele Google în Chrome?**  
  *Răspuns*: „Da, și documentăm acest lucru onest în `AI_MANIFESTO.md` și în modalul de etică! De aceea, am adăugat un **Interfon Vizual Offline (caseta de text + chip-urile clinice rapide)** cu 0 bytes egress, astfel încât comunicarea paramedic → pacient funcționează fără internet în ambulanțe.”
- **Q3: De ce ați ales o rețea MLP mică în loc de un model video greu (CNN/Transformer)?**  
  *Răspuns*: „Pentru că MediaPipe extrage deja geometria scheletală. Pe vectori 22D normalizați, un MLP `22→16→8` are nevoie de doar ~500 de înmulțiri — rulând în `1.23 ms` pe orice tabletă de triaj veche, cu `98.33%` Macro F1 și invarianță totală la culoarea pielii.”
