import { Container } from "@/components/container";
import { DocsTabs } from "@/components/docs-tabs";
import { PhotoBanner } from "@/components/page-head";
import { Pipeline } from "@/components/pipeline";
import { PHOTO } from "@/lib/photos";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <Container>
      <PhotoBanner src={PHOTO.docs} label="Documentation" title="How it works, the model, and its" bold="limits." desc="App guide, research results, and feature importance." />
      <Pipeline />
      <DocsTabs />
      {children}
    </Container>
  );
}
