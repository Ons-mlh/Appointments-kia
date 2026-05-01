"use client";

import { signOut, useSession } from "next-auth/react";
import Link from "next/link";

export default function NavbarAuthAction() {
  const { status } = useSession();

  if (status === "loading") {
    return <span className="text-zinc-600">Admin</span>;
  }

  if (status === "authenticated") {
    return (
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/" })}
        className="transition hover:text-white"
      >
        Sign Out
      </button>
    );
  }

  return (
    <Link href="/signin" className="transition hover:text-white">
      Admin Sign In
    </Link>
  );
}
