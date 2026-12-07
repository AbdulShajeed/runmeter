import Link from "next/link";

const problems = [
  {
    title: "Prices are per million tokens",
    body: "Providers quote dollars per million tokens, but you write prompts in words. It is hard to feel what a long prompt actually costs.",
  },
  {
    title: "Output costs more than input",
    body: "Replies are usually priced several times higher than the prompt that triggers them, so a chatty answer can dominate the bill.",
  },
  {
    title: "Small tasks use big models",
    body: "Renaming a variable or fixing a typo does not need the most expensive model, yet that is often the default.",
  },
];

const steps = [
  {
    n: "1",
    title: "Paste your prompt",
    body: "Drop in the text you are about to send. Runmeter estimates how many tokens it will use, right in your browser.",
  },
  {
    n: "2",
    title: "Pick a model and a reply size",
    body: "Choose from current OpenAI, Anthropic and Google models and say how long you expect the answer to be.",
  },
  {
    n: "3",
    title: "See the cost before you send",
    body: "Get the input cost, the expected output cost and the total, plus a cheaper model suggestion for light tasks.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <span className="text-lg font-semibold tracking-tight">
          Run<span className="text-emerald-500">meter</span>
        </span>
        <Link
          href="/estimate"
          className="rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Open estimator
        </Link>
      </header>

      <main id="main-content" className="flex-1">
        <section className="mx-auto max-w-3xl px-6 pb-20 pt-16 text-center sm:pt-24">
          <p className="mb-4 inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Bring your own key. Saved in your browser, never stored on a server.
          </p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
            See what a prompt will cost before you send it.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            Runmeter is a small workbench for people who pay for AI by the
            token. Estimate the tokens, compare models and let light tasks
            default to a cheaper one.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/estimate"
              className="rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
            >
              Estimate a prompt
            </Link>
            <a
              href="#how-it-works"
              className="rounded-full px-6 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              How it works
            </a>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 py-16">
          <h2 className="text-center text-2xl font-semibold tracking-tight">
            Why a meter
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {problems.map((p) => (
              <div
                key={p.title}
                className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800"
              >
                <h3 className="font-semibold">{p.title}</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                  {p.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-5xl px-6 py-16">
          <h2 className="text-center text-2xl font-semibold tracking-tight">
            How it works
          </h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="flex flex-col gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
                  {s.n}
                </span>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                  {s.body}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-zinc-200 py-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
        Runmeter estimates are approximate. Always check your provider&apos;s
        billing page for exact charges.
      </footer>
    </div>
  );
}
