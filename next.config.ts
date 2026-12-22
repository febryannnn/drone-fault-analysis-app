import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev only: lets the app be opened at http://127.0.0.1:<port> as well as localhost (HMR is blocked otherwise).
  allowedDevOrigins: ["127.0.0.1"],
  images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }] },
  async redirects() {
    return [
      { source: "/diagnose", destination: "/dashboard", permanent: false },
      { source: "/replay", destination: "/dashboard", permanent: false },
      { source: "/about", destination: "/documentation", permanent: false },
      { source: "/performance", destination: "/documentation/kinerja", permanent: false },
      { source: "/importance", destination: "/documentation/importance", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
