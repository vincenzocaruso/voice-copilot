"use client";

/**
 * VoiceService wraps the browser Web Speech API to provide a simple
 * interface for speech-to-text (recognition) and text-to-speech (synthesis).
 *
 * This service is browser-only. Always guard usage with
 * `typeof window !== "undefined"` before instantiating it outside of
 * a client component effect.
 */

import type { VoiceServiceCallbacks } from "@/types";

// The SpeechRecognition API is not yet part of the standard TS DOM lib,
// so we declare a minimal shape of what we use here.
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: { transcript: string };
}
interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}
interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isVoiceSupported(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(getSpeechRecognitionCtor()) && "speechSynthesis" in window;
}

export class VoiceService {
  private recognition: SpeechRecognitionLike | null = null;
  private synth: SpeechSynthesis | null = null;
  private callbacks: VoiceServiceCallbacks = {};
  private listening = false;
  private analyserFrame: number | null = null;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private speechAnalyser: AnalyserNode | null = null;

  constructor(callbacks: VoiceServiceCallbacks = {}) {
    this.callbacks = callbacks;
    if (typeof window === "undefined") return;

    if ("speechSynthesis" in window) {
      this.synth = window.speechSynthesis;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (Ctor) {
      this.recognition = new Ctor();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;
      this.recognition.lang = "en-US";
      this.attachRecognitionHandlers();
    }
  }

  setCallbacks(callbacks: VoiceServiceCallbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  setLanguage(lang: string) {
    if (this.recognition) this.recognition.lang = lang;
  }

  get isSupported(): boolean {
    return Boolean(this.recognition) && Boolean(this.synth);
  }

  get isListening(): boolean {
    return this.listening;
  }

  /**
   * Returns a live `AnalyserNode` for the current TTS audio output, if one
   * is available. The browser's built-in `speechSynthesis` API renders
   * audio outside of the Web Audio graph, so there is no standard way to
   * capture it into an `AnalyserNode` — this always returns `null` for now.
   * The getter exists so that avatar components can already be wired up
   * to real audio-driven lip sync; swapping in a Web Audio-based TTS
   * backend (e.g. an `<audio>`/`AudioBufferSourceNode` pipeline) only
   * requires populating `this.speechAnalyser` here.
   */
  getSpeechAnalyser(): AnalyserNode | null {
    return this.speechAnalyser;
  }

  private attachRecognitionHandlers() {
    if (!this.recognition) return;

    this.recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          final += transcript;
        } else {
          interim += transcript;
        }
      }
      if (final) this.callbacks.onResult?.(final.trim(), true);
      else if (interim) this.callbacks.onResult?.(interim.trim(), false);
    };

    this.recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      this.callbacks.onError?.(event.error);
    };

    this.recognition.onspeechstart = () => {
      this.callbacks.onSpeechStart?.();
    };

    this.recognition.onspeechend = () => {
      this.callbacks.onSpeechEnd?.();
    };

    this.recognition.onend = () => {
      this.listening = false;
      // Auto-restart if still supposed to be listening (continuous mode
      // can end unexpectedly in some browsers after long silences).
    };
  }

  /** Begins speech recognition. Resolves with nothing; use onResult callback. */
  startListening() {
    if (!this.recognition || this.listening) return;
    try {
      this.recognition.start();
      this.listening = true;
      this.startVolumeMeter();
    } catch {
      // Recognition may throw if already started; ignore.
    }
  }

  stopListening() {
    if (!this.recognition) return;
    try {
      this.recognition.stop();
    } catch {
      // ignore
    }
    this.listening = false;
    this.stopVolumeMeter();
  }

  /** Speaks the given text aloud using speechSynthesis. */
  speak(
    text: string,
    options: Partial<{
      voiceURI: string | null;
      lang: string;
      rate: number;
      pitch: number;
      volume: number;
      onEnd: () => void;
    }> = {}
  ) {
    if (!this.synth || !text) return;

    // Cancel any ongoing speech before starting a new utterance.
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.lang ?? "en-US";
    utterance.rate = options.rate ?? 1;
    utterance.pitch = options.pitch ?? 1;
    utterance.volume = options.volume ?? 1;

    if (options.voiceURI) {
      const voice = this.synth
        .getVoices()
        .find((v) => v.voiceURI === options.voiceURI);
      if (voice) utterance.voice = voice;
    }

    utterance.onend = () => {
      options.onEnd?.();
    };
    utterance.onerror = () => {
      this.callbacks.onError?.("speech-synthesis-error");
      options.onEnd?.();
    };

    this.synth.speak(utterance);
  }

  stopSpeaking() {
    this.synth?.cancel();
  }

  getVoices(): SpeechSynthesisVoice[] {
    return this.synth?.getVoices() ?? [];
  }

  /** Sets up a microphone-based volume meter for visual VAD feedback. */
  private async startVolumeMeter() {
    if (typeof window === "undefined") return;
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.audioContext = new AudioCtx();
      const source = this.audioContext.createMediaStreamSource(
        this.mediaStream
      );
      const analyser = this.audioContext.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        this.callbacks.onVolumeChange?.(avg / 255);
        this.analyserFrame = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Microphone volume metering is best-effort; ignore failures.
    }
  }

  private stopVolumeMeter() {
    if (this.analyserFrame !== null) {
      cancelAnimationFrame(this.analyserFrame);
      this.analyserFrame = null;
    }
    this.mediaStream?.getTracks().forEach((t) => t.stop());
    this.mediaStream = null;
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
    this.callbacks.onVolumeChange?.(0);
  }

  destroy() {
    this.stopListening();
    this.stopSpeaking();
    this.recognition = null;
  }
}
