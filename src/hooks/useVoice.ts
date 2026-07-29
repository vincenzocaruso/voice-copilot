"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VoiceService, isVoiceSupported } from "@/services/voice";
import type { VoiceSettings } from "@/types";

interface UseVoiceOptions {
  settings: VoiceSettings;
}

export function useVoice({ settings }: UseVoiceOptions) {
  const serviceRef = useRef<VoiceService | null>(null);
  const [supported, setSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [volume, setVolume] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [audioAnalyser, setAudioAnalyser] = useState<AnalyserNode | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // One-time client-only mount effect: instantiates the browser-only
    // VoiceService and detects Web Speech API support, so the direct
    // setState calls here are a safe initialization, not a sync loop.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(isVoiceSupported());

    const service = new VoiceService({
      onResult: (text, isFinal) => {
        if (isFinal) {
          setTranscript((prev) => `${prev} ${text}`.trim());
          setInterimTranscript("");
        } else {
          setInterimTranscript(text);
        }
      },
      onSpeechStart: () => setIsListening(true),
      onSpeechEnd: () => setIsListening(false),
      onVolumeChange: (v) => setVolume(v),
      onError: (err) => setError(err),
    });
    serviceRef.current = service;

    const loadVoices = () => setVoices(service.getVoices());
    loadVoices();
    if (typeof window.speechSynthesis !== "undefined") {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      service.destroy();
    };
  }, []);

  useEffect(() => {
    serviceRef.current?.setLanguage(settings.lang);
  }, [settings.lang]);

  const startListening = useCallback(() => {
    setError(null);
    setTranscript("");
    setInterimTranscript("");
    serviceRef.current?.startListening();
    setIsListening(true);
  }, []);

  const stopListening = useCallback(() => {
    serviceRef.current?.stopListening();
    setIsListening(false);
  }, []);

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      setIsSpeaking(true);
      serviceRef.current?.speak(text, {
        voiceURI: settings.voiceURI,
        lang: settings.lang,
        rate: settings.rate,
        pitch: settings.pitch,
        volume: settings.volume,
        onEnd: () => {
          setIsSpeaking(false);
          onEnd?.();
        },
      });
      // Refresh the analyser reference in case a future TTS backend
      // populates it once playback starts.
      setAudioAnalyser(serviceRef.current?.getSpeechAnalyser() ?? null);
    },
    [settings]
  );

  const stopSpeaking = useCallback(() => {
    serviceRef.current?.stopSpeaking();
    setIsSpeaking(false);
  }, []);

  const clearTranscript = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
  }, []);

  return {
    supported,
    isListening,
    isSpeaking,
    volume,
    transcript,
    interimTranscript,
    error,
    voices,
    audioAnalyser,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    clearTranscript,
  };
}
