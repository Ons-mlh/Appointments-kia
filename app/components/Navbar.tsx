import Link from "next/link";
import NavbarAuthAction from "./NavbarAuthAction";

export default function Navbar() {
  return (
    <header className="border-b border-white/10 bg-[#090909]/95 px-6 py-4 text-sm">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between">
        <Link href="/" className="text-sm font-bold tracking-tight text-white">
          KIA SERVICE
        </Link>
        <nav className="flex items-center gap-6 text-xs text-zinc-400">
          <Link href="/appointments" className="transition hover:text-white">Track Appointment</Link>
          <NavbarAuthAction />
          <button type="button" className="transition hover:text-white">Contact</button>
          <button type="button" className="transition hover:text-white">Language</button>
        </nav>
      </div>
    </header>
  );
}
