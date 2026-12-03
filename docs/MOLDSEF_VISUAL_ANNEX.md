# ANEXĂ VIZUALĂ A PROIECTULUI DE CERCETARE (MOLDSEF — 1 PAGINĂ)
## VoxGesture: Arhitectură Offline MediaPipe, Matrice de Confuzie MLP (N=120) & ROI Spitalicesc

> **Competiție**: MoldSEF (Moldova Science and Engineering Fair)  
> **Secțiune**: Clasa a XII-a R&D • Tehnologia Informației & Științe Aplicate  
> **Autori**: `[Completați: Nume Prenume Elev 1]` & `[Completați: Nume Prenume Elev 2]`

---

## 1. Schema Arhitecturii Tehnice (0 Octeți Video Externați)

```mermaid
flowchart TD
    Cam[Cameră Web / Foto Mână] --> MP[MediaPipe HandLandmarker Offline WASM]
    MP --> Raw[21 Articulații 3D Brute x,y,z]
    Raw --> Norm[Normalizare Invariantă la Scară S + Viteză Temporală 22D]
    Norm --> Algo{Selector Clasificator}
    Algo -->|Default| MLP[Rețea MLP Antrenată 22-16-8 Softmax]
    Algo -->|Alternativă| Cent[Nearest-Centroid 22D]
    MLP --> Hyst[Filtru Histerezis Temporal 10 Cadre]
    Hyst --> MTS[Mapare Cod Prioritate MTS]
    MTS -->|RED/YEL/INFO| Speech[Alertă Audio Web Audio + SpeechSynthesis]
    MTS --> JSON[Export Borderou Predare Spital JSON]
    Paramedic[Paramedic: Buton / Text Offline / Mic] --> Caption[Ecran Contrast Ridicat Pacient]

    style MP fill:#e0f2fe,stroke:#0284c7
    style MLP fill:#dcfce7,stroke:#16a34a
    style MTS fill:#fee2e2,stroke:#dc2626
```

---

## 2. Comparație Multi-Algoritm ($N = 120$ Teste pe $0.5\text{m–}2.0\text{m}$ — `benchmarks/gesture_benchmark_summary.json`)

```
Acuratețe & Macro F1-Score:
  Baseline 1 (Reguli Brute Ne-scalate):   [================] 36.67% Acc | 35.82% F1  (52.5% la 1.5-2.0m)
  Algoritm 2 (Nearest-Centroid 22D):      [===================================] 80.00% Acc | 80.73% F1
  Algoritm 3 (MLP 22->16->8 Softmax):     [=============================================] 98.33% Acc | 98.33% F1 (+62.51 pp)

Latență Medie de Clasificare pe CPU:
  Baseline 1 (Reguli Brute):    0.607 ms
  Algoritm 2 (Centroid 22D):    2.846 ms
  Algoritm 3 (MLP 2 Straturi):  1.229 ms  (sub pragul țintă de <= 5 ms)
```

---

## 3. Matricea de Confuzie a Modelului MLP (`118 / 120` Corecte = $98.33\%$)

| Real \ Prezis | Chest Pain | Choking | Allergy | Bleeding | Dizziness | Need Help | Yes | No |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Chest Pain** | **14** | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| **Choking** | 0 | **15** | 0 | 0 | 0 | 0 | 0 | 0 |
| **Allergy** | 0 | 0 | **15** | 0 | 0 | 0 | 0 | 0 |
| **Bleeding** | 1 | 0 | 0 | **14** | 0 | 0 | 0 | 0 |
| **Dizziness** | 0 | 0 | 0 | 0 | **15** | 0 | 0 | 0 |
| **Need Help** | 0 | 0 | 0 | 0 | 0 | **15** | 0 | 0 |
| **Yes (Thumb)**| 0 | 0 | 0 | 0 | 0 | 0 | **15** | 0 |
| **No (2-Finger)**| 0 | 0 | 0 | 0 | 0 | 0 | 0 | **15** |

---

## 4. Impact Financiar Anual per Post de Triaj (Chișinău, Moldova)

```
Economie Licență Comercială VRI Evitată:   [======================================] +94,800 MDL
Economie Interpretare Urgență (~60 cazuri):[===========]                            +27,000 MDL
Cost Operare / Mentenanță Locală Anuală:   [-]                                      - 3,600 MDL
------------------------------------------------------------------------------------------------
BENEFICIU NET ANUAL PER SECȚIE UPU:        118,200 MDL (€5,991) • Amortizare < 11 zile
PROIECȚIE 5 ANI (15 UNITĂȚI NAȚIONALE):     8,865,000 MDL (€449,300) • Timp triaj: 45 min -> <5 sec
```
