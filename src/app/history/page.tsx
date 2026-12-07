import type { Metadata } from "next";
import { History } from "@/components/history";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "History | Runmeter",
  description: "Every prompt you sent, with its model, tokens and cost, plus totals.",
};

export default function HistoryPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">History</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Every send is saved in this browser with its model, token counts and
          cost. Prompts and replies are not saved.
        </p>
        <History />
      </main>
    </div>
  );
}
