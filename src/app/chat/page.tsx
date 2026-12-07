import type { Metadata } from "next";
import { Chat } from "@/components/chat";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Chat | Runmeter",
  description: "Send a prompt with your own key, see the cost estimate first and watch the reply stream in.",
};

export default function ChatPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">Chat</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Write a prompt, pick a model and check the estimated cost. When you
          press Send, the prompt goes to the provider with your own key and the
          reply streams in below.
        </p>
        <Chat />
      </main>
    </div>
  );
}
