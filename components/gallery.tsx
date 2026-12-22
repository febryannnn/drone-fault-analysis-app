"use client";
import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Galeri foto dengan keterangan dan tombol bulat kiri/kanan (pola "Our Work in the Field" dayatani.id).
export function Gallery({ items }: { items: { src: string; caption: string }[] }) {
  const [i, setI] = useState(0);
  const go = (d: number) => setI((k) => (k + d + items.length) % items.length);
  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-primary sm:aspect-[16/8]">
        {items.map((it, k) => (
          <Image key={it.src} src={it.src} alt="" fill sizes="(max-width: 1180px) 100vw, 1180px"
            className={`object-cover transition-opacity duration-700 ${k === i ? "opacity-100" : "opacity-0"}`} />
        ))}
        <p className="absolute bottom-4 left-4 right-4 max-w-md rounded-2xl bg-[#0b1b45]/75 px-4 py-3 text-sm leading-relaxed text-white backdrop-blur-sm md:bottom-6 md:left-6">
          {items[i].caption}
        </p>
      </div>
      <div className="mt-4 flex items-center justify-end gap-3">
        <span className="mr-auto text-xs tnum text-muted-foreground">{i + 1} / {items.length}</span>
        <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className="grid size-10 place-items-center rounded-full bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)]"><ChevronLeft className="size-4" /></button>
        <button type="button" aria-label="Next photo" onClick={() => go(1)} className="grid size-10 place-items-center rounded-full bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)]"><ChevronRight className="size-4" /></button>
      </div>
    </div>
  );
}
