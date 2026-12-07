"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { sendPrompt } from "@/lib/ai/client";
import { actualCost, estimateError, resolveUsage, type Usage } from "@/lib/cost/actual";
import { calculateCost, formatUsd } from "@/lib/cost/calculate";
import { getBrowserKey, useBrowserKeys } from "@/lib/keys/browser";
import { addBrowserRun } from "@/lib/runlog/browser";
import {
  MODELS,
  PROVIDER_LABELS,
  getModel,
  type Provider,
} from "@/lib/pricing/models";
import { cheaperSuggestion, defaultModelFor, listProviders } from "@/lib/routing/route";
import { estimateTokens } from "@/lib/tokens/count";

const DEFAULT_REPLY_TOKENS = 300;
const providers = listProviders();

export function Chat() {
  const { maskedFor } = useBrowserKeys();
  const [prompt, setPrompt] = useState("");
  const [replyTokens, setReplyTokens] = useState(DEFAULT_REPLY_TOKENS);
  const [provider, setProvider] = useState<Provider>("anthropic");
  const [chosenId, setChosenId] = useState<string | null>(null);

  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [finished, setFinished] = useState<Finished | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const estimate = useMemo(() => {
    const task = { prompt, expectedOutputTokens: replyTokens };
    const model =
      (chosenId && getModel(chosenId)) || defaultModelFor(provider, task) || MODELS[0];
    const inputTokens = estimateTokens(prompt);
    return {
      model,
      inputTokens,
      cost: calculateCost(model, inputTokens, replyTokens),
      cheaper: cheaperSuggestion(model, task),
    };
  }, [prompt, replyTokens, provider, chosenId]);

  const { model } = estimate;
  const hasKey = maskedFor(model.provider) !== null;
  const canSend = hasKey && prompt.trim().length > 0 && !sending;

  async function send() {
    const apiKey = getBrowserKey(model.provider);
    if (!apiKey) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setSending(true);
    setReply("");
    setError(null);
    setFinished(null);

    let reported: { inputTokens: number; outputTokens: number } | undefined;
    let failed = false;
    let text = "";
    const sentWith = { model, estimatedCost: estimate.cost.totalCost, estimatedTokens: { inputTokens: estimate.inputTokens, outputTokens: replyTokens } };

    // Every send goes in the run log, success or not. Only sizes and costs are kept, never the text.
    const record = (
      fields: { status: "ok" | "failed" } & Partial<{
        inputTokens: number;
        outputTokens: number;
        estimated: boolean;
        costUsd: number;
      }>,
    ) =>
      addBrowserRun({
        provider: sentWith.model.provider,
        modelId: sentWith.model.id,
        modelName: sentWith.model.name,
        inputTokens: 0,
        outputTokens: 0,
        estimated: false,
        costUsd: 0,
        promptChars: prompt.length,
        ...fields,
      });

    try {
      await sendPrompt({
        model: model.id,
        prompt,
        apiKey,
        signal: controller.signal,
        onEvent: (event) => {
          if (event.type === "text") {
            text += event.text;
            setReply((r) => r + event.text);
          } else if (event.type === "usage") {
            reported = { inputTokens: event.inputTokens, outputTokens: event.outputTokens };
          } else {
            failed = true;
            setError(event.message);
          }
        },
      });
      if (failed && !text) {
        record({ status: "failed" });
      } else if (text) {
        // Prefer the provider's real token counts over our estimate.
        const usage = resolveUsage(reported, {
          inputTokens: estimateTokens(prompt),
          outputTokens: estimateTokens(text),
        });
        const cost = actualCost(sentWith.model, usage).totalCost;
        setFinished({
          modelName: sentWith.model.name,
          usage,
          cost,
          estimatedCost: sentWith.estimatedCost,
        });
        record({
          status: "ok",
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
          estimated: usage.estimated,
          costUsd: cost,
        });
      } else {
        // Nothing came back (for example the reply was empty): still log the send.
        record({ status: "failed" });
      }
    } catch (e) {
      if (controller.signal.aborted && text) {
        // Stopped part-way: the provider reported nothing, so log what we can estimate.
        const usage = resolveUsage(undefined, {
          inputTokens: estimateTokens(prompt),
          outputTokens: estimateTokens(text),
        });
        record({
          status: "ok",
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
          estimated: true,
          costUsd: actualCost(sentWith.model, usage).totalCost,
        });
      } else {
        record({ status: "failed" });
        if (!controller.signal.aborted) {
          setError(e instanceof Error ? e.message : "The request failed.");
        }
      }
    } finally {
      abortRef.current = null;
      setSending(false);
    }
  }

  return (
    <section aria-label="Chat" className="mt-8 flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <label htmlFor="chat-prompt" className="text-sm font-medium">
          Prompt
        </label>
        <textarea
          id="chat-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={7}
          placeholder="What do you want to ask?"
          className="w-full rounded-xl border border-zinc-300 bg-transparent p-3 font-mono text-sm dark:border-zinc-700"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Provider" htmlFor="chat-provider">
          <select
            id="chat-provider"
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
        </Field>
        <Field label="Model" htmlFor="chat-model">
          <select
            id="chat-model"
            value={model.id}
            onChange={(e) => setChosenId(e.target.value)}
            className="rounded-xl border border-zinc-300 bg-transparent p-2 text-sm dark:border-zinc-700"
          >
            {MODELS.filter((m) => m.provider === provider).map((m) => (
              <option key={m.id} value={m.id} className="text-black">
                {m.name} ({m.tier})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Expected reply (tokens)" htmlFor="chat-reply">
          <input
            id="chat-reply"
            type="number"
            min={0}
            step={50}
            value={replyTokens}
            onChange={(e) =>
              setReplyTokens(Math.max(0, Math.floor(Number(e.target.value) || 0)))
            }
            className="rounded-xl border border-zinc-300 bg-transparent p-2 text-sm dark:border-zinc-700"
          />
        </Field>
      </div>

      <div
        aria-live="polite"
        className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800"
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Before you send: about{" "}
          <strong>{estimate.inputTokens.toLocaleString()}</strong> prompt tokens
          and <strong>{replyTokens.toLocaleString()}</strong> reply tokens on{" "}
          {model.name} should cost about{" "}
          <strong className="text-zinc-900 dark:text-zinc-100">
            {formatUsd(estimate.cost.totalCost)}
          </strong>
          . This is an estimate.
        </p>
        {estimate.cheaper && (
          <p className="mt-3 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-800 dark:text-emerald-300">
            {estimate.cheaper.name} would do this for{" "}
            {formatUsd(
              calculateCost(estimate.cheaper, estimate.inputTokens, replyTokens).totalCost,
            )}
            .{" "}
            <button
              type="button"
              onClick={() => setChosenId(estimate.cheaper!.id)}
              className="font-semibold underline"
            >
              Switch
            </button>
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={send}
          disabled={!canSend}
          className="rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? "Sending..." : "Send"}
        </button>
        {sending && (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="rounded-full border border-zinc-300 px-5 py-2.5 text-sm font-medium dark:border-zinc-700"
          >
            Stop
          </button>
        )}
        {!hasKey && (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            No {PROVIDER_LABELS[model.provider]} key saved.{" "}
            <Link href="/settings" className="font-semibold underline">
              Add one in Settings
            </Link>
            .
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}

      {(reply || sending) && (
        <div className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
          <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Reply
          </h2>
          <p aria-live="polite" className="mt-2 whitespace-pre-wrap text-sm leading-6">
            {reply || "..."}
          </p>
          {finished && <FinishedSummary finished={finished} />}
        </div>
      )}
    </section>
  );
}

interface Finished {
  modelName: string;
  usage: Usage;
  cost: number;
  estimatedCost: number;
}

function FinishedSummary({ finished }: { finished: Finished }) {
  const { usage, cost, estimatedCost } = finished;
  const off = estimateError(estimatedCost, cost);
  return (
    <p className="mt-4 border-t border-zinc-200 pt-4 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
      {usage.estimated ? "The provider did not report usage, so this is an estimate: " : "Real usage: "}
      <strong>{usage.inputTokens.toLocaleString()}</strong> prompt tokens and{" "}
      <strong>{usage.outputTokens.toLocaleString()}</strong> reply tokens on {finished.modelName}, costing{" "}
      <strong className="text-zinc-900 dark:text-zinc-100">{formatUsd(cost)}</strong>
      {off !== null && !usage.estimated && (
        <> (estimated {formatUsd(estimatedCost)}, {off >= 0 ? "+" : ""}{off.toFixed(0)}%)</>
      )}
      .
    </p>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}
