"use client";

import { useCallback, useSyncExternalStore } from "react";
import { PROVIDERS, type Provider } from "../pricing/models";
import { createKeyStore, type KeyStore } from "./store";

const CHANGE_EVENT = "runmeter:keys-changed";

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function browserStore(): KeyStore {
  return createKeyStore(window.localStorage);
}

/** A string snapshot that changes only when the saved keys change. */
function getSnapshot(): string {
  try {
    return JSON.stringify(browserStore().list());
  } catch {
    return "[]";
  }
}

const getServerSnapshot = () => "[]";

/** The API key for one provider, read straight from the browser. */
export function getBrowserKey(provider: Provider): string | null {
  try {
    return browserStore().get(provider);
  } catch {
    return null;
  }
}

/**
 * Saved keys (masked) plus save and remove. Re-renders when keys change in
 * this tab or another one. Full keys are not exposed to components; use
 * getBrowserKey at the moment a request is sent.
 */
export function useBrowserKeys() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const saved = JSON.parse(snapshot) as { provider: Provider; masked: string }[];

  const save = useCallback((provider: Provider, raw: string) => {
    const result = browserStore().save(provider, raw);
    if (result.ok) window.dispatchEvent(new Event(CHANGE_EVENT));
    return result;
  }, []);

  const remove = useCallback((provider: Provider) => {
    browserStore().remove(provider);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const maskedFor = (provider: Provider) =>
    saved.find((k) => k.provider === provider)?.masked ?? null;

  return { providers: PROVIDERS, maskedFor, save, remove };
}
