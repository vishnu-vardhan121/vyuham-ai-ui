"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "@/components/brand/Logo";
import OAuthButtons from "@/components/auth/OAuthButtons";
import { getApiErrorMessage } from "@/lib/api/errors";
import { setLoggingOut } from "@/lib/auth/token";
import { getOAuthErrorMessage } from "@/lib/oauth";
import { useLoginMutation } from "@/store/api/authApi";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthErrorCode = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [login, { isLoading, error }] = useLoginMutation();

  useEffect(() => {
    setLoggingOut(false);
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      await login({ email, password }).unwrap();
      router.push("/dashboard");
    } catch {
      // error shown from RTK mutation state
    }
  }

  const errorMessage = error
    ? getApiErrorMessage(error)
    : oauthErrorCode
      ? getOAuthErrorMessage(oauthErrorCode)
      : "";

  return (
    <form onSubmit={handleSubmit} className="vy-card w-full max-w-md space-y-5 p-6 md:p-8">
      <div className="flex justify-center pb-1">
        <Logo size="lg" asLink={false} priority />
      </div>
      <div>
        <h1 className="text-2xl font-black text-[var(--text-main)]">Sign in</h1>
        <p className="mt-2 text-sm font-medium text-[var(--muted)]">
          Use your Vyuham-ai account to continue.
        </p>
      </div>

      {errorMessage ? <p className="vy-alert-error">{errorMessage}</p> : null}

      <label className="block">
        <span className="vy-label">Email</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="vy-input mt-2"
          placeholder="you@example.com"
        />
      </label>

      <label className="block">
        <span className="vy-label">Password</span>
        <input
          type="password"
          required
          minLength={8}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="vy-input mt-2"
          placeholder="Min 8 characters"
        />
      </label>

      <button type="submit" disabled={isLoading} className="vy-btn-primary h-11 w-full text-sm">
        {isLoading ? "Signing in..." : "Sign in"}
      </button>

      <OAuthButtons />

      <p className="text-center text-sm font-medium text-[var(--muted)]">
        No account?{" "}
        <Link href="/signup" className="vy-link">
          Create one
        </Link>
      </p>
    </form>
  );
}
