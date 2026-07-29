"use client";

import type { AvatarState, AvatarStyle } from "@/types";
import WaveformAvatar from "./WaveformAvatar";
import AnimatedAvatar2D from "./AnimatedAvatar2D";
import Avatar3D from "./Avatar3D";
import RealisticAvatar from "./RealisticAvatar";

interface AvatarPreviewProps {
  style: AvatarStyle;
  state?: AvatarState;
  volume?: number;
  /** Live Web Audio analyser for the current TTS output, if available. */
  audioAnalyser?: AnalyserNode | null;
}

/**
 * Renders the correct avatar component for a given style. Used both on
 * the main conversation screen and in the setup/selection grid.
 */
export default function AvatarPreview({
  style,
  state = "idle",
  volume = 0,
  audioAnalyser = null,
}: AvatarPreviewProps) {
  switch (style) {
    case "waveform":
      return <WaveformAvatar state={state} volume={volume} />;
    case "2d":
      return <AnimatedAvatar2D state={state} volume={volume} />;
    case "3d":
      return <Avatar3D state={state} volume={volume} />;
    case "realistic":
      return (
        <RealisticAvatar state={state} volume={volume} audioAnalyser={audioAnalyser} />
      );
    default:
      return null;
  }
}
