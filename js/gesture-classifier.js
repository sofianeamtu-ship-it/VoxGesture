/**
 * VoxGesture: Multi-Algorithm Emergency Gesture Classifier & Hysteresis Engine
 * Implements 3 genuine classification pipelines operating on 22D invariant 3D + motion vectors:
 * 1) 'mlp'      : Trained 2-Layer Neural Network (22 -> 16 ReLU -> 8 Softmax) loaded from benchmarks/mlp_weights.json
 * 2) 'centroid' : Euclidean Nearest-Centroid Prototype Classifier
 * 3) 'rule'     : Deterministic Angular/Geometric Rule Baseline (with 6/7/Allergy bugs fixed)
 */

export const GESTURE_DICTIONARY = {
  GEST_CHEST_PAIN: {
    id: 'GEST_CHEST_PAIN',
    name: 'Chest Pain / Cardiac Alert',
    icon: '❤️‍🔥',
    severity: 'red',
    mtsCode: 'MTS-RED-01',
    spokenDispatch: 'Alert: Patient indicates severe acute chest pain. Potential cardiac event.',
    patientCaption: 'I HAVE SEVERE CHEST PAIN',
    checklist: ['Administer 12-lead ECG', 'Check Aspirin / Nitro history', 'Prepare Defibrillator', 'Vital signs q5min']
  },
  GEST_CHOKING: {
    id: 'GEST_CHOKING',
    name: 'Airway Distress / Choking',
    icon: '🚨',
    severity: 'red',
    mtsCode: 'MTS-RED-02',
    spokenDispatch: 'Emergency: Patient signals severe airway obstruction or inability to breathe.',
    patientCaption: 'I CANNOT BREATHE / CHOKING',
    checklist: ['Inspect upper airway', 'High-flow O2 therapy', 'Prepare suction', 'Assess stridor / wheeze']
  },
  GEST_ALLERGY: {
    id: 'GEST_ALLERGY',
    name: 'Severe Allergy / Anaphylaxis',
    icon: '💉',
    severity: 'red',
    mtsCode: 'MTS-RED-03',
    spokenDispatch: 'Critical: Patient signals acute allergic reaction requiring epinephrine.',
    patientCaption: 'SEVERE ALLERGY / NEED EPIPEN',
    checklist: ['Administer Epinephrine IM', 'Check facial / tongue swelling', 'IV access', 'Nebulized Albuterol']
  },
  GEST_BLEEDING: {
    id: 'GEST_BLEEDING',
    name: 'Severe Bleeding / Trauma',
    icon: '🩸',
    severity: 'yellow',
    mtsCode: 'MTS-YEL-05',
    spokenDispatch: 'Urgent: Patient indicates active traumatic bleeding or wound.',
    patientCaption: 'I AM BLEEDING / NEED DRESSING',
    checklist: ['Apply direct pressure', 'Assess hemorrhage site', 'Check perfusion / pulses', 'Prepare hemostatic gauze']
  },
  GEST_DIZZINESS: {
    id: 'GEST_DIZZINESS',
    name: 'Dizziness / Neurological Deficit',
    icon: '💫',
    severity: 'yellow',
    mtsCode: 'MTS-YEL-08',
    spokenDispatch: 'Urgent: Patient reports acute dizziness, vertigo, or head trauma disorientation.',
    patientCaption: 'DIZZY / FAINTING / HEAD INJURY',
    checklist: ['Blood glucose fingerstick', 'C-spine precaution if trauma', 'Check pupil symmetry', 'Supine positioning']
  },
  GEST_NEED_HELP: {
    id: 'GEST_NEED_HELP',
    name: 'General Acute Distress (Wave)',
    icon: '⚠️',
    severity: 'yellow',
    mtsCode: 'MTS-YEL-12',
    spokenDispatch: 'Attention: Patient requests immediate medical assistance.',
    patientCaption: 'I NEED IMMEDIATE HELP',
    checklist: ['Immediate bedside assessment', 'Obtain initial vitals', 'Establish communication', 'Assign triage nurse']
  },
  GEST_YES: {
    id: 'GEST_YES',
    name: 'Affirmative / Yes (Thumb-Up)',
    icon: '✅',
    severity: 'green',
    mtsCode: 'MTS-CONFIRM-YES',
    spokenDispatch: 'Patient confirmed: Yes.',
    patientCaption: 'YES',
    checklist: ['Document positive confirmation in electronic chart']
  },
  GEST_NO: {
    id: 'GEST_NO',
    name: 'Negative / No (Two-Finger Sign)',
    icon: '❌',
    severity: 'blue',
    mtsCode: 'MTS-CONFIRM-NO',
    spokenDispatch: 'Patient responded: No.',
    patientCaption: 'NO',
    checklist: ['Document negative finding in electronic chart']
  }
};

export class GestureClassifier {
  constructor(options = {}) {
    this.confidenceThreshold = options.threshold || 0.72;
    this.algorithm = options.algorithm || 'mlp'; // 'mlp' | 'centroid' | 'rule'
    this.historyWindowSize = 10;
    this.gestureHistory = [];
    this.lastTriggeredGesture = null;
    this.lastTriggerTime = 0;
    this.debounceMs = 1200;

    this.modelWeights = null;
    this.weightsReadyPromise = this.loadModelWeights();
  }

  async loadModelWeights() {
    try {
      const resp = await fetch('./benchmarks/mlp_weights.json');
      if (resp.ok) {
        this.modelWeights = await resp.json();
      }
    } catch (e) {
      console.warn('Could not load mlp_weights.json; using geometric fallback:', e);
    }
    return this.modelWeights;
  }

  setAlgorithm(algo) {
    this.algorithm = algo;
    this.gestureHistory = [];
  }

  /**
   * Builds the exact 22D invariant feature vector matching benchmarks/run_benchmarks.ps1
   */
  extractFeatureVector(frameData) {
    const { normalized, origin, velocity } = frameData;
    const tips = [4, 8, 12, 16, 20];
    const pips = [2, 6, 10, 14, 18];

    const feat = new Float64Array(22);
    feat[0] = origin.x;
    feat[1] = origin.y;

    let idx = 2;
    for (let i = 0; i < 5; i++) {
      const t = normalized[tips[i]];
      feat[idx++] = t.x / 2.5;
      feat[idx++] = t.y / 2.5;
    }
    for (let i = 0; i < 5; i++) {
      const tD = Math.hypot(normalized[tips[i]].x, normalized[tips[i]].y);
      const pD = Math.max(0.05, Math.hypot(normalized[pips[i]].x, normalized[pips[i]].y));
      feat[idx++] = Math.min(1.5, (tD / pD) / 2.0);
    }

    const pinchIdx = Math.hypot(normalized[4].x - normalized[8].x, normalized[4].y - normalized[8].y);
    const pinchMid = Math.hypot(normalized[4].x - normalized[12].x, normalized[4].y - normalized[12].y);
    feat[17] = Math.min(1.5, pinchIdx / 2.0);
    feat[18] = Math.min(1.5, pinchMid / 2.0);
    feat[19] = Math.min(1.0, (velocity?.vx || 0) * 2.0);
    feat[20] = Math.min(1.0, (velocity?.vy || 0) * 2.0);
    feat[21] = Math.min(1.0, (feat[13] + feat[14] + feat[15] + feat[16]) / 4.0);

    return feat;
  }

  classifyWithMLP(feat) {
    const { W1, b1, W2, b2, classes } = this.modelWeights;
    const hAct = new Float64Array(W1.length);
    for (let h = 0; h < W1.length; h++) {
      let s = b1[h];
      const row = W1[h];
      for (let i = 0; i < feat.length; i++) s += row[i] * feat[i];
      hAct[h] = s > 0 ? s : 0;
    }

    const logits = new Float64Array(W2.length);
    let maxL = -Infinity;
    for (let o = 0; o < W2.length; o++) {
      let s = b2[o];
      const row = W2[o];
      for (let h = 0; h < hAct.length; h++) s += row[h] * hAct[h];
      logits[o] = s;
      if (s > maxL) maxL = s;
    }

    let expSum = 0;
    const probs = new Float64Array(W2.length);
    for (let o = 0; o < W2.length; o++) {
      probs[o] = Math.exp(logits[o] - maxL);
      expSum += probs[o];
    }

    let bestIdx = 0;
    let bestProb = 0;
    for (let o = 0; o < W2.length; o++) {
      probs[o] /= expSum;
      if (probs[o] > bestProb) {
        bestProb = probs[o];
        bestIdx = o;
      }
    }
    return { candidate: classes[bestIdx], confidence: bestProb };
  }

  classifyWithCentroid(feat) {
    const { centroids, classes } = this.modelWeights;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let c = 0; c < centroids.length; c++) {
      let sum = 0;
      const cent = centroids[c];
      for (let d = 0; d < feat.length; d++) {
        const diff = feat[d] - cent[d];
        sum += diff * diff;
      }
      const dist = Math.sqrt(sum);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = c;
      }
    }
    return { candidate: classes[bestIdx], confidence: Math.min(0.99, Math.exp(-bestDist * 0.45)) };
  }

  /**
   * Fixed non-overlapping normalized geometric baseline rules (fixes Keys 6, 7 & Allergy)
   */
  classifyWithFixedRules(frameData) {
    const { normalized, fingerStates, origin, velocity } = frameData;
    const fourCurled = !fingerStates.index && !fingerStates.middle && !fingerStates.ring && !fingerStates.pinky;
    const allOpen = fingerStates.index && fingerStates.middle && fingerStates.ring && fingerStates.pinky;
    const pinchDist = Math.hypot(normalized[4].x - normalized[8].x, normalized[4].y - normalized[8].y);

    if (pinchDist < 0.30 && !fingerStates.middle && !fingerStates.ring) {
      return { candidate: 'GEST_ALLERGY', confidence: Math.max(0.75, 1.0 - pinchDist) };
    }
    if (origin.y <= 0.35) {
      if (fingerStates.index && !fingerStates.middle) {
        return { candidate: 'GEST_DIZZINESS', confidence: 0.91 };
      }
      return { candidate: 'GEST_CHOKING', confidence: 0.93 };
    }
    if (allOpen) {
      // Distinguish waving Need Help (elevated OR dynamic horizontal motion) from static Bleeding compression
      if (origin.y < 0.43 || (velocity && velocity.vx > 0.16)) {
        return { candidate: 'GEST_NEED_HELP', confidence: 0.90 };
      }
      return { candidate: 'GEST_BLEEDING', confidence: 0.92 };
    }
    if (fourCurled) {
      // Distinguish Thumb-Up Affirmative (YES) from fully closed Sternum Fist (CHEST_PAIN)
      if (fingerStates.thumb) {
        return { candidate: 'GEST_YES', confidence: 0.91 };
      }
      return { candidate: 'GEST_CHEST_PAIN', confidence: 0.94 };
    }
    if (fingerStates.index && fingerStates.middle && !fingerStates.ring && !fingerStates.pinky) {
      return { candidate: 'GEST_NO', confidence: 0.90 };
    }
    return { candidate: null, confidence: 0.40 };
  }

  classify(frameData) {
    if (!frameData || !frameData.normalized || !frameData.fingerStates) return null;

    let prediction;
    const feat = this.extractFeatureVector(frameData);

    if (this.modelWeights && this.algorithm === 'mlp') {
      prediction = this.classifyWithMLP(feat);
    } else if (this.modelWeights && this.algorithm === 'centroid') {
      prediction = this.classifyWithCentroid(feat);
    } else {
      prediction = this.classifyWithFixedRules(frameData);
    }

    const { candidate, confidence } = prediction;

    if (candidate && confidence >= this.confidenceThreshold) {
      this.gestureHistory.push(candidate);
      if (this.gestureHistory.length > this.historyWindowSize) this.gestureHistory.shift();
    } else if (this.gestureHistory.length > 0) {
      this.gestureHistory.shift();
    }

    const consensus = this.getConsensusGesture();
    const now = performance.now();

    if (consensus && GESTURE_DICTIONARY[consensus]) {
      const isNewTrigger = (consensus !== this.lastTriggeredGesture) || (now - this.lastTriggerTime > this.debounceMs);
      if (isNewTrigger) {
        this.lastTriggeredGesture = consensus;
        this.lastTriggerTime = now;
      }
      return {
        gesture: GESTURE_DICTIONARY[consensus],
        confidence: Math.round(confidence * 100),
        algorithm: this.algorithm,
        isNewTrigger
      };
    }

    return null;
  }

  getConsensusGesture() {
    if (this.gestureHistory.length < 4) return null;
    const counts = {};
    this.gestureHistory.forEach(g => { counts[g] = (counts[g] || 0) + 1; });
    let maxG = null;
    let maxCount = 0;
    for (const [g, count] of Object.entries(counts)) {
      if (count > maxCount) { maxCount = count; maxG = g; }
    }
    return (maxCount >= Math.floor(this.gestureHistory.length * 0.55)) ? maxG : null;
  }
}
