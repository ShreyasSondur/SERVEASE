"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import api, { clearAuthToken, getAuthToken } from "@/lib/api";
import { buildLoginRedirectUrl } from "@/lib/auth";

const AUTH_ROUTES = new Set([
  "/login",
  "/login/otp",
  "/signup",
  "/signup/phone",
  "/forgot-password",
  "/mod/signup",
]);

function normalizePath(pathname: string | null): string {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}

export function isAuthRoute(pathname: string | null): boolean {
  return AUTH_ROUTES.has(normalizePath(pathname));
}

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const normalizedPath = normalizePath(pathname);
  const publicAuthPage = isAuthRoute(normalizedPath);

  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (publicAuthPage) {
      setSessionError(false);
      return;
    }

    let cancelled = false;
    const token = getAuthToken();

    const redirectToLogin = () => {
      const search = typeof window !== "undefined" ? window.location.search : "";
      if (normalizedPath === "/" && !search) {
        router.replace("/login");
      } else {
        router.replace(buildLoginRedirectUrl(`${normalizedPath}${search}`));
      }
    };

    if (!token) {
      setVerifiedToken(null);
      redirectToLogin();
      return;
    }

    if (verifiedToken === token) {
      return;
    }

    const verifySession = async () => {
      try {
        setSessionError(false);
        await api.get("/auth/me");
        if (!cancelled) {
          setVerifiedToken(token);
        }
      } catch (err: any) {
        if (cancelled) return;
        const status = err?.response?.status;
        if (status === 401 || status === 403 || status === 400) {
          clearAuthToken();
          setVerifiedToken(null);
          redirectToLogin();
        } else {
          setSessionError(true);
        }
      }
    };

    verifySession();

    return () => {
      cancelled = true;
    };
  }, [normalizedPath, publicAuthPage, router, verifiedToken, retryCount]);

  if (publicAuthPage) {
    return <>{children}</>;
  }

  const currentToken = typeof window !== "undefined" ? getAuthToken() : null;
  if (verifiedToken && currentToken === verifiedToken) {
    return <>{children}</>;
  }

  if (sessionError) {
    return (
      <div className="min-h-screen bg-[#0b0a0a] flex flex-col items-center justify-center px-6 text-center text-white">
        <p className="text-white/80 text-sm mb-4">
          Unable to verify your session. Please check your connection and try again.
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="px-5 py-2.5 rounded-xl bg-[#d4933a] hover:bg-[#c28532] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={() => {
              clearAuthToken();
              setVerifiedToken(null);
              router.replace("/login");
            }}
            className="px-5 py-2.5 rounded-xl border border-white/20 hover:border-white/40 text-white/80 hover:text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0a0a] flex flex-col items-center justify-center px-6 text-center text-white">
      <div className="w-9 h-9 border-2 border-[#d4933a] border-t-transparent rounded-full animate-spin mb-3" />
      <p className="text-white/60 text-sm tracking-wide">Checking authentication...</p>
    </div>
  );
}
