"use client";

export default function SkillBar({ label, value, className = "" }) {
  return (
    <div className={className} data-skill-bar={label} data-skill-bar-root>
      <div className="mb-1.5 flex justify-between text-xs font-semibold">
        <span className="text-[var(--silver)]">{label}</span>
        <span className="font-mono text-[var(--lime)]" data-skill-value={label}>
          {value}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[rgba(255,255,255,0.08)]">
        <div
          className="h-full origin-left rounded-full bg-[var(--lime)]"
          data-skill-fill={label}
          style={{ transform: "scaleX(0)" }}
        />
      </div>
    </div>
  );
}
