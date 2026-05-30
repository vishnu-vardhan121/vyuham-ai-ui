import { Suspense } from "react";
import AppShell from "@/components/layout/AppShell";
import AuthCallbackContent from "@/components/auth/AuthCallbackContent";

export const metadata = {
  title: "Signing in | Vyuham-ai",
};

export default function AuthCallbackPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <p className="text-sm font-semibold text-[var(--muted)]">Completing sign-in...</p>
        }
      >
        <AuthCallbackContent />
      </Suspense>
    </AppShell>
  );
}
