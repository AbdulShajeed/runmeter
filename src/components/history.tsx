"use client";

import Link from "next/link";
import { useMemo } from "react";
import { formatUsd } from "@/lib/cost/calculate";
import { useRunLog } from "@/lib/runlog/browser";
import { entriesSince, startOfMonth, summarize, type Totals } from "@/lib/runlog/totals";

export function History() {
  const { entries, clear } = useRunLog();
  const allTime = useMemo(() => summarize(entries), [entries]);
  // The clock is only read once there are entries, which is never during prerendering.
  const thisMonth = useMemo(
    () => summarize(entries.length ? entriesSince(entries, startOfMonth(new Date())) : []),
    [entries],
  );

  if (entries.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
        <p className="font-medium">No sends yet.</p>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Every prompt you send from the chat is saved here with its model,
          tokens and cost.
        </p>
        <Link href="/chat" className="mt-4 inline-block text-sm font-semibold underline">
          Go to Chat
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <TotalsCard title="This month" totals={thisMonth} />
        <TotalsCard title="All time" totals={allTime} />
      </div>

      {allTime.byModel.length > 0 && (
        <section aria-labelledby="by-model">
          <h2 id="by-model" className="text-lg font-semibold">
            By model
          </h2>
          <table className="mt-3 w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="py-2 font-medium">Model</th>
                <th className="py-2 text-right font-medium">Sends</th>
                <th className="py-2 text-right font-medium">Cost</th>
              </tr>
            </thead>
            <tbody>
              {allTime.byModel.map((m) => (
                <tr key={m.modelId} className="border-t border-zinc-200 dark:border-zinc-800">
                  <td className="py-2">{m.modelName}</td>
                  <td className="py-2 text-right">{m.runs}</td>
                  <td className="py-2 text-right">{formatUsd(m.costUsd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section aria-labelledby="recent">
        <div className="flex items-center justify-between">
          <h2 id="recent" className="text-lg font-semibold">
            Recent sends
          </h2>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Delete the whole run log from this browser?")) clear();
            }}
            className="text-sm font-medium text-red-600 underline"
          >
            Clear log
          </button>
        </div>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="py-2 font-medium">When</th>
              <th className="py-2 font-medium">Model</th>
              <th className="py-2 text-right font-medium">In</th>
              <th className="py-2 text-right font-medium">Out</th>
              <th className="py-2 text-right font-medium">Cost</th>
            </tr>
          </thead>
          <tbody>
            {entries.slice(0, 50).map((e) => (
              <tr key={e.id} className="border-t border-zinc-200 dark:border-zinc-800">
                <td className="py-2 whitespace-nowrap">
                  <time dateTime={e.at}>{new Date(e.at).toLocaleString()}</time>
                </td>
                <td className="py-2">{e.modelName}</td>
                {e.status === "failed" ? (
                  <td colSpan={3} className="py-2 text-right text-red-600">
                    Failed
                  </td>
                ) : (
                  <>
                    <td className="py-2 text-right">{e.inputTokens.toLocaleString()}</td>
                    <td className="py-2 text-right">{e.outputTokens.toLocaleString()}</td>
                    <td className="py-2 text-right">
                      {formatUsd(e.costUsd)}
                      {e.estimated && (
                        <span title="The provider did not report usage, so this is an estimate"> ~</span>
                      )}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {entries.length > 50 && (
          <p className="mt-2 text-xs text-zinc-500">Showing the latest 50 of {entries.length} sends.</p>
        )}
      </section>
    </div>
  );
}

function TotalsCard({ title, totals }: { title: string; totals: Totals }) {
  return (
    <section
      aria-label={title}
      className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800"
    >
      <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500">{title}</h2>
      <p className="mt-2 text-3xl font-semibold">{formatUsd(totals.costUsd)}</p>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        {totals.runs} {totals.runs === 1 ? "send" : "sends"}
        {totals.failedRuns > 0 && ` (${totals.failedRuns} failed)`}
        {" · "}
        {totals.inputTokens.toLocaleString()} tokens in, {totals.outputTokens.toLocaleString()} out
      </p>
      {totals.estimatedRuns > 0 && (
        <p className="mt-1 text-xs text-zinc-500">
          {totals.estimatedRuns} of these used an estimate because the provider reported no usage.
        </p>
      )}
    </section>
  );
}
