"use client";

import Link from "next/link";
import ScoreCard from "@/components/landing/ScoreCard";

const START_SCORES = [
  { label: "Clarity", value: 42 },
  { label: "Confidence", value: 38 },
  { label: "Structure", value: 45 },
  { label: "Interview Impact", value: 40 },
];

export default function HeroScene() {
  return (
    <section
      id="hero"
      data-scene="hero"
      data-phase="hero"
      className="vy-scene vy-scene-hero"
    >
      <div className="vy-scene-inner">
        <div className="vy-hero-grid">
          <div className="vy-copy-col">
            <p className="vy-scene-kicker">
              Command center <span>LIVE</span>
            </p>
            <p
              data-hero-badge
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--lime-border)] bg-[rgba(182,255,46,0.08)] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[var(--lime)] opacity-0"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lime)] shadow-[0_0_8px_var(--lime-glow)]" />
              Yudh Vyuham × Interview Strategy
            </p>

            <h1 className="vy-hero-title font-black tracking-tight text-[var(--text-main)]">
              <span className="vy-headline-mask block">
                <span data-hero-line className="vy-headline-line">
                  AI Interviewer &
                </span>
              </span>
              <span className="vy-headline-mask block">
                <span data-hero-line className="vy-headline-line text-[var(--lime)]">
                  Communication Trainer
                </span>
              </span>
            </h1>

            <p
              data-hero-sub
              className="vy-scene-body mt-5 max-w-lg text-[var(--muted)] opacity-0"
            >
              Practice smarter. Speak better. Get interview-ready with your personal
              AI strategy coach.
            </p>

            <div data-hero-cta className="mt-7 flex flex-wrap gap-3 opacity-0">
              <Link href="/signup" className="vy-btn-primary px-6 py-3 text-sm">
                Start Practicing
              </Link>
              <a href="#mock-preview" className="vy-btn-ghost px-6 py-3 text-sm">
                View Demo
              </a>
            </div>
            <p className="vy-mono-caps mt-5 max-w-md">
              Signal path: Nervous answer → AI strategy map → Real interview readiness.
            </p>
          </div>

          <div className="vy-hero-scores">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {START_SCORES.map((s, i) => (
                <ScoreCard
                  key={s.label}
                  label={s.label}
                  value={s.value}
                  dataScore={s.label}
                  className={`vy-float vy-float-delay-${i % 3} opacity-0`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
