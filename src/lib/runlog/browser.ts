"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { NewRunEntry } from "./entry";
import { createRunLog, parseRunLog, RUN_LOG_KEY } from "./store";

const CHANGE_EVENT = "runmeter:runlog-changed";

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The stored text itself: a string only changes when the log changes. */
function getSnapshot(): string {
  try {
    return window.localStorage.getItem(RUN_LOG_KEY) ?? "";
  } catch {
    return "";
  }
}

const getServerSnapshot = () => "";

/** Save one send to the browser's run log and tell the history page. */
export function addBrowserRun(entry: NewRunEntry): boolean {
  try {
    const saved = createRunLog(window.localStorage).add(entry);
    if (saved) window.dispatchEvent(new Event(CHANGE_EVENT));
    return saved !== null;
  } catch {
    return false;
  }
}

/** The run log (newest first) plus a way to clear it. */
export function useRunLog() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const entries = useMemo(() => parseRunLog(raw || null), [raw]);

  const clear = useCallback(() => {
    createRunLog(window.localStorage).clear();
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { entries, clear };
}
