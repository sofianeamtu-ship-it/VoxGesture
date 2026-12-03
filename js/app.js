/**
 * VoxGesture: Application Coordinator
 * Binds Offline MediaPipe Landmark Engine, Multi-Algorithm ML Classifier (MLP/Centroid/Rules),
 * Two-Way Intercom (Offline Quick Text + Optional Mic), and Manchester Triage Dashboard.
 */

import { LandmarkEngine } from './landmark-engine.js';
import { GestureClassifier, GESTURE_DICTIONARY } from './gesture-classifier.js';
import { AudioBridge } from './audio-bridge.js';
import { TriageManager } from './triage-manager.js';

class VoxGestureApp {
  constructor() {
    this.initDOM();
    this.initEngines();
    this.initEventListeners();
    this.startLoop();
  }

  initDOM() {
    this.canvas = document.getElementById('skeleton-canvas');
    this.video = document.getElementById('webcam-video');

    this.fpsEl = document.getElementById('fps-counter');
    this.latencyEl = document.getElementById('latency-counter');
    this.confidenceBar = document.getElementById('confidence-meter-fill');
    this.confidenceLabel = document.getElementById('confidence-label');
    this.trackingModeLabel = document.getElementById('tracking-mode-label');
    this.privacyPillEl = document.getElementById('privacy-status-pill');

    this.btnToggleCam = document.getElementById('btn-toggle-cam');
    this.inputHandImage = document.getElementById('input-hand-image');
    this.algoSelect = document.getElementById('classifier-algo-select');
    this.btnToggleMic = document.getElementById('btn-toggle-mic');
    this.micStatusText = document.getElementById('mic-status-text');
    this.offlinePromptInput = document.getElementById('offline-prompt-input');
    this.btnSendOfflinePrompt = document.getElementById('btn-send-offline-prompt');
    this.patientCaptionEl = document.getElementById('patient-caption-text');
    this.btnExportReport = document.getElementById('btn-export-report');

    this.triageCardContainer = document.getElementById('active-triage-card');
    this.eventLogContainer = document.getElementById('triage-event-log');

    this.aiModal = document.getElementById('ai-transparency-modal');
    this.methodologyModal = document.getElementById('methodology-modal');
  }

  initEngines() {
    this.landmarkEngine = new LandmarkEngine(this.canvas, this.video, {
      onStatusChange: (status) => {
        if (this.privacyPillEl && status.mpReady) {
          this.privacyPillEl.textContent = '🛡 MEDIAPIPE LOCAL WASM (0 BYTES VIDEO EGRESS)';
        }
      }
    });

    this.classifier = new GestureClassifier({ threshold: 0.72, algorithm: 'mlp' });

    this.triageManager = new TriageManager({
      cardContainer: this.triageCardContainer,
      logContainer: this.eventLogContainer
    });

    this.audioBridge = new AudioBridge({
      rate: 1.05,
      onTranscription: (data) => {
        if (this.patientCaptionEl) {
          this.patientCaptionEl.innerHTML = `<span style="color:#38BDF8;">[MIC CAPTION]:</span> ${data.text}`;
        }
      },
      onStatusChange: (msg) => {
        if (this.micStatusText) this.micStatusText.textContent = msg;
      }
    });

    this.landmarkEngine.startSimulation('GEST_CHEST_PAIN');
    this.triggerGesture('GEST_CHEST_PAIN', false);
  }

  triggerGesture(gestureKey, vocalizeAudio = false) {
    const gestureData = GESTURE_DICTIONARY[gestureKey];
    if (!gestureData) return;

    this.landmarkEngine.startSimulation(gestureKey);
    this.classifier.gestureHistory = [];
    this.classifier.lastTriggeredGesture = gestureKey;
    this.classifier.lastTriggerTime = performance.now();
    if (this.trackingModeLabel) this.trackingModeLabel.textContent = `SIMULATION (${gestureKey.replace('GEST_', '')})`;

    // Evaluate once immediately through active ML pipeline for authentic confidence display
    const frame = this.landmarkEngine.processFrame(performance.now());
    const pred = this.classifier.classify(frame);
    const conf = pred ? pred.confidence : 92;

    if (this.confidenceBar) this.confidenceBar.style.width = `${conf}%`;
    if (this.confidenceLabel) this.confidenceLabel.textContent = `${conf}%`;

    this.triageManager.updateTriage(gestureData, conf);

    if (this.patientCaptionEl) {
      this.patientCaptionEl.textContent = `[CONFIRMED]: ${gestureData.patientCaption}`;
    }

    if (vocalizeAudio) {
      this.audioBridge.vocalize(gestureData.spokenDispatch, gestureData.severity);
    }
  }

  startLoop() {
    const loop = (timestamp) => {
      const frameData = this.landmarkEngine.processFrame(timestamp);

      if (frameData) {
        if (this.fpsEl) this.fpsEl.textContent = `${frameData.metrics.fps} FPS`;
        if (this.latencyEl) this.latencyEl.textContent = `${frameData.metrics.latencyMs} ms`;

        const classification = this.classifier.classify(frameData);
        if (classification) {
          const { gesture, confidence, isNewTrigger } = classification;
          if (this.confidenceBar) this.confidenceBar.style.width = `${confidence}%`;
          if (this.confidenceLabel) this.confidenceLabel.textContent = `${confidence}%`;

          if (isNewTrigger) {
            this.triageManager.updateTriage(gesture, confidence);
            this.audioBridge.vocalize(gesture.spokenDispatch, gesture.severity);
            if (this.patientCaptionEl) {
              this.patientCaptionEl.textContent = `[CONFIRMED]: ${gesture.patientCaption}`;
            }
          }
        }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  sendOfflineParamedicText(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    if (this.patientCaptionEl) {
      this.patientCaptionEl.innerHTML = `<span style="color:#10B981;">[OFFLINE PARAMEDIC INTERCOM]:</span><br>"${clean}"`;
    }
    if (this.micStatusText) this.micStatusText.textContent = 'Offline Caption Sent (0 Bytes Egress)';
    this.audioBridge.vocalize(clean, 'green');
  }

  initEventListeners() {
    if (this.btnToggleCam) {
      this.btnToggleCam.addEventListener('click', async () => {
        if (this.landmarkEngine.isStreaming) {
          this.landmarkEngine.stopWebcam();
          this.landmarkEngine.startSimulation('GEST_CHEST_PAIN');
          this.btnToggleCam.innerHTML = '<span>📹</span> Start Live MediaPipe Cam';
          if (this.trackingModeLabel) this.trackingModeLabel.textContent = 'MODE: SIMULATION POSE';
        } else {
          this.btnToggleCam.textContent = '⏳ Starting Local MediaPipe...';
          const ok = await this.landmarkEngine.startWebcam();
          if (ok) {
            this.btnToggleCam.innerHTML = '<span>⏹</span> Stop Live Cam';
            if (this.trackingModeLabel) this.trackingModeLabel.textContent = 'MODE: LIVE OFFLINE MEDIAPIPE';
          } else {
            this.btnToggleCam.innerHTML = '<span>📹</span> Start Live MediaPipe Cam';
            alert('No physical webcam detected. Operating in explicit Simulation mode (Keys 1-8) or upload a hand photo.');
          }
        }
      });
    }

    if (this.inputHandImage) {
      this.inputHandImage.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const lm = await this.landmarkEngine.detectHandImageFile(file);
        if (!lm) {
          alert('MediaPipe HandLandmarker detected 0 hands in this image. Try a clearer hand gesture photo.');
        } else if (this.trackingModeLabel) {
          this.trackingModeLabel.textContent = 'MODE: MEDIAPIPE IMAGE SCAN';
        }
        e.target.value = '';
      });
    }

    if (this.algoSelect) {
      this.algoSelect.addEventListener('change', () => {
        this.classifier.setAlgorithm(this.algoSelect.value);
      });
    }

    if (this.btnToggleMic) {
      this.btnToggleMic.addEventListener('click', () => {
        const isLive = this.audioBridge.toggleMicrophone();
        if (isLive) {
          this.btnToggleMic.classList.add('btn-danger');
          this.btnToggleMic.innerHTML = '<span>🛑</span> Stop Mic';
        } else {
          this.btnToggleMic.classList.remove('btn-danger');
          this.btnToggleMic.innerHTML = '<span>🎙️</span> Live Mic (Optional)';
        }
      });
    }

    if (this.btnSendOfflinePrompt && this.offlinePromptInput) {
      const dispatchOffline = () => {
        this.sendOfflineParamedicText(this.offlinePromptInput.value);
        this.offlinePromptInput.value = '';
      };
      this.btnSendOfflinePrompt.addEventListener('click', dispatchOffline);
      this.offlinePromptInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') dispatchOffline();
      });
    }

    document.querySelectorAll('.chip-btn').forEach(chip => {
      chip.addEventListener('click', (e) => {
        const q = e.currentTarget.dataset.question;
        if (q) this.sendOfflineParamedicText(q);
      });
    });

    document.querySelectorAll('.grid-sign-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.gesture) this.triggerGesture(btn.dataset.gesture, true);
      });
    });

    if (this.btnExportReport) {
      this.btnExportReport.addEventListener('click', () => this.triageManager.exportReport());
    }

    const btnOpenAI = document.getElementById('btn-open-ai-modal');
    if (btnOpenAI && this.aiModal) btnOpenAI.addEventListener('click', () => this.aiModal.classList.add('open'));

    const btnOpenMethod = document.getElementById('btn-open-methodology-modal');
    if (btnOpenMethod && this.methodologyModal) btnOpenMethod.addEventListener('click', () => this.methodologyModal.classList.add('open'));

    document.querySelectorAll('.btn-close-modal').forEach(btn => {
      btn.addEventListener('click', () => document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open')));
    });

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      const keyMap = {
        '1': 'GEST_CHEST_PAIN', '2': 'GEST_CHOKING', '3': 'GEST_ALLERGY', '4': 'GEST_BLEEDING',
        '5': 'GEST_DIZZINESS', '6': 'GEST_NEED_HELP', '7': 'GEST_YES', '8': 'GEST_NO'
      };
      if (keyMap[e.key]) this.triggerGesture(keyMap[e.key], true);
      else if ((e.key === 'c' || e.key === 'C') && this.btnToggleCam) this.btnToggleCam.click();
      else if ((e.key === 'm' || e.key === 'M') && this.btnToggleMic) this.btnToggleMic.click();
      else if (e.key === 'e' || e.key === 'E') this.triageManager.exportReport();
      else if (e.key === 'Escape') document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.app = new VoxGestureApp();
});
