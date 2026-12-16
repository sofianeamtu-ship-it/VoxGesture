/**
 * VoxGesture: Offline Edge 3D Hand Landmark Engine
 * Integrates locally bundled @mediapipe/tasks-vision (HandLandmarker WASM + hand_landmarker.task)
 * for 100% offline 21-joint 3D skeletal extraction with zero network egress.
 * Simulation poses (Keys 1-8) are strictly isolated to explicit simulation mode.
 */

export class LandmarkEngine {
  constructor(canvasElement, videoElement, options = {}) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');
    this.video = videoElement;
    this.onStatusChange = options.onStatusChange || (() => {});

    this.isStreaming = false;
    this.simulationMode = true;
    this.currentSimulationGesture = 'GEST_CHEST_PAIN';

    this.handLandmarker = null;
    this.mpReady = false;
    this.mpLoading = false;
    this.lastVideoTime = -1;
    this.uploadedImage = null;

    this.rawLandmarks = null;
    this.normalizedLandmarks = null;
    this.fingerStates = null;
    this.origin = null;
    this.scale = 0.1;
    this.prevWrist = null;
    this.velocity = { vx: 0, vy: 0 };
    this.metrics = { fps: 0, latencyMs: 0, inferenceEngine: 'Offline Simulation Pose' };

    this.frameCount = 0;
    this.lastFpsCalc = performance.now();

    this.CONNECTIONS = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [0, 9], [9, 10], [10, 11], [11, 12],
      [0, 13], [13, 14], [14, 15], [15, 16],
      [0, 17], [17, 18], [18, 19], [19, 20],
      [5, 9], [9, 13], [13, 17]
    ];

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.initOfflineMediaPipe('VIDEO');
  }

  resize() {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.width = rect.width || 640;
    this.height = rect.height || 400;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  /**
   * Initializes @mediapipe/tasks-vision from local vendor/mediapipe/ (0 bytes external egress)
   */
  async initOfflineMediaPipe(runningMode = 'VIDEO') {
    if (this.mpLoading) return this.handLandmarker;
    this.mpLoading = true;
    try {
      const vision = await import('../vendor/mediapipe/vision_bundle.mjs');
      const { FilesetResolver, HandLandmarker } = vision;
      const fileset = await FilesetResolver.forVisionTasks('./vendor/mediapipe/wasm');

      try {
        this.handLandmarker = await HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: './vendor/mediapipe/hand_landmarker.task', delegate: 'GPU' },
          runningMode,
          numHands: 1
        });
      } catch (gpuErr) {
        this.handLandmarker = await HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: './vendor/mediapipe/hand_landmarker.task', delegate: 'CPU' },
          runningMode,
          numHands: 1
        });
      }
      this.mpReady = true;
      this.onStatusChange({ mpReady: true, mode: this.isStreaming ? 'LIVE_MEDIAPIPE' : 'SIMULATION' });
    } catch (err) {
      console.warn('Offline MediaPipe init note:', err);
      this.mpReady = false;
    } finally {
      this.mpLoading = false;
    }
    return this.handLandmarker;
  }

  async startWebcam() {
    if (!this.mpReady) {
      await this.initOfflineMediaPipe('VIDEO');
    } else {
      await this.handLandmarker.setOptions({ runningMode: 'VIDEO' });
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      });
      this.video.srcObject = stream;
      await this.video.play();
      this.isStreaming = true;
      this.simulationMode = false;
      this.uploadedImage = null;
      this.rawLandmarks = null;
      this.metrics.inferenceEngine = this.mpReady ? 'MediaPipe HandLandmarker (Offline)' : 'No Landmark Runtime';
      return true;
    } catch (err) {
      console.warn('Webcam unavailable or denied:', err);
      this.isStreaming = false;
      return false;
    }
  }

  stopWebcam() {
    if (this.video && this.video.srcObject) {
      this.video.srcObject.getTracks().forEach(t => t.stop());
      this.video.srcObject = null;
    }
    this.isStreaming = false;
  }

  startSimulation(gestureKey = 'GEST_CHEST_PAIN') {
    this.simulationMode = true;
    this.uploadedImage = null;
    this.currentSimulationGesture = gestureKey;
    this.metrics.inferenceEngine = 'Offline Simulation Pose';
  }

  /**
   * Runs real offline MediaPipe HandLandmarker on a static hand photograph (PNG/JPG)
   */
  async detectHandImageFile(file) {
    if (!this.mpReady) await this.initOfflineMediaPipe('IMAGE');
    if (!this.handLandmarker) return null;

    await this.handLandmarker.setOptions({ runningMode: 'IMAGE' });
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          this.stopWebcam();
          this.simulationMode = false;
          this.uploadedImage = img;
          const res = this.handLandmarker.detect(img);
          if (res.landmarks && res.landmarks.length > 0) {
            this.rawLandmarks = res.landmarks[0];
          } else {
            this.rawLandmarks = null;
          }
          resolve(this.rawLandmarks);
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Generates unambiguous geometric landmarks for the 8 clinical simulation poses (Keys 1-8)
   * Aligned with gesture-classifier.js and benchmarks/run_benchmarks.ps1
   */
  generateSyntheticLandmarks(gestureKey, timestamp) {
    const t = timestamp * 0.003;
    const base = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.6, z: 0 }));

    let wx = 0.5;
    let wy = 0.60;
    let thumbExt = false;
    let indexExt = false;
    let middleExt = false;
    let ringExt = false;
    let pinkyExt = false;
    let pinchMode = false;

    if (gestureKey === 'GEST_CHEST_PAIN') {
      // Clenched fist (all 5 closed) on sternum
      wx = 0.50 + Math.sin(t * 7) * 0.012;
      wy = 0.58 + Math.cos(t * 7) * 0.01;
    } else if (gestureKey === 'GEST_CHOKING') {
      // Grasping hand at throat (wy <= 0.35, thumb & index open)
      wx = 0.50;
      wy = 0.30 + Math.sin(t * 2) * 0.01;
      thumbExt = true;
      indexExt = true;
      middleExt = true;
    } else if (gestureKey === 'GEST_ALLERGY') {
      // Pinching thumb+index together near arm/thigh (pinchDist < 0.25)
      wx = 0.35;
      wy = 0.55;
      thumbExt = true;
      indexExt = true;
      pinchMode = true;
    } else if (gestureKey === 'GEST_BLEEDING') {
      // Steady open palm pressed on forearm/torso (low horizontal motion)
      wx = 0.42;
      wy = 0.54;
      thumbExt = indexExt = middleExt = ringExt = pinkyExt = true;
    } else if (gestureKey === 'GEST_DIZZINESS') {
      // Only index extended near temple
      wx = 0.50 + Math.cos(t * 3) * 0.05;
      wy = 0.25 + Math.sin(t * 3) * 0.03;
      indexExt = true;
    } else if (gestureKey === 'GEST_NEED_HELP') {
      // High waving open hand (elevated wy ~ 0.37, high horizontal velocity wave)
      wx = 0.50 + Math.sin(t * 6.5) * 0.14;
      wy = 0.37;
      thumbExt = indexExt = middleExt = ringExt = pinkyExt = true;
    } else if (gestureKey === 'GEST_YES') {
      // Affirmative Thumb-Up (thumb extended, other 4 curled - zero overlap with Chest Pain!)
      wx = 0.52;
      wy = 0.57 + Math.sin(t * 4.5) * 0.04;
      thumbExt = true;
    } else if (gestureKey === 'GEST_NO') {
      // Index + middle extended snapping/shaking
      wx = 0.52 + Math.sin(t * 5) * 0.05;
      wy = 0.50;
      indexExt = true;
      middleExt = true;
    }

    base[0] = { x: wx, y: wy, z: 0 };

    const setupFinger = (mcpIdx, pipIdx, dipIdx, tipIdx, angleRad, isExt, lengthScale = 1.0) => {
      const segLen = isExt ? 0.045 * lengthScale : 0.018 * lengthScale;
      base[mcpIdx] = { x: wx + Math.cos(angleRad) * 0.05, y: wy - Math.sin(angleRad) * 0.05, z: 0 };
      base[pipIdx] = { x: base[mcpIdx].x + Math.cos(angleRad) * segLen, y: base[mcpIdx].y - Math.sin(angleRad) * segLen, z: 0 };
      base[dipIdx] = { x: base[pipIdx].x + Math.cos(angleRad) * segLen, y: base[pipIdx].y - Math.sin(angleRad) * segLen, z: 0 };
      base[tipIdx] = { x: base[dipIdx].x + Math.cos(angleRad) * segLen, y: base[dipIdx].y - Math.sin(angleRad) * segLen, z: 0 };
    };

    setupFinger(1, 2, 3, 4, Math.PI * 0.75, thumbExt, 0.85);
    setupFinger(5, 6, 7, 8, Math.PI * 0.58, indexExt, 1.0);
    setupFinger(9, 10, 11, 12, Math.PI * 0.50, middleExt, 1.05);
    setupFinger(13, 14, 15, 16, Math.PI * 0.42, ringExt, 0.95);
    setupFinger(17, 18, 19, 20, Math.PI * 0.30, pinkyExt, 0.80);

    // Explicitly pinch tips 4 & 8 together for Anaphylaxis Auto-Injector pose
    if (pinchMode) {
      base[4] = { x: wx - 0.012, y: wy - 0.118, z: 0 };
      base[8] = { x: wx - 0.008, y: wy - 0.120, z: 0 };
    }

    return base;
  }

  normalizeLandmarks(raw) {
    if (!raw || raw.length < 21) return null;

    const origin = raw[0];
    const middleMcp = raw[9];
    const dx = middleMcp.x - origin.x;
    const dy = middleMcp.y - origin.y;
    const dz = (middleMcp.z || 0) - (origin.z || 0);
    const scale = Math.max(0.02, Math.sqrt(dx * dx + dy * dy + dz * dz));

    // Align wrist->middle-MCP (L0 -> L9) axis to canonical upright vector (0, -1) for planar rotation invariance
    const theta = -Math.PI / 2 - Math.atan2(dy, dx);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    const normalized = raw.map(pt => {
      const tx = (pt.x - origin.x) / scale;
      const ty = (pt.y - origin.y) / scale;
      return {
        x: tx * cosT - ty * sinT,
        y: tx * sinT + ty * cosT,
        z: ((pt.z || 0) - (origin.z || 0)) / scale
      };
    });

    const isExtended = (tipIdx, pipIdx) => {
      const tipDist = Math.hypot(normalized[tipIdx].x, normalized[tipIdx].y);
      const pipDist = Math.hypot(normalized[pipIdx].x, normalized[pipIdx].y);
      return tipDist > pipDist * 1.25;
    };

    const fingerStates = {
      thumb: isExtended(4, 2),
      index: isExtended(8, 6),
      middle: isExtended(12, 10),
      ring: isExtended(16, 14),
      pinky: isExtended(20, 18)
    };

    return { normalized, fingerStates, origin, scale };
  }

  processFrame(timestamp) {
    const now = performance.now();
    this.frameCount++;
    if (now - this.lastFpsCalc >= 1000) {
      this.metrics.fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsCalc));
      this.frameCount = 0;
      this.lastFpsCalc = now;
    }

    const tStart = performance.now();

    if (this.simulationMode) {
      this.rawLandmarks = this.generateSyntheticLandmarks(this.currentSimulationGesture || 'GEST_CHEST_PAIN', timestamp);
      this.metrics.inferenceEngine = 'Simulation Pose (Keys 1-8)';
    } else if (this.isStreaming && this.video.readyState >= 2) {
      // Real offline MediaPipe HandLandmarker execution on live camera stream (never faked!)
      if (this.handLandmarker && this.video.currentTime !== this.lastVideoTime) {
        this.lastVideoTime = this.video.currentTime;
        try {
          const results = this.handLandmarker.detectForVideo(this.video, now);
          if (results && results.landmarks && results.landmarks.length > 0) {
            this.rawLandmarks = results.landmarks[0];
          } else {
            this.rawLandmarks = null;
          }
        } catch (e) {
          this.rawLandmarks = null;
        }
      }
      this.metrics.inferenceEngine = this.mpReady ? 'MediaPipe HandLandmarker (Offline)' : 'MediaPipe Unavailable';
    } else if (this.uploadedImage) {
      this.metrics.inferenceEngine = 'MediaPipe Image Scan (Offline)';
    } else {
      this.rawLandmarks = null;
    }

    // Track smoothed wrist motion velocity for dynamic wave signs
    if (this.rawLandmarks && this.rawLandmarks[0]) {
      const w0 = this.rawLandmarks[0];
      if (this.prevWrist) {
        const instVx = Math.min(1.0, Math.abs(w0.x - this.prevWrist.x) * 14);
        const instVy = Math.min(1.0, Math.abs(w0.y - this.prevWrist.y) * 14);
        this.velocity.vx = this.velocity.vx * 0.75 + instVx * 0.25;
        this.velocity.vy = this.velocity.vy * 0.75 + instVy * 0.25;
      }
      this.prevWrist = { x: w0.x, y: w0.y };
    } else {
      this.prevWrist = null;
      this.velocity = { vx: 0, vy: 0 };
    }

    const result = this.normalizeLandmarks(this.rawLandmarks);
    if (result) {
      this.normalizedLandmarks = result.normalized;
      this.fingerStates = result.fingerStates;
      this.origin = result.origin;
      this.scale = result.scale;
    } else {
      this.normalizedLandmarks = null;
      this.fingerStates = null;
    }

    this.metrics.latencyMs = Math.max(1, Math.round(performance.now() - tStart));
    this.renderSkeleton();

    if (!result) return null;

    return {
      raw: this.rawLandmarks,
      normalized: this.normalizedLandmarks,
      fingerStates: this.fingerStates,
      origin: this.origin,
      scale: this.scale,
      velocity: this.velocity,
      metrics: this.metrics
    };
  }

  renderSkeleton() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.uploadedImage) {
      ctx.drawImage(this.uploadedImage, 0, 0, this.width, this.height);
    }

    if (!this.rawLandmarks) {
      if (this.isStreaming) {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
        ctx.font = '600 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Live MediaPipe Active — Hold hand clearly inside Target Zone', this.width / 2, this.height - 22);
      }
      return;
    }

    const w = this.width;
    const h = this.height;

    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(0, 240, 255, 0.7)';
    ctx.shadowBlur = 8;

    this.CONNECTIONS.forEach(([i, j]) => {
      const p1 = this.rawLandmarks[i];
      const p2 = this.rawLandmarks[j];
      ctx.beginPath();
      ctx.moveTo(p1.x * w, p1.y * h);
      ctx.lineTo(p2.x * w, p2.y * h);
      ctx.stroke();
    });

    this.rawLandmarks.forEach((pt, index) => {
      ctx.beginPath();
      const px = pt.x * w;
      const py = pt.y * h;
      if (index === 0) {
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#FF0055';
        ctx.shadowColor = '#FF0055';
      } else if ([4, 8, 12, 16, 20].includes(index)) {
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#FACC15';
        ctx.shadowColor = '#FACC15';
      } else {
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#39FF14';
        ctx.shadowColor = '#39FF14';
      }
      ctx.shadowBlur = 10;
      ctx.fill();
    });

    ctx.shadowBlur = 0;
  }
}
