"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import ProfileEditor from "@/components/auth/ProfileEditor";
import { getApiErrorMessage } from "@/lib/api/errors";
import { getAccessToken, setLoggingOut } from "@/lib/auth/token";
import { authApi, useGetMeQuery } from "@/store/api/authApi";
import { clearCredentials } from "@/store/slices/authSlice";

function formatLabel(value) {
  if (!value) return "Not set";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function DashboardContent() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [ready, setReady] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const closeEditor = useCallback(() => setIsEditing(false), []);

  useEffect(() => {
    setReady(true);
  }, []);

  const hasToken = ready && Boolean(getAccessToken());

  const { data: user, isLoading, isError, error } = useGetMeQuery(undefined, {
    skip: !hasToken,
  });

  useEffect(() => {
    if (ready && !getAccessToken()) {
      router.replace("/login");
    }
  }, [ready, router]);

  function handleLogout() {
    setLoggingOut(true);
    dispatch(clearCredentials());
    dispatch(authApi.util.resetApiState());
    router.replace("/login");
  }

  if (!ready || !hasToken || isLoading) {
    return (
      <p className="text-sm font-semibold text-[var(--muted)]">Loading your profile...</p>
    );
  }

  if (isError && hasToken) {
    return <p className="vy-alert-error">{getApiErrorMessage(error)}</p>;
  }

  if (!user) return null;

  return (
    <div className="w-full max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[var(--text-main)]">Dashboard</h1>
        <p className="mt-2 text-sm font-medium text-[var(--muted)]">
          {isEditing
            ? "Update your profile for personalized interview practice."
            : "Pick a topic and start a live voice mock interview."}
        </p>
      </div>

      <div className="vy-card p-6">
        {isEditing ? (
          <ProfileEditor user={user} onCancel={closeEditor} />
        ) : (
          <>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="font-bold text-[var(--muted)]">Email</dt>
                <dd className="mt-1 font-semibold text-[var(--text-main)]">{user.email}</dd>
              </div>
              <div>
                <dt className="font-bold text-[var(--muted)]">Name</dt>
                <dd className="mt-1 font-semibold text-[var(--text-main)]">
                  {user.full_name || "Not set"}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[var(--muted)]">Target role</dt>
                <dd className="mt-1 font-semibold text-[var(--text-main)]">
                  {user.target_role || "Not set"}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[var(--muted)]">English level</dt>
                <dd className="mt-1 font-semibold text-[var(--text-main)]">
                  {formatLabel(user.english_level)}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="vy-btn-ghost mt-6 px-4 py-2 text-sm"
            >
              Edit profile
            </button>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/interview" className="vy-btn-primary px-4 py-2 text-sm">
          Mock interviews
        </Link>
        <Link href="/interview" className="vy-btn-secondary px-4 py-2 text-sm">
          View history & reviews
        </Link>
        <Link href="/" className="vy-btn-ghost px-4 py-2 text-sm">
          Back to home
        </Link>
        <button type="button" onClick={handleLogout} className="vy-btn-ghost px-4 py-2 text-sm">
          Sign out
        </button>
      </div>
    </div>
  );
}
