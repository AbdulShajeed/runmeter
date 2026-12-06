"use client";

import { useMemo, useState } from "react";
import { calculateCost, formatUsd } from "@/lib/cost/calculate";
import {
  MODELS,
  PRICES_CHECKED_ON,
  PROVIDER_LABELS,
  getModel,
  type Provider,
} from "@/lib/pricing/models";
import {
  cheaperSuggestion,
  defaultModelFor,
  isLightTask,
  listProviders,
} from "@/lib/routing/route";
import { estimateTokens } from "@/lib/tokens/count";

const DEFAULT_REPLY_TOKENS = 300;
const providers = listProviders();

export function Estimator() {
  const [prompt, setPrompt] = useState("");
  const [replyTokens, setReplyTokens] = useState(DEFAULT_REPLY_TOKENS);
  const [provider, setProvider] = useState<Provider>("anthropic");
  // null means "use the model Runmeter suggests for this task".
  const [chosenId, setChosenId] = useState<string | null>(null);

  const result = useMemo(() => {
    const task = { prompt, expectedOutputTokens: replyTokens };
    const suggested = defaultModelFor(provider, task);
    const model = (chosenId && getModel(chosenId)) || suggested || MODELS[0];
    const inputTokens = estimateTokens(prompt);
    return {
      task,
      model,
      inputTokens,
      light: isLightTask(task),
      cost: calculateCost(model, inputTokens, replyTokens),
      cheaper: cheaperSuggestion(model, task),
    };
  }, [prompt, replyTokens, provider, chosenId]);

  const providerModels = MODELS.filter((m) => m.provider === provider);

  return (
    <section aria-label="Prompt estimator" className="mt-8 flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <label htmlFor="prompt" className="text-sm font-medium">
          Prompt
        </label>
        <textarea
          id="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={8}
          placeholder="Paste your prompt here..."
          className="w-full rounded-xl border border-zinc-300 bg-transparent p-3 font-mono text-sm dark:border-zinc-700"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <label htmlFor="provider" className="text-sm font-medium">
            Provider
          </label>
          <select
            id="provider"
            value={provider}
            onChange={(e) => {
              setProvider(e.target.value as Provider);
              setChosenId(null);
            }}
            className="rounded-xl border border-zinc-300 bg-transparent p-2 text-sm dark:border-zinc-700"
          >
            {providers.map((p) => (
              <option key={p} value={p} className="text-black">
                {PROVIDER_LABELS[p]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="model" className="text-sm font-medium">
            Model
          </label>
          <select
            id="model"
            value={result.model.id}
            onChange={(e) => setChosenId(e.target.value)}
            className="rounded-xl border border-zinc-300 bg-transparent p-2 text-sm dark:border-zinc-700"
          >
            {providerModels.map((m) => (
              <option key={m.id} value={m.id} className="text-black">
                {m.name} ({m.tier})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="reply" className="text-sm font-medium">
            Expected reply (tokens)
          </label>
          <input
            id="reply"
            type="number"
            min={0}
            step={50}
            value={replyTokens}
            onChange={(e) =>
              setReplyTokens(Math.max(0, Math.floor(Number(e.target.value) || 0)))
            }
            className="rounded-xl border border-zinc-300 bg-transparent p-2 text-sm dark:border-zinc-700"
          />
        </div>
      </div>

      <div
        aria-live="polite"
        className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800"
      >
        <dl className="grid gap-4 sm:grid-cols-4">
          <Stat label="Prompt tokens" value={`~${result.inputTokens.toLocaleString()}`} />
          <Stat label="Input cost" value={formatUsd(result.cost.inputCost)} />
          <Stat label="Reply cost" value={formatUsd(result.cost.outputCost)} />
          <Stat label="Total" value={formatUsd(result.cost.totalCost)} strong />
        </dl>

        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          {result.light
            ? "This looks like a light task, so a cheaper model is a good default."
            : "This looks like a bigger task, so a balanced model is the default."}
        </p>

        {result.cheaper && (
          <p className="mt-3 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-800 dark:text-emerald-300">
            {result.cheaper.name} would do this for{" "}
            {formatUsd(
              calculateCost(
                result.cheaper,
                result.inputTokens,
                replyTokens,
              ).totalCost,
            )}
            .{" "}
            <button
              type="button"
              onClick={() => setChosenId(result.cheaper!.id)}
              className="font-semibold underline"
            >
              Switch
            </button>
          </p>
        )}
      </div>

      <p className="text-xs text-zinc-500">
        Prices per million tokens for {result.model.name}: $
        {result.model.inputPerMillion} input, ${result.model.outputPerMillion}{" "}
        output. Prices checked {PRICES_CHECKED_ON} on{" "}
        <a
          href={result.model.source}
          className="underline"
          target="_blank"
          rel="noreferrer"
        >
          the provider&apos;s pricing page
        </a>
        . Token counts are estimates.
      </p>
    </section>
  );
}

function Stat({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-zinc-500">{label}</dt>
      <dd className={strong ? "text-2xl font-semibold" : "text-xl font-medium"}>
        {value}
      </dd>
    </div>
  );
}
