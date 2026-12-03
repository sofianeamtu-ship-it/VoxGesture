# VoxGesture — Emergency Sign Topology & Dataset Card (`MTES-120`)

> **Benchmark Dataset**: Medical Triage Emergency Signs (`N = 400` train / `N = 120` test generated reproducibly in `benchmarks/run_benchmarks.ps1`)  
> **Clinical Mapping**: Manchester Triage System (MTS) • **Skeleton**: 21 3D Landmarks (MediaPipe Hand Spec)

---

## 1. 22-Dimensional Scale- & Translation-Invariant Feature Vector ($\mathbf{x} \in \mathbb{R}^{22}$)

Given 21 raw 3D coordinates $L_i = (x_i, y_i, z_i)$ from MediaPipe `HandLandmarker`:

1. **Wrist-Origin Translation & Euclidean Palm Scaling**:
   $$S = \max\left(0.02,\ \|L_9 - L_0\|_2\right), \qquad \vec{P}'_i = \frac{L_i - L_0}{S}$$
2. **Extracted Feature Coordinates (`22D` identical in JS & PowerShell)**:
   - $x_{0..1}$: Body-zone wrist anchor $(x_0, y_0)$
   - $x_{2..11}$: Normalized $(x', y') / 2.5$ for the 5 fingertips (`4, 8, 12, 16, 20`)
   - $x_{12..16}$: Phalanx extension ratios $\|\vec{P}'_{\text{tip}}\|_2 / (2.0 \cdot \|\vec{P}'_{\text{pip}}\|_2)$
   - $x_{17..18}$: Thumb-to-Index pinch distance $\|\vec{P}'_4 - \vec{P}'_8\|_2 / 2.0$ and Thumb-to-Middle distance
   - $x_{19..20}$: Smoothed temporal wrist motion velocities $(v_x, v_y)$
   - $x_{21}$: Mean four-finger aperture score

---

## 2. Emergency Sign Classes (Disambiguated & Verified)

| Sign ID | Clinical Meaning | Anatomical & Kinematic Signature | MTS Priority |
| :--- | :--- | :--- | :--- |
| `GEST_CHEST_PAIN` | **Chest Pain / Cardiac** | Closed 5-finger fist (`thumb=0, index..pinky=0`) over sternum ($y_0 \approx 0.58$) | 🚨 **RED-01** |
| `GEST_CHOKING` | **Airway / Choking** | Grasping hand clutched at throat height ($y_0 \le 0.35$) | 🚨 **RED-02** |
| `GEST_ALLERGY` | **Anaphylaxis / EpiPen** | Tight thumb-index pinch ($\|\vec{P}'_4 - \vec{P}'_8\|_2 < 0.30$), arm/thigh anchor ($x_0 \approx 0.35$) | 🚨 **RED-03** |
| `GEST_BLEEDING` | **Severe Bleeding** | Steady flat open palm pressed on torso/forearm ($v_x \approx 0.03$, $y_0 \approx 0.54$) | ⚠️ **YEL-05** |
| `GEST_DIZZINESS` | **Dizziness / Head Trauma** | Index finger extended only, circling cranial region ($y_0 \le 0.30$) | ⚠️ **YEL-08** |
| `GEST_NEED_HELP` | **Urgent Distress Wave** | Elevated open palm ($y_0 \approx 0.37$) with high horizontal wave velocity ($v_x > 0.16$) | ⚠️ **YEL-12** |
| `GEST_YES` | **Affirmative (Yes)** | Distinct **Thumb-Up** (`thumb=1`, `index..pinky=0`) — zero overlap with Chest Pain | 🟢 **INFO-YES** |
| `GEST_NO` | **Negative (No)** | Index & Middle extended (`index=1, middle=1, ring=0, pinky=0`) | 🔵 **INFO-NO** |
