import { api } from "@/lib/api";
import type { DemoItem, Meta } from "@/lib/types";
import { Container } from "@/components/container";
import { PhotoBanner } from "@/components/page-head";
import { PHOTO } from "@/lib/photos";
import { DashboardClient } from "@/components/dashboard-client";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const [m, d] = await Promise.all([api<Meta>("/meta", true), api<{ items: DemoItem[] }>("/demo")]);
  return (
    <Container>
      <PhotoBanner src={PHOTO.dashboard} label="Dashboard" title="Diagnose a single" bold="flight."
        desc="Classify a flight into six classes, then read the diagnosis graph: root, fault types, and propagation path on the sensor graph. Upload a flight log, or pick a test flight." />
      <DashboardClient meta={m} items={d.items} />
    </Container>
  );
}
