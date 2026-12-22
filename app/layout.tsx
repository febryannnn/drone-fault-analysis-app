import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/nav";
import { Toaster } from "@/components/ui/sonner";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: "UAV Fault Diagnosis",
  description: "UAV sensor fault diagnosis (RflyMAD): six-class classification and a diagnosis graph from a flight log.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full`}>
      <body className="min-h-full flex flex-col font-sans antialiased">
        <Nav />
        <div className="flex-1">{children}</div>
        <footer className="bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-[1180px] flex-col gap-2 px-4 py-8 text-xs text-primary-foreground/70 md:flex-row md:justify-between md:px-6">
            <span>Models: BGNN-GAT and iT-Graphormer. The graph uses the notebook 12d port when its constants are installed, otherwise approximate rules.</span>
            <span>Drone photos: <a href="https://unsplash.com" className="underline underline-offset-2 hover:text-white">Unsplash</a></span>
          </div>
        </footer>
        <Toaster />
      </body>
    </html>
  );
}
