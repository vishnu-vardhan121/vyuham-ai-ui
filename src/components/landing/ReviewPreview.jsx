"use client";

import SkillBar from "@/components/landing/SkillBar";

const SKILLS = [
  { label: "Clarity", value: 86 },
  { label: "Fluency", value: 78 },
  { label: "Grammar", value: 88 },
  { label: "Confidence", value: 81 },
  { label: "Structure", value: 84 },
];

const FEEDBACK = [
  "You explained your role more clearly.",
  "Reduce filler words.",
  "Add stronger structure to your answer.",
  "Practice project explanation next.",
];

export default function ReviewPreview() {
  return (
    <div
      data-review-panel
      className="vy-glass vy-glass-lime w-full max-w-lg rounded-3xl p-6 md:p-8"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="relative mx-auto h-32 w-32 shrink-0 sm:mx-0">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="8"
            />
            <circle
              data-review-ring
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="var(--lime)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray="326.7"
              strokeDashoffset="326.7"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              data-review-overall
              className="font-mono text-3xl font-black text-[var(--lime)]"
            >
              0
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--muted)]">
              Overall
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-3">
          {SKILLS.map((s) => (
            <SkillBar key={s.label} label={s.label} value={s.value} />
          ))}
        </div>
      </div>

      <ul className="mt-6 space-y-2 border-t border-[var(--border)] pt-6">
        {FEEDBACK.map((note, i) => (
          <li
            key={note}
            data-feedback-note
            className="flex gap-2 text-sm text-[var(--silver)] opacity-0"
          >
            <span className="text-[var(--lime)]">→</span>
            {note}
          </li>
        ))}
      </ul>
    </div>
  );
}
