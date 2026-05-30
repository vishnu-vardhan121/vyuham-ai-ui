import { Suspense } from "react";
import AppShell from "@/components/layout/AppShell";
import LoginForm from "@/components/auth/LoginForm";

export const metadata = {
  title: "Sign in | Vyuham-ai",
};

export default function LoginPage() {
  return (
    <AppShell>
      <Suspense
        fallback={<p className="text-sm text-[var(--muted)]">Loading...</p>}
      >
        <LoginForm />
      </Suspense>
    </AppShell>
  );
}
