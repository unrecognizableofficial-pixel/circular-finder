"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, ShieldCheck } from "lucide-react";
import { usePlatform } from "@/components/platform-state";
import { exchangeOAuthCode } from "@/lib/api";

const oauthErrorMessages: Record<string, string> = {
  oauth_not_configured: "This sign-in provider is not configured yet. Contact your administrator or use email and password.",
  sign_in_cancelled: "Sign-in was cancelled. You can try again whenever you’re ready.",
  oauth_state_invalid: "This sign-in request expired or could not be verified. Start again from the sign-in page.",
  oauth_sign_in_failed: "We couldn’t complete sign-in. Please try again."
};

export default function OAuthCallbackPage() {
  const router = useRouter();
  const { acceptAuthToken } = usePlatform();
  const startedRef = React.useRef(false);
  const [message, setMessage] = React.useState("Completing sign-in…");
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const callbackParams = new URLSearchParams(window.location.hash.slice(1));
    const code = callbackParams.get("code");
    const providerError = callbackParams.get("error");
    window.history.replaceState(null, "", window.location.pathname);

    if (providerError) {
      setError(oauthErrorMessages[providerError] ?? "We couldn’t complete sign-in. Please try again.");
      return;
    }
    if (!code) {
      setError("The sign-in response did not include a valid code. Start again from the sign-in page.");
      return;
    }

    void exchangeOAuthCode(code)
      .then((result) => {
        acceptAuthToken(result.token);
        setMessage("You’re signed in. Opening your profile…");
        router.replace("/profile");
      })
      .catch(() => {
        setError("This sign-in code expired or was already used. Please start again.");
      });
  }, [acceptAuthToken, router]);

  return (
    <section className="mx-auto grid min-h-[55vh] max-w-2xl place-items-center px-4 py-10">
      <div className="theme-shell w-full rounded-[1.75rem] border border-white/70 bg-white/90 p-7 text-center shadow-soft sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-100 text-forest-800">
          {error ? <ShieldCheck aria-hidden="true" className="h-6 w-6" /> : <LoaderCircle aria-hidden="true" className="h-6 w-6 animate-spin" />}
        </div>
        <h1 className="cf-title-md mt-5">{error ? "Sign-in could not finish" : "Secure sign-in"}</h1>
        <p className="cf-body mx-auto mt-3 max-w-lg" role={error ? "alert" : "status"}>{error || message}</p>
        {error ? (
          <button type="button" onClick={() => router.replace("/profile#account-access")} className="cf-button-pill cf-button-primary mt-6">
            Return to sign in <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </section>
  );
}
