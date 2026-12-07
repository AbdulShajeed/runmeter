import type { Metadata } from "next";
import { KeySettings } from "@/components/key-settings";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Settings | Runmeter",
  description: "Add or remove the API keys Runmeter uses to send your prompts.",
};

export default function SettingsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">API keys</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Runmeter is bring-your-own-key. Keys are saved in this browser only
          (localStorage), one per provider, and shown masked. They are sent to
          the provider with each request and never stored on a server. Clearing
          your browser data removes them.
        </p>
        <KeySettings />
      </main>
    </div>
  );
}
