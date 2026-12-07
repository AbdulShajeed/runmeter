"use client";

import { useState } from "react";
import { useBrowserKeys } from "@/lib/keys/browser";
import { PROVIDER_LABELS, type Provider } from "@/lib/pricing/models";

export function KeySettings() {
  const { providers, maskedFor, save, remove } = useBrowserKeys();

  return (
    <ul className="mt-8 flex flex-col gap-4">
      {providers.map((provider) => (
        <KeyRow
          key={provider}
          provider={provider}
          masked={maskedFor(provider)}
          onSave={(raw) => save(provider, raw)}
          onRemove={() => remove(provider)}
        />
      ))}
    </ul>
  );
}

function KeyRow({
  provider,
  masked,
  onSave,
  onRemove,
}: {
  provider: Provider;
  masked: string | null;
  onSave: (raw: string) => { ok: true } | { ok: false; reason: string };
  onRemove: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const label = PROVIDER_LABELS[provider];
  const inputId = `key-${provider}`;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const result = onSave(draft);
    if (result.ok) {
      setDraft("");
      setError(null);
    } else {
      setError(result.reason);
    }
  }

  return (
    <li className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-semibold">{label}</h2>
        {masked ? (
          <div className="flex items-center gap-3 text-sm">
            <code className="rounded bg-zinc-100 px-2 py-1 dark:bg-zinc-900">
              {masked}
            </code>
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove the ${label} key`}
              className="font-medium text-red-600 underline"
            >
              Remove
            </button>
          </div>
        ) : (
          <span className="text-sm text-zinc-500">No key saved</span>
        )}
      </div>

      <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor={inputId} className="sr-only">
          {label} API key
        </label>
        <input
          id={inputId}
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
          placeholder={masked ? "Paste a new key to replace it" : "Paste your key"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className="flex-1 rounded-xl border border-zinc-300 bg-transparent p-2 font-mono text-sm dark:border-zinc-700"
        />
        <button
          type="submit"
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          {masked ? "Replace" : "Save"}
        </button>
      </form>
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </li>
  );
}
