"use client";

import { getSession, signIn, signOut } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  const callbackUrl = searchParams.get("callbackUrl") || "/admin";
  const error = searchParams.get("error");

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      const session = await getSession();
      if (!active) return;

      if (session) {
        setSignedIn(true);
        setCheckingSession(false);
        return;
      }

      setCheckingSession(false);
    };

    void checkSession();

    return () => {
      active = false;
    };
  }, [callbackUrl, router]);

  const handleSignIn = async () => {
    setLoading(true);
    await signIn("keycloak", { callbackUrl });
    setLoading(false);
  };

  return (
    <main className="grid min-h-[calc(100vh-57px)] place-items-center bg-[#070707] px-5 py-12 text-white">
      <section className="w-full max-w-md border border-white/10 bg-[#101010] p-6 shadow-[0_0_80px_rgba(0,0,0,0.45)] md:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-600">
          Admin access
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight">
          Sign in to KIA Service
        </h1>
        <p className="mt-3 text-sm leading-6 text-zinc-400">
          Use your authorized Keycloak account to manage bookings, advisors, and service operations.
        </p>

        {error && (
          <div className="mt-5 border border-red-500/30 bg-red-600/10 px-4 py-3 text-sm text-red-200">
            Sign-in failed. Please try again or contact your administrator.
          </div>
        )}

        <button
          type="button"
          onClick={signedIn ? () => router.push(callbackUrl) : handleSignIn}
          disabled={loading || checkingSession}
          className="mt-7 inline-flex w-full items-center justify-center bg-red-600 px-5 py-4 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-700"
        >
          {checkingSession
            ? "Checking session..."
            : signedIn
              ? "Continue to admin"
              : loading
                ? "Redirecting..."
                : "Sign in with Keycloak"}
        </button>

        {signedIn && (
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/signin" })}
            className="mt-3 inline-flex w-full items-center justify-center border border-white/15 px-5 py-3 text-sm font-bold text-zinc-200 transition hover:bg-white/10 hover:text-white"
          >
            Sign out
          </button>
        )}

        <div className="mt-5 flex items-center justify-between gap-4 text-xs text-zinc-500">
          <span>Admins only</span>
          <Link href="/" className="text-zinc-300 underline underline-offset-4 hover:text-white">
            Back to site
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-[calc(100vh-57px)] place-items-center bg-[#070707] px-5 py-12 text-sm text-zinc-400">
          Loading sign-in...
        </main>
      }
    >
      <SignInContent />
    </Suspense>
  );
}
