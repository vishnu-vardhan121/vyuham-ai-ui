"use client";

export default function ModuleRouteCard({
  title,
  description,
  index,
  active = false,
}) {
  return (
    <article
      data-module-card
      data-module-index={index}
      className={`vy-glass relative w-full rounded-2xl p-5 transition-all duration-300 ${
        active ? "vy-glass-lime scale-[1.02]" : "opacity-90 hover:opacity-100"
      }`}
    >
      <span className="absolute -left-6 top-1/2 hidden h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-[var(--lime-border)] bg-[var(--graphite)] md:block" />
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-[var(--lime)]">0{index + 1}</span>
        <span className="vy-mono-caps">route node</span>
      </div>
      <h3 className="mt-2 text-base font-bold text-[var(--text-main)]">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{description}</p>
      {active ? (
        <span className="absolute right-4 top-4 h-2 w-2 rounded-full bg-[var(--lime)] shadow-[0_0_12px_var(--lime-glow)]" />
      ) : null}
    </article>
  );
}
