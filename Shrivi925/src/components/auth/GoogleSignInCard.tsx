"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2, ShieldCheck, ShoppingBag } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { useStore } from "@/context/StoreContext";
import { STITCH_IMAGES } from "@/data/images";
import { shriviApi } from "@/lib/api-client";

function sanitizeRedirect(raw: string | null): string {
  if (!raw) return "/account";
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\")) {
    return raw;
  }
  return "/account";
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_cancelled: "Google sign-in was cancelled. You can try again anytime.",
  oauth_unconfigured:
    "Google Sign-In is not configured on this environment yet. You may still shop using Guest Checkout.",
  oauth_state_invalid:
    "Your sign-in session expired or could not be verified. Please click Continue with Google again.",
  staff_account:
    "Store administrators and staff must sign in via the dedicated SHRIVI Admin portal.",
  email_unverified:
    "Your Google account email must be verified before signing in to SHRIVI.",
  account_conflict:
    "This email is already associated with a different Google account.",
  rate_limited:
    "Too many sign-in attempts detected. Please wait a moment and try again.",
  oauth_failed:
    "We couldn't complete Google sign-in right now. Please try again.",
};

interface GoogleSignInCardProps {
  mode?: "signin" | "signup";
}

export function GoogleSignInCard({ mode = "signin" }: GoogleSignInCardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, authLoading } = useStore();
  const [redirecting, setRedirecting] = useState(false);
  const [oauthConfigured, setOauthConfigured] = useState<boolean | null>(null);

  const redirectTarget = sanitizeRedirect(searchParams?.get("redirect") ?? null);
  const errorKey = searchParams?.get("error") ?? "";
  const errorMessage = errorKey
    ? OAUTH_ERROR_MESSAGES[errorKey] || OAUTH_ERROR_MESSAGES.oauth_failed
    : "";

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace(redirectTarget);
    }
  }, [authLoading, isAuthenticated, redirectTarget, router]);

  useEffect(() => {
    let active = true;
    shriviApi.auth
      .googleStatus()
      .then((res) => {
        if (!active) return;
        if (res.success && typeof res.data?.configured === "boolean") {
          setOauthConfigured(res.data.configured);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleGoogleContinue = () => {
    if (redirecting) return;
    setRedirecting(true);
    window.location.assign(shriviApi.auth.getGoogleStartUrl(redirectTarget));
  };

  return (
    <AuthShell
      image={
        mode === "signup"
          ? STITCH_IMAGES.everydayElegance
          : STITCH_IMAGES.heroPortrait
      }
      imageAlt="SHRIVI 925 Sterling Silver"
      headline="Elegance That Speaks Without Words."
    >
      <div className="flex flex-col gap-md">
        <div>
          <span className="font-label text-label-sm uppercase text-[#C6A66B] tracking-[0.2em] block mb-xs">
            SHRIVI by Riddhi Jewellers
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-[#430F22] mb-sm">
            Welcome to SHRIVI
          </h1>
          <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
            Sign in to explore your account, track orders and enjoy a seamless shopping experience.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-sm p-md text-xs text-error flex items-start gap-sm"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {oauthConfigured === false && !errorMessage && (
          <div
            role="status"
            className="bg-[#F8F5EF] border border-[#C6A66B]/60 rounded-sm p-md text-xs text-[#430F22]"
          >
            Google Sign-In awaits Google Cloud OAuth credentials in this environment. Guest Checkout remains fully available.
          </div>
        )}

        {/* Official Google Sign-In Brand Button */}
        <button
          type="button"
          onClick={handleGoogleContinue}
          disabled={redirecting || authLoading}
          className="w-full h-12 px-5 bg-white hover:bg-[#F8FAFD] active:bg-[#F1F3F4] text-[#1F1F1F] border border-[#747775] rounded-[4px] shadow-xs transition-colors flex items-center justify-center gap-3 font-medium text-[15px] tracking-[0.01em] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#430F22]/30"
        >
          {redirecting ? (
            <Loader2 className="w-5 h-5 animate-spin text-[#430F22]" />
          ) : (
            <svg
              className="w-5 h-5 shrink-0"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          <span>{redirecting ? "Connecting to Google..." : "Continue with Google"}</span>
        </button>

        <div className="flex items-start gap-2 text-xs text-on-surface-variant bg-[#F8F5EF] border border-[#C6A66B]/30 rounded-sm p-sm">
          <ShieldCheck className="w-4 h-4 text-[#430F22] shrink-0 mt-0.5" />
          <span>
            Verified sign-in with your Google account — no passwords to remember. New visitors are registered automatically.
          </span>
        </div>

        <div className="pt-md border-t border-outline flex flex-col sm:flex-row sm:items-center justify-between gap-sm text-xs text-on-surface-variant">
          <div className="flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5 text-[#430F22]" />
            <span>Prefer Guest Checkout? Order directly from your bag.</span>
          </div>
          <Link
            href="/track-order"
            className="font-label text-label-sm uppercase text-[#430F22] hover:text-[#C6A66B] hover:underline whitespace-nowrap"
          >
            Track Guest Order →
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
