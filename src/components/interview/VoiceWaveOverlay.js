"use client";

export default function VoiceWaveOverlay({
  active = false,
  label = "Listening",
  className = "",
  variant = "vy",
}) {
  const barCount = 7;
  const barClass =
    variant === "vy"
      ? active
        ? "bg-[var(--lime)] voice-bar-active"
        : "bg-[var(--lime)]/50 voice-bar-idle"
      : active
        ? "bg-[var(--lime)] voice-bar-active"
        : "bg-[var(--lime)]/40 voice-bar-idle";

  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/50 ${className}`}
      aria-hidden
    >
      <div className="flex h-16 items-end justify-center gap-1.5">
        {Array.from({ length: barCount }).map((_, index) => (
          <span
            key={index}
            className={`w-1.5 rounded-full ${barClass}`}
            style={{ animationDelay: `${index * 0.08}s` }}
          />
        ))}
      </div>
      <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--muted)]">
        {active ? label : "Ready"}
      </p>
    </div>
  );
}
