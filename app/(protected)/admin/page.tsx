"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      router.push("/signin");
    }
  }, [session, status, router]);

  if (status === "loading" || !session) {
    return <div className="min-h-screen bg-[#F7F8FC] flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-[#F7F8FC] px-4 py-8 md:px-8">
      <main className="mx-auto w-full max-w-6xl space-y-6">
        <header className="rounded-3xl bg-linear-to-r from-[#1E2A78] to-[#293B8C] px-6 py-8 text-white shadow-xl shadow-indigo-200">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">Admin console</p>
          <h1 className="mt-2 text-3xl font-bold">KIA Service Operations</h1>
          <p className="mt-2 text-sm text-indigo-100">Manage booking quality, advisor load, and OTP-confirmed appointments.</p>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-wide text-slate-500">Connected user</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">{session?.user?.name || "Unknown"}</p>
            <p className="mt-1 text-sm text-slate-600">{session?.user?.email || "No email"}</p>
          </article>

          <article className="rounded-2xl bg-white p-5 shadow-sm md:col-span-2">
            <p className="text-xs uppercase tracking-wide text-slate-500">Roles</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(session?.roles || []).length > 0 ? (
                session?.roles?.map((role) => (
                  <span key={role} className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                    {role}
                  </span>
                ))
              ) : (
                <p className="text-sm text-slate-600">No app roles found.</p>
              )}
            </div>
          </article>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Admin actions</h2>
          <p className="mt-1 text-sm text-slate-600">Sign out from the current session.</p>
          <button
            onClick={() => signOut()}
            className="mt-4 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            Logout
          </button>
        </section>
      </main>
    </div>
  );
}