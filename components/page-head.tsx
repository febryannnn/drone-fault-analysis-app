import Image from "next/image";

export function PageHead({ title, desc, label, icon }: { title: string; desc?: string; label?: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-8 max-w-2xl">
      {label && <div className="label-chip mb-3">{icon}{label}</div>}
      <h2 className="display text-[clamp(1.8rem,4vw,2.6rem)] text-foreground">{title}</h2>
      {desc && <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{desc}</p>}
    </div>
  );
}

// Photo header for Dashboard and Documentation. A flat dark overlay (no gradient) keeps white text readable.
export function PhotoBanner({ src, title, bold, desc, label }: { src: string; title: string; bold?: string; desc?: string; label?: string }) {
  return (
    <section className="relative mb-10 overflow-hidden rounded-[28px] bg-primary text-white">
      <Image src={src} alt="" fill priority sizes="(max-width: 1180px) 100vw, 1180px" className="object-cover" />
      <div className="absolute inset-0 bg-[#0b1b45]/60" />
      <div className="relative px-6 py-12 md:px-12 md:py-16">
        {label && <div className="mb-3 text-sm font-medium text-white/75">{label}</div>}
        <h1 className="display max-w-2xl text-[clamp(2.2rem,5vw,3.4rem)]">{title}{bold && <> <b>{bold}</b></>}</h1>
        {desc && <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/85">{desc}</p>}
      </div>
    </section>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl bg-[var(--pale)] px-4 py-3 text-sm leading-relaxed text-foreground/80">{children}</p>;
}
