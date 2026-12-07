"use client";
import { useEffect, useState } from "react";
import { historyStore, HISTORY_KEY } from "./history";

export const HISTORY_CHANGE = "promptshield:history-change";
export function subscribeHistory(target: Window, refresh: () => void) {
  const storage = (e: StorageEvent) => {
    if (e.key === null || e.key === HISTORY_KEY) refresh();
  };
  target.addEventListener("storage", storage);
  target.addEventListener(HISTORY_CHANGE, refresh);
  return () => {
    target.removeEventListener("storage", storage);
    target.removeEventListener(HISTORY_CHANGE, refresh);
  };
}
export function useHistoryRecords() {
  const [saved, setSaved] = useState<ReturnType<typeof historyStore> | null>(
    null,
  );
  useEffect(() => {
    const refresh = () => setSaved(historyStore());
    const unsubscribe = subscribeHistory(window, refresh);
    refresh();
    return unsubscribe;
  }, []);
  return { saved, setSaved };
}
