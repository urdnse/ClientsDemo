import React, { Suspense } from "react";
import { GoogleSignInCard } from "@/components/auth/GoogleSignInCard";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center font-body text-body-sm text-on-surface-variant">
          Loading account sign-up...
        </div>
      }
    >
      <GoogleSignInCard mode="signup" />
    </Suspense>
  );
}
