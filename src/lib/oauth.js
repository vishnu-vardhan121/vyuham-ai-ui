const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8001";

export function getGoogleLoginUrl() {
  return `${API_URL}/api/v1/auth/google/start`;
}

export function getGithubLoginUrl() {
  return `${API_URL}/api/v1/auth/github/start`;
}

export const OAUTH_ERROR_MESSAGES = {
  google_not_configured: "Google login is not configured on the server yet.",
  github_not_configured: "GitHub login is not configured on the server yet.",
  google_cancelled: "Google sign-in was cancelled.",
  github_cancelled: "GitHub sign-in was cancelled.",
  google_failed: "Google sign-in failed. Please try again.",
  github_failed: "GitHub sign-in failed. Please try again.",
  oauth_failed: "Sign-in failed. Please try again.",
};

export function getOAuthErrorMessage(code) {
  return OAUTH_ERROR_MESSAGES[code] || "Sign-in failed. Please try again.";
}
