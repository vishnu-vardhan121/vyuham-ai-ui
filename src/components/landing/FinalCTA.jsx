"use client";

import Link from "next/link";

export default function FinalCTA() {
  return (
    <section
      id="cta"
      data-scene="final"
      data-phase="final"
      className="vy-scene vy-scene-final"
    >
      <div className="vy-scene-inner vy-scene-stack relative">
        <div className="vy-final-halo" />
        <div data-final-content className="mx-auto max-w-2xl opacity-0">
          <p className="vy-scene-kicker vy-scene-kicker--center">
            Final state <span>interview ready</span>
          </p>
          <p className="font-mono text-sm uppercase tracking-[0.25em] text-[var(--lime)]">
            Overall score 84+
          </p>
          <h2 className="vy-scene-title mt-4 font-black leading-tight text-[var(--text-main)]">
            Build your interview Vyuham with AI.
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-base text-[var(--muted)]">
            Train with AI. Improve your answers. Walk into interviews with confidence.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/signup"
              data-final-primary
              className="vy-btn-primary px-8 py-3.5 text-base shadow-[0_0_40px_var(--lime-glow)]"
            >
              Start Practicing
            </Link>
            <a
              href="#mock-preview"
              data-final-secondary
              className="vy-btn-ghost px-8 py-3.5 text-base"
            >
              View Demo
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
