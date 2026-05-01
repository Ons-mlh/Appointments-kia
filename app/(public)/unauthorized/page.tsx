import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <main className="grid min-h-[calc(100vh-57px)] place-items-center bg-[#070707] px-5 py-12 text-white">
      <section className="w-full max-w-md border border-white/10 bg-[#101010] p-6 text-center shadow-[0_0_80px_rgba(0,0,0,0.45)] md:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-600">
          Admin access
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight">Access denied</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-400">
          Your account is signed in, but it does not have the admin role required to open this page.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/signin"
            className="bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700"
          >
            Try another account
          </Link>
          <Link
            href="/"
            className="border border-white/20 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
          >
            Back to site
          </Link>
        </div>
      </section>
    </main>
  );
}
