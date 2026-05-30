"use client";

import VoiceWaveOverlay from "@/components/interview/VoiceWaveOverlay";

/**
 * Vyuham AI interviewer — abstract orb + waves (no stock video/images).
 */
export default function InterviewerVisual({
  isSpeaking = false,
  isListening = false,
  isConnecting = false,
  label = "AI Coach",
}) {
  const active = isSpeaking || isListening;

  return (
    <div className="relative h-full min-h-[280px] w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[var(--graphite)] via-[var(--graphite-soft)] to-[var(--black)]">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(circle at 30% 20%, rgba(182,255,46,0.25), transparent 45%), radial-gradient(circle at 70% 80%, rgba(77,124,15,0.35), transparent 40%)",
        }}
      />

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative flex h-36 w-36 items-center justify-center">
          <div
            className={`vy-ring absolute h-full w-full rounded-full border border-dashed ${
              active ? "border-[var(--lime-border)]" : "border-[var(--border)]"
            }`}
          />
          <div
            className={`vy-orb h-24 w-24 rounded-full bg-gradient-to-br from-[var(--green-deep)] to-[var(--lime)] shadow-[0_0_48px_var(--lime-glow)] ${
              isSpeaking ? "scale-105 shadow-[0_0_64px_var(--lime-glow)]" : ""
            } transition-transform duration-300`}
          />
          <span className="absolute text-2xl font-black tracking-tight text-[var(--black)]">
            V
          </span>
        </div>
      </div>

      {(isConnecting || !isSpeaking) && (
        <VoiceWaveOverlay
          active={isListening && !isConnecting}
          label={isConnecting ? "Connecting" : isListening ? "Listening" : "Ready"}
          variant="vy"
        />
      )}

      <div className="absolute left-4 top-4 z-10 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-3 py-2 backdrop-blur-md">
        <p className="text-xs font-bold text-[var(--text-main)]">{label}</p>
        <p className="text-[10px] font-medium text-[var(--muted)]">Voice interview</p>
      </div>

      <div className="absolute bottom-4 right-4 z-10 rounded-full border border-[var(--border)] bg-black/40 px-3 py-1.5 text-[11px] font-bold text-[var(--silver)] backdrop-blur">
        {isSpeaking ? "Speaking" : isListening ? "Listening" : isConnecting ? "Connecting" : "Idle"}
      </div>
    </div>
  );
}
