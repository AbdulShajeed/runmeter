import Link from "next/link";

const LINKS = [
  { href: "/estimate", label: "Estimate" },
  { href: "/chat", label: "Chat" },
  { href: "/history", label: "History" },
  { href: "/settings", label: "Settings" },
];

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
      <Link href="/" className="text-lg font-semibold tracking-tight">
        Run<span className="text-emerald-500">meter</span>
      </Link>
      <nav aria-label="Main" className="flex gap-5 text-sm font-medium">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
