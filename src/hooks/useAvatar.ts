"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AVATAR_OPTIONS,
  DEFAULT_APP_SETTINGS,
  type AppSettings,
  type AvatarStyle,
} from "@/types";

const STORAGE_KEY = "voice-copilot:settings";

function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_APP_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_APP_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

/** Manages the selected avatar style and full app settings in localStorage. */
export function useAvatar() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // One-time client-only hydration from localStorage: intentionally runs
    // once on mount to avoid an SSR/CSR hydration mismatch, not a
    // synchronization loop, so the direct setState calls here are safe.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(loadSettings());
    setHydrated(true);
  }, []);

  const persist = useCallback((next: AppSettings) => {
    setSettings(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  }, []);

  const setAvatar = useCallback(
    (avatar: AvatarStyle) => {
      persist({ ...settings, avatar });
    },
    [settings, persist]
  );

  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      persist({ ...settings, ...partial });
    },
    [settings, persist]
  );

  return {
    settings,
    hydrated,
    avatar: settings.avatar,
    avatarOptions: AVATAR_OPTIONS,
    setAvatar,
    updateSettings,
  };
}
