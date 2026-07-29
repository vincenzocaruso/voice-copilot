/**
 * Shared type definitions for the Voice Copilot app.
 */

export type AvatarStyle = "waveform" | "2d" | "3d" | "realistic";

export type AvatarState = "idle" | "listening" | "thinking" | "speaking";

export interface AvatarOption {
  id: AvatarStyle;
  name: string;
  description: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: "waveform",
    name: "Waveform",
    description: "A pulsing audio waveform that reacts to speech volume.",
  },
  {
    id: "2d",
    name: "2D Companion",
    description: "A friendly animated robot face built with CSS & SVG.",
  },
  {
    id: "3d",
    name: "3D Head",
    description: "A geometric 3D head rendered with React Three Fiber.",
  },
  {
    id: "realistic",
    name: "Realistic (Coming Soon)",
    description: "A photorealistic talking head. Full animation coming soon.",
  },
];

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: number;
}

export interface VoiceSettings {
  voiceURI: string | null;
  lang: string;
  rate: number;
  pitch: number;
  volume: number;
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  voiceURI: null,
  lang: "en-US",
  rate: 1,
  pitch: 1,
  volume: 1,
};

export type Theme = "dark" | "light";

export interface AppSettings {
  avatar: AvatarStyle;
  voice: VoiceSettings;
  theme: Theme;
  apiKey: string;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  avatar: "waveform",
  voice: DEFAULT_VOICE_SETTINGS,
  theme: "dark",
  apiKey: "",
};

export interface VoiceServiceCallbacks {
  onResult?: (transcript: string, isFinal: boolean) => void;
  onSpeechStart?: () => void;
  onSpeechEnd?: () => void;
  onVolumeChange?: (volume: number) => void;
  onError?: (error: string) => void;
}
