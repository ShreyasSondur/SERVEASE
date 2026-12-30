import api, { clearAuthToken, getAuthToken, setAuthToken } from "@/lib/api";

export { clearAuthToken, getAuthToken, setAuthToken };

export function buildLoginRedirectUrl(targetPath?: string): string {
  const path =
    targetPath ||
    (typeof window !== "undefined"
      ? `${window.location.pathname}${window.location.search}`
      : "/");
  return `/login?redirect=${encodeURIComponent(path)}`;
}

/**
 * Verifies the user has an active, non-banned session via /auth/me.
 * Clears invalid tokens and redirects to /login?redirect=... when unauthenticated.
 */
export async function requireAuthenticatedUser(router: {
  replace: (href: string) => void;
}): Promise<any | null> {
  if (typeof window === "undefined") return null;

  const token = getAuthToken();
  if (!token) {
    router.replace(buildLoginRedirectUrl());
    return null;
  }

  try {
    const res = await api.get("/auth/me");
    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    if (status === 401 || status === 403 || status === 400) {
      clearAuthToken();
      router.replace(buildLoginRedirectUrl());
      return null;
    }
    throw err;
  }
}
