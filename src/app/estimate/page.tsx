import type { Metadata } from "next";
import { Estimator } from "@/components/estimator";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Estimate a prompt | Runmeter",
  description: "Paste a prompt, pick a model and see the tokens and cost live.",
};

export default function EstimatePage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">
          Estimate a prompt
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Paste what you plan to send. Everything is calculated in your browser
          and nothing is uploaded.
        </p>
        <Estimator />
      </main>
    </div>
  );
}
