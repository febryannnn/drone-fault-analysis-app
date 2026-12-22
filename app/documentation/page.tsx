import { REL_STYLE } from "@/components/graph-view";
import { DocsToc } from "@/components/docs-toc";
import { PageHead, Note } from "@/components/page-head";

const TOC = [{ id: "ikhtisar", label: "Overview" }, { id: "alur", label: "App flow" }, { id: "arsitektur", label: "Architecture" }, { id: "model", label: "Model and data" }, { id: "graf", label: "Diagnosis graph" }, { id: "format", label: "Log formats" }, { id: "batasan", label: "Limitations" }];

const H2 = ({ id, children }: { id: string; children: React.ReactNode }) => <h2 id={id} className="display mb-4 mt-16 scroll-mt-24 text-[1.7rem] first:mt-0">{children}</h2>;
const P = ({ children }: { children: React.ReactNode }) => <p className="mb-3 max-w-3xl text-sm leading-relaxed">{children}</p>;
const Code = ({ children }: { children: React.ReactNode }) => <code className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[12px]">{children}</code>;
function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="surface mb-5 overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead className="text-left text-xs text-muted-foreground"><tr>{head.map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-border align-top">{r.map((c, j) => <td key={j} className="px-3 py-2 leading-relaxed">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export default function Docs() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_190px]">
    <article className="min-w-0 max-w-[720px]">
      <PageHead title="How this app works." desc="Flow, architecture, model, diagnosis-graph rules, and limitations." />

      <H2 id="ikhtisar">Overview</H2>
      <P>The app diagnoses UAV sensor failures from a single flight (RflyMAD dataset). It produces two things: the flight <b>class</b> (no-fault, fault_acce, fault_baro, fault_GPS, fault_gyro, fault_mag) and a <b>diagnosis graph</b> showing the root sensor, fault types, and propagation path.</P>
      <Table head={["", "Contents"]} rows={[
        ["Input", <>A flight log (max 200 MB) and the <b>domain</b> (Real/SIL/HIL). PX4 <Code>.ulg</Code> is the format the models were trained on; CSV, ArduPilot, and MAVLink logs are experimental (see below). The domain is not in the log, so the user chooses it.</>],
        ["Output", "Predicted class, six-class probabilities, per-window probabilities, estimated onset, diagnosis graph, log info, and warnings."],
        ["Other data source", "6 test flights (Test flights tab on the Dashboard), one per class: window features are precomputed and the model runs live."],
      ]} />

      <H2 id="alur">App flow</H2>
      <ol className="mb-4 max-w-3xl list-decimal space-y-2 pl-5 text-sm leading-relaxed">
        <li>The user picks a file and domain on the Dashboard. The browser requests a 5-minute HMAC token from the Next.js server, then uploads the file <b>directly to Modal</b> (Vercel limits request bodies to about 4.5 MB).</li>
        <li>The server detects the format from the file content, reads the log, resamples it to a 10 Hz grid, cuts 6.4-second windows (1.6-second stride), normalizes against a healthy reference, then computes features.</li>
        <li>The model chosen on the Dashboard scores each window: BGNN-GAT or iT-Graphormer. Each runs its member models (5 folds averaged) and combines them with the notebook 44 meta-learner. The windows are then summarized into one flight class (see Limitations).</li>
        <li>The fault-flagged windows are turned into a diagnosis graph. The result is returned as JSON; the file is not stored.</li>
      </ol>

      <H2 id="arsitektur">Architecture</H2>
      <Table head={["Part", "Technology", "Role"]} rows={[
        ["Frontend", "Next.js 16, Tailwind 4, shadcn/ui, Plus Jakarta Sans (Vercel)", "Home, Dashboard, and Documentation pages. Server Components fetch data with X-API-Key; the key is never sent to the browser."],
        ["Proxy", <Code key="p">/api/[...path]</Code>, "GET only, on allowed routes (meta, demo, reports)."],
        ["Upload token", <Code key="t">/api/token</Code>, "5-minute HMAC token carrying the domain; the signing key is derived from the API key."],
        ["Backend", "FastAPI on Modal (2 CPU, 4 GB)", "Loads the LightGBM, RandomForest, GAT, and iT-Graphormer folds plus the meta-learner weights from a volume, verifies sha256 at startup, preprocesses ULogs, predicts, builds graphs."],
        ["Artifacts", "Modal Volume + Secret", "Training outputs (models, feature config, correlation graph, reports) are read-only; the API key and origins live in the secret."],
      ]} />

      <H2 id="model">Model and data</H2>
      <P>Two models can be chosen on the Dashboard, both trained in notebook 44 (5 folds each) with the same healthy reference the app uses:</P>
      <Table head={["System", "Members", "How they are combined"]} rows={[
        ["BGNN-GAT", "GAT (dual-branch Conv1D + graph attention) and LightGBM (400 trees per fold)", "Logistic regression on the members' log-probabilities, one per domain (Real, SIL, HIL)."],
        ["iT-Graphormer", "iT-Graphormer, LightGBM, and RandomForest", "Weighted average of log-probabilities with separate weights per domain (Real, SIL, HIL)."],
      ]} />
      <P>The tree models read a <b>4968-feature</b> vector per window. GAT and iT-Graphormer read the normalized window itself (64 steps × 137 nodes × value, fast variability, and an active-node flag) together with the sensor graph.</P>
      <Table head={["Block", "Width", "Source"]} rows={[
        ["tabular", "4968", "18 statistics × 137 nodes × 2 channels (value and fast variability) + 36 spectral energies. Inactive nodes = NaN."],
      ]} />
      <P>Each node is normalized against the healthy part of the same flight (median and MAD of the reference segment; asinh for values, log-ratio for fast variability), so the model sees <i>change</i> rather than absolute values.</P>
      <Note>Both models here reproduce the notebook test predictions to within 1e-4 when given the same windows. The numbers on the Research results page still come from the research evaluation (windows chosen from the true label), not from uploads in this app.</Note>

      <H2 id="graf">Diagnosis graph</H2>
      <P>The schema follows notebook 24 (Neo4j). The flight sits in the center; colored arrows point to sensors. Each arrow carries a numeric label.</P>
      <Table head={["Relation", "Color", "Meaning"]} rows={Object.entries(REL_STYLE).map(([k, v]) => [
        <span key={k} className="font-medium">{v.name}</span>,
        <span key="c" className="inline-flex items-center gap-2"><svg width="34" height="8"><line x1="0" y1="4" x2="34" y2="4" stroke={v.color} strokeWidth="3" strokeDasharray={k === "INDICATED_FAULT" ? "7 5" : undefined} /></svg></span>,
        v.desc,
      ])} />
      <P><b>Rules</b> (following notebook 24): a node is drawn when at least 34% of fault windows flag it as deviating; if that node is also the root, only ROOT_CAUSE is drawn and its type is stored as a property; the INDICATED_FAULT chain is computed on the sensor correlation graph weighted by |MIC|, keeping only edges with |MIC| ≥ 0.4046 (the 10th percentile from notebook 12d) and child nodes with mean z ≥ 2, and is called <i>full</i> when it passes the timing check (the node does not deviate before the root) and the transfer-entropy direction check (ratio 1.2).</P>
      <Note><b>Source of the logic.</b> Root, fault types, and chain follow notebook 12d and Algorithm 1: per-node fault type via classifier C (HistGradientBoosting trained on injected faults: bias, drift, noise, calibration error (gain), freezing, damage) on window features; root = the node with the highest median z-score within the predicted class&apos;s sensor group; other nodes flagged in at least 34% of fault windows become affected nodes; INDICATED_FAULT chain = BFS from the root over |MIC| correlations above threshold, with z above the elevated threshold plus the timing and TE-direction checks. Calibration and the classifier are read from constants exported by notebook 12d. Until those constants are installed on the server, the app uses simpler approximate rules and says so on the Dashboard. Fault types and propagation remain inferences from the signal: only the injection validation in notebook 12d has ground truth, and classifier C is reported as reliable mainly for noise, freezing, and damage.</Note>

      <H2 id="format">Log formats</H2>
      <Table head={["Format", "Support", "Notes"]} rows={[
        ["PX4 .ulg", "Native", "The training format."],
        ["CSV (.csv, or .zip of per-topic files)", "Same data", "A zip of ulog2csv files gave the same result as the ULog on 6 test logs. A single table needs a time_s or timestamp column and names such as sensor_combined.gyro_rad[0]."],
        ["ArduPilot .bin, .log, .txt", "Experimental", "Mapped to PX4 signal names; fills about half of the 137 nodes. Tested only on files converted from ULogs, not on real ArduPilot flights."],
        ["MAVLink .tlog", "Experimental", "Only what telemetry carries, fewer than half of the nodes. Tested only on converted files."],
        ["DJI, Betaflight/INAV", "Not supported", "Encrypted or without the sensor and estimator signals the model needs; the upload explains why."],
      ]} />

      <H2 id="batasan">Limitations</H2>
      <ul className="max-w-3xl list-disc space-y-2 pl-5 text-sm leading-relaxed">
        <li><b>Healthy reference.</b> Seconds 1–7 after takeoff, both in training and in the app. The per-node noise floors in the app still come from the earlier preprocessing export. If the fault is present from the start, the result cannot be trusted (a warning is shown).</li>
        <li><b>Decision rule (temporary).</b> Three consecutive windows with P(fault) ≥ 0.5 make the flight a fault flight; the type comes from those windows. The research instead picks windows with the true label, which uploads do not have. This rule&apos;s accuracy has not been measured.</li>
        <li><b>Upload testing</b> uses sample logs that all contain a fault, so the false-alarm rate on healthy flights is unknown.</li>
        <li><b>The graph</b> is unavailable when the relevant sensors are inactive in the log (e.g. barometer in simulation) or when no fault is detected.</li>
        <li>Possible leakage across splits (SIL/HIL pairs sharing a TestCase) in the training data has not been addressed.</li>
      </ul>
    </article>
    <DocsToc items={TOC} />
    </div>
  );
}
