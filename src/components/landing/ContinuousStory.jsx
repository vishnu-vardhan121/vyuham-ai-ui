"use client";

import { useState } from "react";
import ModuleRouteCard from "@/components/landing/ModuleRouteCard";
import ReviewPreview from "@/components/landing/ReviewPreview";
import SkillBar from "@/components/landing/SkillBar";

const MODULES = [
  {
    title: "Self Introduction Trainer",
    description: "Build a confident 60-second introduction.",
  },
  {
    title: "HR Interview Trainer",
    description: "Practice common HR answers with AI feedback.",
  },
  {
    title: "Project Explanation Trainer",
    description: "Explain your project with clarity and ownership.",
  },
  {
    title: "Communication Trainer",
    description: "Improve fluency, grammar, and confidence.",
  },
  {
    title: "Full Mock Interview",
    description: "Simulate a complete interview experience.",
  },
];

const PROBLEM_TAGS = [
  "Low clarity",
  "Filler words",
  "Weak structure",
  "Nervous tone",
];

const PROGRESS = [
  { attempt: 1, score: 42 },
  { attempt: 2, score: 58 },
  { attempt: 3, score: 71 },
  { attempt: 4, score: 84 },
];

export default function ContinuousStory() {
  const [activeModule, setActiveModule] = useState(0);

  return (
    <div id="story" className="relative z-10">
      {/* Scene 2: Strategy */}
      <section
        data-scene="strategy"
        data-phase="strategy"
        className="vy-scene"
      >
        <div className="vy-scene-inner vy-scene-two-col">
          <div data-scene-content className="vy-copy-col opacity-0">
            <p className="vy-scene-kicker">
              Strategy scene <span>route synthesis</span>
            </p>
            <h2 className="vy-scene-title font-black leading-tight text-[var(--text-main)]">
              Every interview needs a strategy.
              <span className="mt-2 block text-[var(--lime)]">
                Vyuham-ai helps you build yours.
              </span>
            </h2>
            <p className="vy-scene-body mt-4 text-[var(--muted)]">
              Connected decision paths, route planning, and AI-guided preparation —
              not guesswork.
            </p>
          </div>
          <div
            data-strategy-map
            className="vy-glass relative mx-auto aspect-[5/3] w-full max-w-md rounded-3xl p-5 opacity-0 md:p-6 lg:mx-0 lg:max-w-none"
          >
            <svg className="h-full w-full" viewBox="0 0 320 200" fill="none">
              <path
                data-broken-path
                d="M40 160 L120 80 L200 140 L280 60"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              <path
                data-clean-path
                d="M40 160 L120 80 L200 140 L280 60"
                className="vy-route-path"
                strokeDasharray="400"
                strokeDashoffset="400"
              />
              {[
                [40, 160],
                [120, 80],
                [200, 140],
                [280, 60],
              ].map(([x, y], i) => (
                <circle
                  key={i}
                  data-map-node
                  cx={x}
                  cy={y}
                  r="6"
                  fill="var(--lime)"
                  opacity="0.3"
                />
              ))}
            </svg>
          </div>
        </div>
      </section>

      {/* Scene 3: Problem */}
      <section data-scene="problem" data-phase="problem" className="vy-scene">
        <div className="vy-scene-inner vy-scene-two-col">
          <div data-scene-content className="vy-copy-col opacity-0">
            <h2 className="vy-scene-title font-black text-[var(--text-main)]">
              You know the answers.
              <span className="mt-2 block text-[var(--muted)]">
                But interviews need clarity, confidence, and structure.
              </span>
            </h2>
          </div>
          <div className="space-y-4">
            <div
              data-transcript-weak
              className="vy-glass vy-glass-danger rounded-2xl p-5 opacity-0"
            >
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--muted)]">
                Weak answer
              </p>
              <p className="mt-3 text-sm italic leading-relaxed text-[var(--silver)]">
                &ldquo;I actually... basically... I worked on one project and used
                React and backend also...&rdquo;
              </p>
              <div className="mt-4 flex h-8 items-end gap-1" data-wave-shaky>
                {[3, 5, 2, 6, 3, 4, 2, 5].map((h, i) => (
                  <span
                    key={i}
                    className="vy-wave-bar vy-wave-bar--danger"
                    style={{
                      height: `${h * 4}px`,
                      animationDelay: `${i * 0.08}s`,
                    }}
                  />
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {PROBLEM_TAGS.map((tag) => (
                <span key={tag} data-problem-tag className="vy-tag vy-tag-danger opacity-0">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Scene 4: Listening */}
      <section
        data-scene="listening"
        data-phase="listening"
        className="vy-scene"
        data-pin-section
      >
        <div className="vy-scene-inner">
          <div data-scene-content className="vy-copy-col mb-8 opacity-0">
            <p className="vy-scene-kicker">
              Listening scene <span>context capture</span>
            </p>
            <h2 className="vy-scene-title font-black text-[var(--text-main)]">
              Vyuham-ai listens like a real interviewer.
            </h2>
          </div>
          <div
            data-listening-panel
            className="vy-glass vy-glass-lime mx-auto max-w-2xl rounded-3xl p-6 opacity-0 md:p-8"
          >
            <div className="flex flex-wrap gap-2">
              {["Voice detected", "Context captured", "Question flow active"].map(
                (chip) => (
                  <span
                    key={chip}
                    data-status-chip
                    className="vy-tag border-[var(--lime-border)] text-[var(--lime)] opacity-0"
                  >
                    {chip}
                  </span>
                ),
              )}
            </div>
            <div className="mt-6 flex h-12 items-end justify-center gap-1">
              {[2, 4, 6, 8, 5, 7, 4, 6, 3, 5, 7, 4].map((h, i) => (
                <span
                  key={i}
                  data-wave-active
                  className="vy-wave-bar"
                  style={{ height: `${h * 5}px`, animationDelay: `${i * 0.06}s` }}
                />
              ))}
            </div>
            <p
              data-typing-transcript
              className="mt-6 min-h-[4rem] font-mono text-sm leading-relaxed text-[var(--silver)]"
            />
          </div>
        </div>
      </section>

      {/* Scene 5: Evaluation */}
      <section
        data-scene="evaluation"
        data-phase="evaluation"
        className="vy-scene"
      >
        <div className="vy-scene-inner vy-scene-two-col">
          <div data-scene-content className="vy-copy-col opacity-0">
            <p className="vy-scene-kicker">
              Evaluation scene <span>signal scoring</span>
            </p>
            <h2 className="vy-scene-title font-black text-[var(--text-main)]">
              Then it evaluates what really matters.
            </h2>
            <div className="relative mt-6 vy-glass rounded-2xl p-4">
              <div className="vy-scanner absolute left-0 right-0 top-1/2" data-eval-scanner />
              <p className="text-sm text-[var(--muted)]">
                Scanning answer for clarity, structure, and interview impact...
              </p>
            </div>
          </div>
          <div data-skill-grid className="space-y-3 opacity-0">
            {[
              "Clarity",
              "Fluency",
              "Grammar",
              "Confidence",
              "Structure",
              "Interview Impact",
            ].map((label) => (
              <SkillBar key={label} label={label} value={0} />
            ))}
          </div>
        </div>
      </section>

      {/* Scene 6: Transformation */}
      <section
        data-scene="transformation"
        data-phase="transformation"
        className="vy-scene"
        data-pin-section
      >
        <div className="vy-scene-inner">
          <h2
            data-scene-content
            className="vy-scene-title mb-8 text-center font-black text-[var(--text-main)] opacity-0 md:mb-10"
          >
            From nervous answer to{" "}
            <span className="text-[var(--lime)]">interview-ready</span> response.
          </h2>

          <div className="grid gap-6 lg:grid-cols-2">
            <div data-before-card className="vy-glass rounded-2xl p-5 opacity-0">
              <p className="text-xs font-bold uppercase text-[var(--muted)]">
                Unclear Answer
              </p>
              <p className="mt-3 text-sm text-[var(--silver)]">
                &ldquo;I did project using React and backend also...&rdquo;
              </p>
            </div>
            <div
              data-after-card
              className="vy-glass vy-glass-lime rounded-2xl p-5 opacity-0"
            >
              <p className="text-xs font-bold uppercase text-[var(--lime)]">
                Interview-ready Answer
              </p>
              <p className="mt-3 text-sm text-[var(--text-main)]">
                &ldquo;I built a React-based dashboard with backend APIs to track
                student progress, manage sessions, and improve mentor visibility.&rdquo;
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: "Clarity", from: 42, to: 86 },
              { label: "Confidence", from: 38, to: 81 },
              { label: "Structure", from: 45, to: 88 },
              { label: "Impact", from: 40, to: 84 },
            ].map((s) => (
              <div
                key={s.label}
                data-transform-score
                className="vy-glass vy-glass-lime rounded-xl px-3 py-3 text-center opacity-0"
              >
                <p className="text-[10px] uppercase text-[var(--muted)]">{s.label}</p>
                <p className="mt-1 font-mono text-sm font-bold text-[var(--text-main)]">
                  <span>{s.from}</span>
                  <span className="text-[var(--lime)]"> → </span>
                  <span data-count-from={s.from} data-count-target={s.to}>
                    {s.from}
                  </span>
                </p>
              </div>
            ))}
          </div>

          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              data-fragment
              className="pointer-events-none absolute hidden h-2 w-2 rounded bg-[var(--lime)] lg:block"
              style={{ left: `${30 + i * 8}%`, top: "50%" }}
            />
          ))}
        </div>
      </section>

      {/* Scene 7: Modules */}
      <section
        id="modules"
        data-scene="modules"
        data-phase="modules"
        className="vy-scene"
      >
        <div className="vy-scene-inner">
          <div className="mx-auto mb-8 max-w-2xl text-center md:mb-10">
            <p className="vy-scene-kicker vy-scene-kicker--center">
              Modules scene <span>training routes</span>
            </p>
            <h2
              data-scene-content
              className="vy-scene-title font-black text-[var(--text-main)] opacity-0"
            >
              Choose your interview strategy.
            </h2>
          </div>
          <div className="vy-module-track mx-auto flex w-full max-w-md flex-col gap-3 md:gap-4">
            {MODULES.map((m, i) => (
              <div
                key={m.title}
                onMouseEnter={() => setActiveModule(i)}
                onFocus={() => setActiveModule(i)}
              >
                <ModuleRouteCard
                  title={m.title}
                  description={m.description}
                  index={i}
                  active={activeModule === i}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Scene 8: Mock preview */}
      <section
        id="mock-preview"
        data-scene="mock"
        data-phase="mock"
        className="vy-scene"
      >
        <div className="vy-scene-inner vy-scene-two-col">
          <div data-scene-content className="vy-copy-col opacity-0">
            <p className="vy-scene-kicker">
              Mock scene <span>simulated interview</span>
            </p>
            <h2 className="vy-scene-title font-black text-[var(--text-main)]">
              Practice with an AI interviewer before the real one.
            </h2>
          </div>
          <div data-mock-panel className="vy-glass rounded-3xl p-6 opacity-0 md:p-8">
            <div className="vy-glass-lime rounded-2xl border border-[var(--lime-border)] p-4">
              <p className="text-xs font-bold uppercase text-[var(--lime)]">
                AI Question
              </p>
              <p className="mt-2 text-lg font-bold text-[var(--text-main)]">
                Tell me about yourself.
              </p>
            </div>
            <div className="mt-4 flex h-10 items-end justify-center gap-1">
              {[3, 5, 7, 4, 6, 8, 5, 6].map((h, i) => (
                <span
                  key={i}
                  className="vy-wave-bar"
                  style={{ height: `${h * 4}px` }}
                />
              ))}
            </div>
            <p
              data-mock-transcript
              className="mt-4 min-h-[3rem] text-sm text-[var(--silver)]"
            />
            <div className="mt-4 flex flex-wrap gap-2">
              {["Listening...", "Saving answer...", "Next question ready"].map(
                (s) => (
                  <span key={s} data-mock-chip className="vy-tag opacity-0">
                    {s}
                  </span>
                ),
              )}
            </div>
            <p className="mt-4 font-mono text-sm text-[var(--lime)]">
              Turn <span data-turn-counter>1</span> / 5
            </p>
          </div>
        </div>
      </section>

      {/* Scene 9: Review */}
      <section
        id="review"
        data-scene="review"
        data-phase="review"
        className="vy-scene"
      >
        <div className="vy-scene-inner vy-scene-two-col">
          <div data-scene-content className="vy-copy-col opacity-0">
            <p className="vy-scene-kicker">
              Review scene <span>actionable feedback</span>
            </p>
            <h2 className="vy-scene-title font-black text-[var(--text-main)]">
              Get feedback you can actually use.
            </h2>
          </div>
          <ReviewPreview />
        </div>
      </section>

      {/* Scene 10: Progress */}
      <section data-scene="progress" data-phase="progress" className="vy-scene">
        <div className="vy-scene-inner vy-scene-stack">
          <p className="vy-scene-kicker vy-scene-kicker--center">
            Growth scene <span>score evolution</span>
          </p>
          <h2
            data-scene-content
            className="vy-scene-title mb-10 font-black text-[var(--text-main)] opacity-0 md:mb-12"
          >
            Every practice makes your next answer stronger.
          </h2>
          <div className="relative w-full max-w-lg">
            <svg
              viewBox="0 0 400 120"
              className="h-32 w-full"
              data-progress-chart
            >
              <polyline
                data-progress-line
                fill="none"
                stroke="var(--lime)"
                strokeWidth="3"
                points="20,90 110,70 200,48 290,28"
                strokeDasharray="500"
                strokeDashoffset="500"
              />
              {PROGRESS.map((p, i) => (
                <g key={p.attempt}>
                  <circle
                    data-progress-dot
                    cx={20 + i * 90}
                    cy={[90, 70, 48, 28][i]}
                    r="8"
                    fill="var(--graphite-soft)"
                    stroke="var(--border)"
                    strokeWidth="2"
                  />
                  <text
                    x={20 + i * 90}
                    y={[90, 70, 48, 28][i] - 16}
                    textAnchor="middle"
                    fill="var(--muted)"
                    fontSize="11"
                  >
                    {p.score}
                  </text>
                </g>
              ))}
            </svg>
            <div className="mt-6 flex justify-between text-xs text-[var(--muted)]">
              {PROGRESS.map((p) => (
                <span key={p.attempt}>Attempt {p.attempt}</span>
              ))}
            </div>
            <p
              data-interview-ready
              className="mt-8 inline-block rounded-full border border-[var(--lime-border)] bg-[rgba(182,255,46,0.1)] px-6 py-2 text-sm font-bold text-[var(--lime)] opacity-0"
            >
              Interview Ready
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
