"use client";

import { useSyncExternalStore } from "react";
import { loadProfile, hasProfile } from "@/lib/merit/match";

function subscribeToStorage(update: () => void) {
  window.addEventListener("storage", update);
  return () => window.removeEventListener("storage", update);
}

function profileSnapshot() {
  const saved = loadProfile();
  return saved && hasProfile(saved) ? JSON.stringify(saved) : "";
}

/** Null during server rendering, an empty string if the visitor has no profile. */
export function useProfileSnapshot() {
  return useSyncExternalStore(subscribeToStorage, profileSnapshot, () => null);
}
