"use client";

export default function StrategyBackground({ pathRef }) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden
    >
      <div className="absolute inset-0 bg-gradient-to-b from-[var(--black)] via-[var(--graphite)] to-[var(--black)]" />
      <div className="vy-grid-bg absolute inset-0 opacity-75" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(182,255,46,0.06),transparent_50%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(3,3,3,0.55)_30%,rgba(3,3,3,0.9)_90%)]" />

      {/* Floating nodes */}
      {[...Array(24)].map((_, i) => (
        <span
          key={i}
          className="absolute h-[3px] w-[3px] rounded-full bg-[var(--lime)] opacity-40"
          style={{
            left: `${4 + (i * 5.2) % 90}%`,
            top: `${8 + (i * 8.1) % 84}%`,
          }}
          data-bg-node
        />
      ))}

      {/* Central route path */}
      <svg
        className="absolute left-1/2 top-0 h-full w-[min(100%,460px)] -translate-x-1/2 opacity-95"
        viewBox="0 0 400 3200"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <linearGradient id="vyRouteMainGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d7ff5f" />
            <stop offset="35%" stopColor="#b6ff2e" />
            <stop offset="70%" stopColor="#a3e635" />
            <stop offset="100%" stopColor="#7aa11d" />
          </linearGradient>
          <linearGradient id="vyRouteGlowGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(215,255,95,0.04)" />
            <stop offset="45%" stopColor="rgba(182,255,46,0.3)" />
            <stop offset="100%" stopColor="rgba(182,255,46,0.06)" />
          </linearGradient>
        </defs>
        <path
          className="vy-route-path-glow"
          d="M200 40 C 120 280, 280 520, 200 760 S 80 1200, 200 1440 S 320 1880, 200 2120 S 100 2560, 200 2800 L 200 3160"
        />
        <path
          className="vy-route-path-mid"
          d="M200 40 C 120 280, 280 520, 200 760 S 80 1200, 200 1440 S 320 1880, 200 2120 S 100 2560, 200 2800 L 200 3160"
        />
        <path
          className="vy-route-path-dots"
          d="M200 40 C 120 280, 280 520, 200 760 S 80 1200, 200 1440 S 320 1880, 200 2120 S 100 2560, 200 2800 L 200 3160"
        />
        <path
          ref={pathRef}
          className="vy-route-path"
          data-route-path
          d="M200 40 C 120 280, 280 520, 200 760 S 80 1200, 200 1440 S 320 1880, 200 2120 S 100 2560, 200 2800 L 200 3160"
        />
        {[280, 760, 1440, 2120, 2800].map((y) => (
          <circle
            key={y}
            cx="200"
            cy={y}
            r="5"
            fill="var(--lime)"
            opacity="0.55"
          />
        ))}
      </svg>

      {/* Scanner sweep */}
      <div
        data-scanner-line
        className="vy-scanner absolute left-0 right-0 top-[18%] opacity-0"
      />
      <div className="vy-scanner-thin absolute left-0 right-0 top-[53%]" />

      {/* Subtle noise */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}
