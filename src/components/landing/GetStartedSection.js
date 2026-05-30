import Link from "next/link";

export default function GetStartedSection() {
  return (
    <section
      id="get-started"
      className="scroll-mt-20 bg-[#0f172a] py-20 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 text-center md:px-8">
        <h2 className="text-3xl font-black text-white md:text-4xl">
          Ready to practice?
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-base font-medium leading-7 text-slate-400">
          Create an account and start your first session. Dashboard and live
          practice are coming next.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signup"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-indigo-600 px-8 text-sm font-bold text-white shadow-lg shadow-indigo-900/30 transition hover:bg-indigo-700"
          >
            Create free account
          </Link>
          <Link
            href="/login"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-600 px-8 text-sm font-bold text-white transition hover:border-cyan-400 hover:text-cyan-400"
          >
            Sign in
          </Link>
        </div>
      </div>
    </section>
  );
}
