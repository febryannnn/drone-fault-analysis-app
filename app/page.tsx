import Image from "next/image";
import Link from "next/link";
import { ArrowRight, FileUp, GitFork, Images, Layers, ScanSearch, ShieldAlert } from "lucide-react";
import type { Graph, Prediction } from "@/lib/types";
import { CLASS_INFO, LABELS } from "@/lib/classes";
import { GALLERY, PHOTO } from "@/lib/photos";
import { Showcase, type ShowcaseItem } from "@/components/showcase";
import { Gallery } from "@/components/gallery";

export const dynamic = "force-dynamic";

const PICKS = [5, 29, 69, 116];

async function sample(): Promise<ShowcaseItem[]> {
  const get = async (id: number) => {
    try {
      const r = await fetch(`${process.env.MODAL_API_URL}/demo/${id}`, { headers: { "X-API-Key": process.env.MODAL_API_KEY ?? "" }, cache: "no-store", signal: AbortSignal.timeout(60000) });
      if (!r.ok) return null;
      const j = (await r.json()) as Prediction;
      const g: Graph | undefined = j.graph;
      if (!g || !g.nodes.length) return null;
      const name = CLASS_INFO[j.flight.true_label].name;
      return { id: String(id), label: name, sub: `Test flight #${id} (${name}, ${j.input.domain}). Graph computed live by the API.`, graph: g } as ShowcaseItem;
    } catch { return null; }
  };
  return (await Promise.all(PICKS.map(get))).filter((x): x is ShowcaseItem => x !== null);
}

const W = "mx-auto w-full max-w-[1180px] px-4 md:px-6";

function SectionHead({ icon: I, title, desc }: { icon: typeof FileUp; title: string; desc: string }) {
  return (
    <div className="mb-8 max-w-2xl">
      <h2 className="display flex items-center gap-3 text-[clamp(1.8rem,3.4vw,2.5rem)]">{title}<I className="size-6 text-primary/70" strokeWidth={1.6} /></h2>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{desc}</p>
    </div>
  );
}

function Feature({ icon: I, title, desc }: { icon: typeof FileUp; title: string; desc: string }) {
  return (
    <div>
      <I className="size-5 text-primary" strokeWidth={1.7} />
      <div className="mt-3 font-semibold">{title}</div>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>
    </div>
  );
}

export default async function Home() {
  const items = await sample();
  return (
    <>
      {/* Full-bleed photo hero with a flat navy overlay (no gradient). */}
      <section className="relative -mt-14 flex min-h-[640px] items-end overflow-hidden bg-primary text-white md:min-h-[100svh]">
        <Image src={PHOTO.hero} alt="Quadcopter flying over a valley" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[#0b1b45]/45" />
        <div className={`${W} relative pb-16 pt-32 md:pb-24`}>
          <h1 className="display max-w-3xl text-[clamp(2.6rem,7vw,5rem)]">Drone Fault Analysis using <b>Knowledge Graph.</b></h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 md:text-lg">Upload a flight log. The model classifies the flight into one of six conditions, then a diagnosis graph shows the root sensor and how the fault propagates.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard" className="btn-pale">Start diagnosis <ArrowRight className="size-4" /></Link>
            <a href="#cara-kerja" className="btn-glass">See how it works</a>
          </div>
        </div>
      </section>

      <section id="cara-kerja" className={`${W} scroll-mt-24 py-20 md:py-28`}>
        <SectionHead icon={Layers} title="How it works" desc="Three steps from a log file to a diagnosis. Every step runs on the model server, with nothing to install on your machine." />
        <div className="grid gap-5">
          <article className="grid gap-8 rounded-[28px] p-6 shadow-[var(--shadow-card)] md:grid-cols-2 md:p-10">
            <div className="flex flex-col">
              <h3 className="display text-[1.7rem]">Upload a flight log</h3>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">The log file goes straight to the model server with a token valid for five minutes. The file is not stored after processing.</p>
              <div className="mt-auto grid grid-cols-2 gap-6 pt-10">
                <Feature icon={FileUp} title="Up to 200 MB" desc="Uploads go directly to Modal, bypassing the Vercel body limit." />
                <Feature icon={ShieldAlert} title="Domain" desc="Real, SIL, or HIL, chosen by you since the log does not record it." />
              </div>
            </div>
            <div className="relative min-h-[260px] overflow-hidden rounded-[20px] bg-primary">
              <Image src={PHOTO.upload} alt="Close-up of a quadcopter" fill sizes="(max-width: 768px) 100vw, 540px" className="object-cover" />
            </div>
          </article>

          <article className="grid gap-8 rounded-[28px] p-6 shadow-[var(--shadow-card)] md:grid-cols-2 md:p-10">
            <div className="flex flex-col">
              <h3 className="display text-[1.7rem]">Per-window classification</h3>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">The log is cut into 6.4-second windows. The model you choose, BGNN-GAT or iT-Graphormer, scores each window together with its tree-model partners, and the results are summarized into one class for the whole flight.</p>
              <div className="mt-auto grid grid-cols-2 gap-6 pt-10">
                <Feature icon={ScanSearch} title="137 sensor signals" desc="Plus spectral features and window statistics." />
                <Feature icon={Layers} title="Five folds" desc="Probabilities are averaged across five models." />
              </div>
            </div>
            <div className="relative min-h-[260px] overflow-hidden rounded-[20px] bg-primary">
              <Image src={PHOTO.classify} alt="Drone hovering in the sky" fill sizes="(max-width: 768px) 100vw, 540px" className="object-cover" />
            </div>
          </article>

          <article className="rounded-[28px] p-6 shadow-[var(--shadow-card)] md:p-10">
            <h3 className="display text-[1.7rem]">Diagnosis graph</h3>
            <p className="mt-3 mb-8 max-w-xl text-[15px] leading-relaxed text-muted-foreground">Fault-flagged windows are turned into a graph: the suspected root sensor, fault types, and the propagation chain on the correlation graph. The examples below are computed live from test flights.</p>
            {items.length ? <Showcase items={items} /> : <div className="grid h-72 place-items-center rounded-[20px] bg-secondary text-sm text-muted-foreground">Graph preview unavailable (the API is starting up).</div>}
          </article>
        </div>
      </section>

      <section className={`${W} pb-20 md:pb-28`}>
        <SectionHead icon={ScanSearch} title="Six conditions" desc="One normal class and five sensor-fault classes from the RflyMAD dataset." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LABELS.map((l) => {
            const I = CLASS_INFO[l].icon; return (
              <div key={l} className="rounded-[24px] p-6 shadow-[var(--shadow-card)]">
                <span className="grid size-11 place-items-center rounded-xl bg-[var(--pale)] text-primary"><I className="size-5" /></span>
                <div className="mt-5 text-lg font-semibold tracking-tight">{CLASS_INFO[l].name}</div>
                <code className="text-xs text-muted-foreground">{l}</code>
              </div>);
          })}
        </div>
      </section>

      <section className={`${W} pb-20 md:pb-28`}>
        <SectionHead icon={Images} title="Sensors in the air" desc="What the model watches on every flight." />
        <Gallery items={GALLERY} />
      </section>

      <section className={`${W} pb-24`}>
        <div className="rounded-[28px] bg-primary p-8 text-primary-foreground md:p-12">
          <h2 className="display max-w-lg text-[clamp(1.6rem,3vw,2.2rem)]">What you should <b>know.</b></h2>
          <ul className="mt-6 grid gap-3 text-sm leading-relaxed text-primary-foreground/80 md:grid-cols-3">
            <li className="rounded-2xl bg-white/[0.07] p-4">The research accuracy (iT-Graphormer 92.4% on test) is not this app&apos;s accuracy: the research picks windows with the true fault phase, which a new log does not have.</li>
            <li className="rounded-2xl bg-white/[0.07] p-4">Fault types and propagation paths in the graph are inferences from the signal, not ground truth.</li>
            <li className="rounded-2xl bg-white/[0.07] p-4">The domain (Real/SIL/HIL) is set by you because the log does not contain it.</li>
          </ul>
          <Link href="/documentation" className="btn-pale mt-7">Read the documentation <ArrowRight className="size-4" /></Link>
        </div>
      </section>
    </>
  );
}
