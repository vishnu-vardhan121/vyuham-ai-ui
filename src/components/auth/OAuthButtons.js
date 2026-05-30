"use client";

import { getGithubLoginUrl, getGoogleLoginUrl } from "@/lib/oauth";

export default function OAuthButtons() {
  return (
    <div className="space-y-3">
      <div className="relative py-2">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-[var(--border)]" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-[var(--graphite-soft)] px-3 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Or continue with
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          window.location.href = getGoogleLoginUrl();
        }}
        className="vy-btn-ghost h-11 w-full text-sm"
      >
        Continue with Google
      </button>

      <button
        type="button"
        onClick={() => {
          window.location.href = getGithubLoginUrl();
        }}
        className="vy-btn-ghost h-11 w-full text-sm"
      >
        Continue with GitHub
      </button>
    </div>
  );
}
