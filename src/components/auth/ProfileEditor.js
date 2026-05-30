"use client";

import { useState } from "react";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useUpdateProfileMutation } from "@/store/api/authApi";

export default function ProfileEditor({ user, onCancel }) {
  const [fullName, setFullName] = useState(user.full_name || "");
  const [targetRole, setTargetRole] = useState(user.target_role || "");
  const [englishLevel, setEnglishLevel] = useState(user.english_level || "");
  const [updateProfile, { isLoading, error, isSuccess }] = useUpdateProfileMutation();

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      await updateProfile({
        full_name: fullName || null,
        target_role: targetRole || null,
        english_level: englishLevel || null,
      }).unwrap();
      onCancel?.();
    } catch {
      // error shown from RTK mutation state
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <p className="text-sm font-bold text-[var(--muted)]">Email</p>
        <p className="mt-1 text-sm font-semibold text-[var(--text-main)]">{user.email}</p>
      </div>

      {error ? <p className="vy-alert-error">{getApiErrorMessage(error)}</p> : null}
      {isSuccess ? (
        <p className="rounded-xl border border-[var(--lime-border)] bg-[rgba(182,255,46,0.08)] px-4 py-2 text-sm font-semibold text-[var(--lime)]">
          Profile updated.
        </p>
      ) : null}

      <label className="block">
        <span className="vy-label">Full name</span>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="vy-input mt-2"
        />
      </label>

      <label className="block">
        <span className="vy-label">Target role</span>
        <input
          type="text"
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          className="vy-input mt-2"
          placeholder="e.g. Frontend Developer"
        />
      </label>

      <label className="block">
        <span className="vy-label">English level</span>
        <select
          value={englishLevel}
          onChange={(e) => setEnglishLevel(e.target.value)}
          className="vy-input mt-2"
        >
          <option value="">Select level</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </label>

      <div className="flex flex-wrap gap-2 pt-2">
        <button type="submit" disabled={isLoading} className="vy-btn-primary px-4 py-2 text-sm">
          {isLoading ? "Saving..." : "Save changes"}
        </button>
        <button type="button" onClick={onCancel} className="vy-btn-ghost px-4 py-2 text-sm">
          Cancel
        </button>
      </div>
    </form>
  );
}
