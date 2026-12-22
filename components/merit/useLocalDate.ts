"use client";

import { useSyncExternalStore } from "react";
import { localToday } from "@/lib/merit/listing";

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);
  window.addEventListener("focus", onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", onChange);
  };
}

/** Start with the server's date and follow local midnight, even on an open tab. */
export function useLocalDate(serverDate: string) {
  return useSyncExternalStore(subscribe, localToday, () => serverDate);
}
