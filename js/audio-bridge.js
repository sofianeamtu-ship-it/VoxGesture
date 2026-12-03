/**
 * VoxGesture: Two-Way Audio & Offline Clinical Intercom Bridge
 * 1. Offline Audio Alerts & SpeechSynthesis: Plays Web Audio telemetry chimes & speaks triage alerts locally.
 * 2. First-Responder Intercom: Supports Offline Quick-Prompt / Custom Text Captioning (0 bytes network egress)
 *    plus optional browser SpeechRecognition mic (clearly labeled when browser engine uses online STT).
 */

export class AudioBridge {
  constructor(options = {}) {
    this.synth = window.speechSynthesis;
    this.speechRate = options.rate || 1.0;
    this.audioCtx = null;
    this.onTranscription = options.onTranscription || (() => {});
    this.onStatusChange = options.onStatusChange || (() => {});
    this.isListening = false;
    this.recognition = null;
    this.speechApiAvailable = false;

    this.initAudioContext();
    this.initSpeechRecognition();
  }

  initAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.audioCtx = new AudioCtx();
    } catch (e) {
      console.warn('Web Audio API unsupported.');
    }
  }

  playAlertChime(severity = 'red') {
    if (!this.audioCtx) return;
    try {
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      const now = this.audioCtx.currentTime;
      if (severity === 'red') {
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1174, now + 0.12);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else {
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      }
    } catch (e) {
      console.warn('Chime note:', e);
    }
  }

  vocalize(text, severity = 'red') {
    if (!this.synth || !text) return;
    this.playAlertChime(severity);
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = this.speechRate;
    utterance.pitch = 1.0;

    const voices = this.synth.getVoices();
    const enVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Microsoft') || v.name.includes('Google'))) || voices[0];
    if (enVoice) utterance.voice = enVoice;

    this.synth.speak(utterance);
  }

  initSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      this.speechApiAvailable = false;
      return;
    }

    try {
      this.recognition = new SpeechRec();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';
      this.speechApiAvailable = true;

      this.recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        this.onTranscription({
          text: transcript,
          isFinal: event.results[event.results.length - 1].isFinal,
          source: 'Browser SpeechRecognition'
        });
      };

      this.recognition.onerror = (e) => {
        this.isListening = false;
        const msg = e.error === 'network'
          ? 'Browser STT requires internet — use Offline Visual Prompt bar below (0 bytes egress).'
          : `Mic note (${e.error}) — Offline Visual Prompt bar remains active.`;
        this.onStatusChange(msg);
      };

      this.recognition.onend = () => { this.isListening = false; };
    } catch (e) {
      this.speechApiAvailable = false;
    }
  }

  toggleMicrophone() {
    if (!this.recognition) {
      this.onStatusChange('SpeechRecognition unavailable; using Offline Visual Prompt bar.');
      return false;
    }

    if (this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    } else {
      try {
        this.recognition.start();
        this.isListening = true;
        this.onStatusChange('Browser Mic Active (Note: Chrome STT may use OS/Cloud)');
      } catch (err) {
        this.isListening = false;
      }
    }
    return this.isListening;
  }
}
