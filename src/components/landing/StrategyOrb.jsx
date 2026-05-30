"use client";

const PHASE_LABELS = {
  hero: "Strategy core",
  strategy: "Mapping routes",
  problem: "Signal unstable",
  listening: "Listening",
  evaluation: "Scanning",
  transformation: "Transforming",
  modules: "Training routes",
  mock: "Live interview",
  review: "Review mode",
  progress: "Growth track",
  final: "Interview ready",
};

export default function StrategyOrb({ phase = "hero", size = "default" }) {
  const label = PHASE_LABELS[phase] || PHASE_LABELS.hero;
  const isListening = phase === "listening" || phase === "mock";
  const isScanner = phase === "evaluation" || phase === "transformation";
  const isDim = phase === "problem";
  const isReady = phase === "final" || phase === "progress";
  const isDanger = phase === "problem";
  const compact = size === "rail" || size === "backdrop";

  return (
    <div
      data-strategy-orb
      data-orb-phase={phase}
      data-orb-size={size}
      className={`relative flex items-center justify-center transition-all duration-700 ${
        compact ? "scale-[0.72] lg:scale-[0.82] xl:scale-[0.9]" : ""
      } ${isDim ? "opacity-70" : isReady ? "scale-105" : ""}`}
      aria-hidden
    >
      <span
        className={`vy-orb-halo absolute rounded-full bg-[radial-gradient(circle,rgba(182,255,46,0.2),transparent_62%)] blur-xl ${
          compact
            ? "h-[12rem] w-[12rem] md:h-[16rem] md:w-[16rem]"
            : "h-[20rem] w-[20rem] md:h-[28rem] md:w-[28rem]"
        }`}
      />
      {/* Outer rings */}
      <div
        className={`vy-orb-spin absolute rounded-full border border-[var(--lime-border)] ${
          isListening ? "h-56 w-56 md:h-72 md:w-72" : "h-48 w-48 md:h-64 md:w-64"
        }`}
      />
      <div
        className={`vy-orb-spin absolute rounded-full border border-[var(--lime-border)] opacity-50 ${
          isListening ? "h-64 w-64 md:h-80 md:w-80" : "h-56 w-56 md:h-72 md:w-72"
        }`}
        style={{ animationDirection: "reverse", animationDuration: "18s" }}
      />
      <div
        className={`vy-orb-spin absolute rounded-full border border-[rgba(255,255,255,0.16)] opacity-45 ${
          isListening ? "h-72 w-72 md:h-96 md:w-96" : "h-64 w-64 md:h-[21rem] md:w-[21rem]"
        }`}
        style={{ animationDuration: "30s" }}
      />

      {isListening ? (
        <>
          <span className="absolute h-40 w-40 rounded-full border border-[var(--lime-border)] opacity-40 animate-ping md:h-52 md:w-52" />
          <span
            className="absolute h-44 w-44 rounded-full border border-[var(--lime-border)] opacity-25 md:h-56 md:w-56"
            style={{ animationDelay: "0.5s" }}
          />
        </>
      ) : null}

      {isScanner ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="vy-scanner absolute left-[-20%] right-[-20%] top-1/2 -translate-y-1/2" />
        </div>
      ) : null}

      {/* Core orb */}
      <div
        className={`vy-orb-core relative z-10 rounded-full ${
          isReady ? "h-28 w-28 md:h-36 md:w-36" : "h-24 w-24 md:h-32 md:w-32"
        } ${isDanger ? "ring-2 ring-[rgba(255,77,77,0.5)]" : ""}`}
      />
      <span className="absolute z-20 h-2.5 w-2.5 rounded-full bg-white/85 blur-[1px]" />

      {/* Strategy nodes (strategy phase) */}
      {phase === "strategy" ? (
        <>
          {[0, 1, 2, 3].map((n) => (
            <span
              key={n}
              data-strategy-node
              className="absolute h-2 w-2 rounded-full bg-[var(--lime)] shadow-[0_0_12px_var(--lime-glow)]"
              style={{
                left: `${50 + 38 * Math.cos((n * Math.PI) / 2)}%`,
                top: `${50 + 38 * Math.sin((n * Math.PI) / 2)}%`,
                transform: "translate(-50%, -50%)",
              }}
            />
          ))}
        </>
      ) : null}
      {(phase === "evaluation" || phase === "review") ? (
        <>
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <span
              key={`sat-${n}`}
              className="absolute h-1.5 w-1.5 rounded-full bg-[var(--acid)] shadow-[0_0_10px_var(--lime-glow)]"
              style={{
                left: `${50 + 46 * Math.cos((n * Math.PI) / 3)}%`,
                top: `${50 + 46 * Math.sin((n * Math.PI) / 3)}%`,
                transform: "translate(-50%, -50%)",
              }}
            />
          ))}
        </>
      ) : null}

      <p className="absolute -bottom-10 left-1/2 w-max -translate-x-1/2 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
        {label}
      </p>
    </div>
  );
}
