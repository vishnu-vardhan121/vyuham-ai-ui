"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Logo from "@/components/brand/Logo";
import OAuthButtons from "@/components/auth/OAuthButtons";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useRegisterMutation } from "@/store/api/authApi";

export default function SignupForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [register, { isLoading, error }] = useRegisterMutation();

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      await register({
        email,
        password,
        full_name: fullName || undefined,
      }).unwrap();
      router.push("/dashboard");
    } catch {
      // error shown from RTK mutation state
    }
  }

  const errorMessage = error ? getApiErrorMessage(error) : "";

  return (
    <form onSubmit={handleSubmit} className="vy-card w-full max-w-md space-y-5 p-6 md:p-8">
      <div className="flex justify-center pb-1">
        <Logo size="lg" asLink={false} priority />
      </div>
      <div>
        <h1 className="text-2xl font-black text-[var(--text-main)]">Create account</h1>
        <p className="mt-2 text-sm font-medium text-[var(--muted)]">
          Start practicing interviews with Vyuham-ai.
        </p>
      </div>

      {errorMessage ? <p className="vy-alert-error">{errorMessage}</p> : null}

      <label className="block">
        <span className="vy-label">Full name</span>
        <input
          type="text"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="vy-input mt-2"
          placeholder="Your name"
        />
      </label>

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
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="vy-input mt-2"
          placeholder="Min 8 characters"
        />
      </label>

      <button type="submit" disabled={isLoading} className="vy-btn-primary h-11 w-full text-sm">
        {isLoading ? "Creating account..." : "Create account"}
      </button>

      <OAuthButtons />

      <p className="text-center text-sm font-medium text-[var(--muted)]">
        Already have an account?{" "}
        <Link href="/login" className="vy-link">
          Sign in
        </Link>
      </p>
    </form>
  );
}
