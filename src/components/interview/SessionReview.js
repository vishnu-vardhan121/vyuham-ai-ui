"use client";

import Link from "next/link";
import { HiOutlineArrowLeft, HiOutlineArrowPath } from "react-icons/hi2";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return "—";
  }
}

function formatDuration(seconds = 0) {
  const total = Number(seconds) || 0;
  if (!total) return "0 min";
  return `${Math.max(1, Math.round(total / 60))} min`;
}

function statusBadge(status = "") {
  if (status === "not_completed")
    return { label: "Incomplete", cls: "bg-amber-500/20 text-amber-300" };
  if (status === "needs_major_improvement")
    return { label: "Needs work", cls: "bg-rose-500/20 text-rose-300" };
  return { label: "Reviewed", cls: "bg-[rgba(182,255,46,0.2)] text-[var(--lime)]" };
}

function InsightCard({ title, items, accent }) {
  return (
    <div className={`rounded-xl border p-4 ${accent}`}>
      <p className="text-sm font-bold text-[var(--text-main)]">{title}</p>
      <ul className="mt-2 space-y-1.5 text-xs leading-5 text-[var(--muted)]">
        {(items?.length ? items : ["Keep practicing with real examples."]).slice(0, 4).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export default function SessionReview({ session, fallback, onBack, onPracticeAgain }) {
  const data = session || fallback || {};
  const turns = data.turns || fallback?.turns || [];
  const review = data.review || data.review_payload || {};
  const badge = statusBadge(data.review_status || review.review_status);
  const topic = data.interview_topic || fallback?.interview_topic || "Interview";
  const summary =
    review.overall_review || data.review_summary || fallback?.review_summary || "Review ready.";

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-5 py-8 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--panel)] text-[var(--silver)] transition hover:text-[var(--lime)]"
          >
            <HiOutlineArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-[var(--text-main)]">Session review</h1>
            <p className="text-sm text-[var(--muted)]">
              {topic} · {formatDuration(data.duration_seconds)} ·{" "}
              {formatDate(data.finished_at || data.created_at)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onPracticeAgain}
          className="vy-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
        >
          <HiOutlineArrowPath className="h-4 w-4" />
          Practice again
        </button>
      </div>

      <section className="vy-card bg-gradient-to-br from-[var(--panel)] to-[rgba(182,255,46,0.08)] p-6">
        <span className={`inline-block rounded-lg px-3 py-1 text-xs font-bold ${badge.cls}`}>
          {badge.label}
        </span>
        <p className="mt-4 text-base font-medium leading-7 text-[var(--text-main)]">{summary}</p>
        <p className="mt-4 text-sm text-[var(--muted)]">
          Score {data.average_score ?? 0}% · {data.marks_gained ?? 0}/{data.total_marks ?? 0} marks ·{" "}
          {data.correct_answers ?? 0}/{data.asked_questions ?? turns.length} correct
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <InsightCard
          title="Strengths"
          items={review.strengths}
          accent="border-[var(--lime-border)] bg-[rgba(182,255,46,0.08)]"
        />
        <InsightCard
          title="Improve"
          items={review.areas_to_improve}
          accent="border-[var(--border)] bg-[rgba(0,0,0,0.25)]"
        />
        <InsightCard
          title="Communication"
          items={review.communication_notes}
          accent="border-[var(--lime-border)] bg-[rgba(77,124,15,0.2)]"
        />
        <InsightCard
          title="Gaps"
          items={review.technical_gaps || review.missed_topics}
          accent="border-[rgba(255,77,77,0.35)] bg-[var(--danger-soft)]"
        />
      </section>

      <section className="vy-card p-5">
        <h2 className="text-lg font-bold text-[var(--text-main)]">Transcript</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Questions and your answers. Tap a row to see the score note.
        </p>
        <div className="mt-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[rgba(0,0,0,0.2)]">
          {turns.length ? (
            turns.map((turn) => (
              <details
                key={turn.sequence}
                className="group px-4 py-3"
              >
                <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[var(--lime)]">Q{turn.sequence}</p>
                      <p className="mt-1 text-sm font-semibold text-[var(--text-main)]">
                        {turn.question}
                      </p>
                    </div>
                    {turn.answer ? (
                      <span className="shrink-0 rounded-lg bg-[rgba(182,255,46,0.15)] px-2 py-1 text-xs font-bold text-[var(--lime)]">
                        {turn.score ?? 0}%
                      </span>
                    ) : (
                      <span className="shrink-0 text-xs text-[var(--muted)]">No answer</span>
                    )}
                  </div>
                </summary>
                <div className="mt-3 border-t border-[var(--border)] pt-3">
                  {turn.answer ? (
                    <p className="text-sm leading-6 text-[var(--muted)]">
                      <span className="font-bold text-[var(--acid)]">You: </span>
                      {turn.answer}
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--muted)]">No answer recorded.</p>
                  )}
                  {turn.feedback ? (
                    <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{turn.feedback}</p>
                  ) : null}
                </div>
              </details>
            ))
          ) : (
            <p className="px-4 py-6 text-sm text-[var(--muted)]">No turns saved.</p>
          )}
        </div>
      </section>

      <Link href="/dashboard" className="vy-link text-sm font-bold">
        ← Dashboard
      </Link>
    </div>
  );
}
