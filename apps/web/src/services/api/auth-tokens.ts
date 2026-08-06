const ACCESS_KEY = "cc_access_token";
const REFRESH_KEY = "cc_refresh_token";

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(REFRESH_KEY);
}

export function setAuthTokens(tokens: {
  accessToken?: string | null;
  refreshToken?: string | null;
} | null) {
  if (typeof window === "undefined") return;
  if (!tokens) {
    window.sessionStorage.removeItem(ACCESS_KEY);
    window.sessionStorage.removeItem(REFRESH_KEY);
    return;
  }
  if (tokens.accessToken) {
    window.sessionStorage.setItem(ACCESS_KEY, tokens.accessToken);
  }
  if (tokens.refreshToken) {
    window.sessionStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  }
}

export function clearAuthTokens() {
  setAuthTokens(null);
}
