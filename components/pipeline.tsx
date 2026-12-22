import { ArrowDown, ArrowRight, Activity, Database, Gauge, Layers, Network, ScanSearch, Settings2, Share2, Waves } from "lucide-react";
import type { LucideIcon } from "lucide-react";

// Research pipeline diagram (Documentation header). Flat navy and pale tones, no gradients.
// Three columns on desktop joined by arrows; stacks into one column with down arrows on mobile.

function Box({ icon: I, title, items, className = "" }: { icon?: LucideIcon; title: string; items?: string[]; className?: string }) {
  return (
    <div className={`rounded-2xl bg-[var(--pale)] p-4 ${className}`}>
      <div className="flex items-center gap-2 text-sm font-semibold text-primary">{I && <I className="size-4 shrink-0" strokeWidth={1.8} />}{title}</div>
      {items && (
        <ul className="mt-2 space-y-1 text-xs leading-relaxed text-foreground/75">
          {items.map((t) => <li key={t} className="flex gap-1.5"><span className="mt-[7px] size-1 shrink-0 rounded-full bg-primary/50" />{t}</li>)}
        </ul>
      )}
    </div>
  );
}

function Card({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col rounded-[24px] bg-card p-4 shadow-[var(--shadow-card)] md:p-5">
      <div className="mb-3 flex items-baseline gap-2">
        <span className="tnum text-xs font-semibold text-primary/60">{step}</span>
        <h3 className="text-base font-semibold tracking-tight">{title}</h3>
      </div>
      <div className="flex flex-1 flex-col gap-2.5">{children}</div>
    </div>
  );
}

const Down = () => <div className="flex justify-center text-primary/50"><ArrowDown className="size-4" /></div>;

function Joint() {
  return (
    <div className="flex items-center justify-center py-1 text-primary md:py-0">
      <span className="grid size-8 place-items-center rounded-full bg-card shadow-[var(--shadow-card)]">
        <ArrowDown className="size-4 md:hidden" /><ArrowRight className="hidden size-4 md:block" />
      </span>
    </div>
  );
}

export function Pipeline() {
  return (
    <section aria-labelledby="pipeline-title" className="mb-12">
      <div className="mb-6 max-w-2xl">
        <h2 id="pipeline-title" className="display text-[clamp(1.6rem,3vw,2.1rem)]">Research <b>pipeline.</b></h2>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">From raw flight logs in three domains to a sensor-fault classifier and a propagation graph.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1.15fr] md:items-stretch">
        <Card step="01" title="Data and preparation">
          <div className="grid grid-cols-3 gap-2">
            {["SIL", "HIL", "Real"].map((d) => (
              <div key={d} className="flex flex-col items-center gap-1.5 rounded-2xl border border-[var(--border)] px-2 py-3 text-xs font-semibold">
                <Database className="size-5 text-primary" strokeWidth={1.7} />{d} data
              </div>
            ))}
          </div>
          <Down />
          <Box icon={Settings2} title="Dataset preparation" items={["Data cleaning and merged dataset", "Metadata: domain, category, fault type, case directory, case ID"]} />
          <Box title="Selection and normalization" items={["Shared channel selection", "SIL ∪ HIL ∪ Real", "Real-domain activity selection (keep active sensor nodes)", "Data normalization"]} className="flex-1" />
        </Card>

        <Joint />

        <Card step="02" title="Processing">
          <Box icon={Activity} title="Temporal processing" items={["Timestamp alignment (synchronization)", "Resample 150 timesteps on a 10 Hz grid", "Signal features (mean and std)", "Sliding window of 64 steps for training"]} />
          <Box icon={Share2} title="Spatial graph construction" items={["Maximal Information Coefficient (MIC) dependency", "Transfer Entropy (TE)"]} />
          <Down />
          <div className="flex flex-1 items-center gap-3 rounded-2xl bg-primary p-4 text-primary-foreground">
            <Layers className="size-6 shrink-0" strokeWidth={1.6} />
            <div><div className="text-sm font-semibold">Spatial-temporal dataset</div><div className="text-xs text-primary-foreground/70">Windows × time × sensor nodes, with the sensor graph</div></div>
          </div>
        </Card>

        <Joint />

        <Card step="03" title="Model and evaluation">
          <div className="grid gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2.5 text-sm font-semibold"><Waves className="size-4 text-primary" />Temporal branch · Conv1D</div>
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2.5 text-sm font-semibold"><Network className="size-4 text-primary" />Spatial branch · GNN</div>
          </div>
          <Down />
          <div className="grid flex-1 gap-2.5 sm:grid-cols-2">
            <div className="flex flex-col gap-2.5">
              <Box icon={ScanSearch} title="Classification head" items={["Sensor fault classification", "5-fold CV", "80% train · 20% test"]} />
              <Down />
              <Box icon={Gauge} title="Evaluation" items={["Accuracy, F1-score, recall, precision", "TP · FP · FN · TN"]} className="flex-1" />
            </div>
            <Box icon={Share2} title="Reconstruction head" items={["Node reconstruction", "Residual per sensor", "Sensor localization", "TE directed structure", "Propagation interpretation"]} />
          </div>
        </Card>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">The dashboard serves the 5-fold classification stage (BGNN-GAT or iT-Graphormer); the graph view follows the reconstruction and propagation side.</p>
    </section>
  );
}
