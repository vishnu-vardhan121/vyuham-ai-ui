import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-indigo-50">
      <div
        className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-cyan-200/30 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-16 bottom-0 h-64 w-64 rounded-full bg-indigo-200/40 blur-3xl"
        aria-hidden
      />
      <div className="relative mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <p className="inline-flex items-center rounded-full bg-indigo-50 px-4 py-1.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-100">
          Built for students & freshers
        </p>
        <h1 className="mt-6 max-w-2xl text-4xl font-black leading-tight tracking-tight text-[var(--vy-ink)] md:text-5xl">
          Speak better.{" "}
          <span className="bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent">
            Interview ready.
          </span>
        </h1>
        <p className="mt-5 max-w-xl text-lg font-medium leading-8 text-[var(--vy-muted)]">
          Vyuham-ai is your own voice interview coach — live AI practice, transcripts,
          and feedback tailored to the role you want.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="#get-started"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
          >
            Get started
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-[var(--vy-border)] bg-white px-6 text-sm font-bold text-[var(--vy-ink)] transition hover:border-indigo-200 hover:text-indigo-600"
          >
            How it works
          </a>
        </div>
      </div>
    </section>
  );
}
