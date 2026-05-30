"use client";

export default function ScoreCard({
  label,
  value,
  suffix = "",
  className = "",
  dataScore = "",
}) {
  return (
    <div
      className={`vy-glass vy-score-card rounded-2xl px-4 py-3 ${className}`}
      data-score-card={dataScore || label}
    >
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--muted)]">
          {label}
        </p>
        <span className="vy-mono-caps">AI telemetry</span>
      </div>
      <p className="mt-1 font-mono text-2xl font-bold text-[var(--text-main)]">
        <span data-score-value={dataScore || label}>{value}</span>
        {suffix}
      </p>
    </div>
  );
}
