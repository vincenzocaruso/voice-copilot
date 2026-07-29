"use client";

interface MicrophoneButtonProps {
  isListening: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/**
 * Push-to-toggle microphone button with a pulsing ring while listening.
 * Also toggled via the spacebar shortcut (wired up by the parent page).
 */
export default function MicrophoneButton({
  isListening,
  disabled = false,
  onClick,
}: MicrophoneButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={isListening}
      aria-label={isListening ? "Stop listening" : "Start listening"}
      className={`relative flex h-16 w-16 items-center justify-center rounded-full border transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
        isListening
          ? "border-[#7ee787] bg-[#7ee787]/20 shadow-[0_0_30px_rgba(126,231,135,0.5)]"
          : "border-[#58a6ff]/40 bg-[#58a6ff]/10 hover:bg-[#58a6ff]/20"
      }`}
    >
      {isListening && (
        <span className="absolute inset-0 animate-ping rounded-full bg-[#7ee787]/30" />
      )}
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        className="relative"
      >
        <path
          d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Z"
          stroke={isListening ? "#7ee787" : "#58a6ff"}
          strokeWidth="1.8"
        />
        <path
          d="M19 11a7 7 0 0 1-14 0M12 18v3"
          stroke={isListening ? "#7ee787" : "#58a6ff"}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
