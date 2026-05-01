import Link from "next/link";

const highlights = [
  {
    title: "Qualite KIA",
    description: "Certified maintenance with Kia standards and original parts.",
  },
  {
    title: "Expertise Technique",
    description: "Diagnostics, service planning, and repair by trained advisors.",
  },
  {
    title: "Rapide & Fiable",
    description: "Book, confirm, and track your service appointment online.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <main>
        <section className="relative flex min-h-[86vh] items-end overflow-hidden px-5 pb-14 pt-28">
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.25),#070707_92%),radial-gradient(circle_at_55%_36%,rgba(255,255,255,.12),transparent_24%),linear-gradient(120deg,#12171a,#050505_62%)]" />
          <div className="absolute inset-x-0 top-[20%] mx-auto h-[34vw] max-h-[420px] min-h-[210px] max-w-6xl opacity-70">
            <div className="absolute left-[8%] right-[8%] top-[32%] h-[42%] rounded-t-[90px] border-t border-white/20 bg-[#101315] shadow-[0_40px_120px_rgba(0,0,0,.9)]" />
            <div className="absolute left-[16%] top-[16%] h-[34%] w-[68%] rounded-t-[120px] border border-white/10 bg-black/80" />
            <div className="absolute bottom-[16%] left-[9%] h-[18%] w-[18%] rounded-full border-[18px] border-[#050505] bg-[#1d1d1f]" />
            <div className="absolute bottom-[16%] right-[9%] h-[18%] w-[18%] rounded-full border-[18px] border-[#050505] bg-[#1d1d1f]" />
            <div className="absolute bottom-[25%] left-[28%] right-[28%] h-[8%] bg-white/5" />
          </div>
          <div className="relative mx-auto w-full max-w-7xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-600">KIA Service</p>
            <h1 className="mt-4 max-w-xl text-4xl font-black leading-none tracking-tight md:text-6xl">
              Maintenance de <span className="text-red-600">Precision</span> pour votre KIA
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-6 text-zinc-400">
              Identifiez votre vehicule, choisissez une agence, planifiez votre service et confirmez votre rendez-vous en quelques etapes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/auth-vehicule"
              className="bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700"
            >
              Book service
            </Link>
            <Link
              href="/appointments"
              className="border border-white/20 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              View status
            </Link>
            </div>
          </div>
        </section>

        <section className="bg-[#ededed] px-5 py-10 text-zinc-950">
          <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-3">
            {highlights.map((item) => (
              <article key={item.title} className="p-5">
                <span className="grid h-9 w-9 place-items-center bg-white text-red-600 shadow-sm">+</span>
                <h2 className="mt-5 text-base font-black">{item.title}</h2>
                <p className="mt-2 max-w-sm text-xs leading-5 text-zinc-600">{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="px-5 py-14">
          <div className="mx-auto max-w-7xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-600">Our services</p>
            <h2 className="mt-3 text-3xl font-black">Une solution pour chaque besoin</h2>
            <div className="mt-7 grid gap-4 md:grid-cols-4">
              {["Revision Periodique", "Entretien Freinage", "Batterie & Electricite", "Pneumatiques"].map((service, index) => (
                <Link
                  href="/auth-vehicule"
                  key={service}
                  className={[
                    "min-h-40 border border-white/10 p-5 transition hover:border-red-600",
                    index === 0 ? "bg-[#1a1a1a]" : "bg-[#202020]",
                  ].join(" ")}
                >
                  <span className="text-red-600">0{index + 1}</span>
                  <h3 className="mt-16 text-sm font-bold">{service}</h3>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
