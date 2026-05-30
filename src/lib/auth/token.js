const ACCESS_TOKEN_KEY = "vyuham_access_token";
const REFRESH_TOKEN_KEY = "vyuham_refresh_token";

let loggingOut = false;

export function setLoggingOut(value) {
  loggingOut = value;
}

export function isLoggingOut() {
  return loggingOut;
}

export function saveAuthTokens({ access_token, refresh_token }) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCESS_TOKEN_KEY, access_token);
  if (refresh_token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refresh_token);
  }
}

export function getAccessToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function clearAuthTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function isLoggedIn() {
  return Boolean(getAccessToken());
}
