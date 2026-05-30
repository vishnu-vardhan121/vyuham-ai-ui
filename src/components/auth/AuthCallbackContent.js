"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { saveAuthTokens } from "@/lib/auth/token";
import { authApi } from "@/store/api/authApi";
import { setCredentials } from "@/store/slices/authSlice";

export default function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  const [message, setMessage] = useState("Completing sign-in...");

  useEffect(() => {
    const accessToken = searchParams.get("access_token");
    const refreshToken = searchParams.get("refresh_token");
    const error = searchParams.get("error");

    if (error) {
      router.replace(`/login?error=${encodeURIComponent(error)}`);
      return;
    }

    if (!accessToken) {
      setMessage("Missing access token. Redirecting to login...");
      router.replace("/login?error=oauth_failed");
      return;
    }

    saveAuthTokens({
      access_token: accessToken,
      refresh_token: refreshToken,
    });

    dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }))
      .unwrap()
      .then((user) => {
        dispatch(setCredentials({ user }));
        router.replace("/dashboard");
      })
      .catch(() => {
        router.replace("/login?error=oauth_failed");
      });
  }, [dispatch, router, searchParams]);

  return <p className="text-sm font-semibold text-[var(--muted)]">{message}</p>;
}
