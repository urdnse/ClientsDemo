import React, { Suspense } from "react";
import { GoogleSignInCard } from "@/components/auth/GoogleSignInCard";

export default function OtpVerificationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center font-body text-body-sm text-on-surface-variant">
          Loading sign-in...
        </div>
      }
    >
      <GoogleSignInCard mode="signin" />
    </Suspense>
  );
}
