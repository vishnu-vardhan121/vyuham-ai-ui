"use client";

import { useSelector } from "react-redux";
import { authApi } from "@/store/api/authApi";

function selectIsApiLoading(state) {
  const apiState = state[authApi.reducerPath];
  if (!apiState) return false;

  const pendingQuery = Object.values(apiState.queries ?? {}).some(
    (entry) => entry?.status === "pending",
  );
  const pendingMutation = Object.values(apiState.mutations ?? {}).some(
    (entry) => entry?.status === "pending",
  );

  return pendingQuery || pendingMutation;
}

export default function GlobalLoader() {
  const isLoading = useSelector(selectIsApiLoading);

  if (!isLoading) return null;

  return (
    <div
      className="fixed inset-x-0 top-0 z-[100] h-1 overflow-hidden bg-[rgba(182,255,46,0.12)]"
      aria-hidden="true"
    >
      <div className="h-full w-1/3 animate-pulse rounded-full bg-[var(--lime)]" />
    </div>
  );
}
