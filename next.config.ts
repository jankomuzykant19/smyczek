import type { NextConfig } from "next";

// EKSPORT: same pliki do katalogu out/ dla Cloudflare. Trasę API obsługuje tam worker.ts, więc Next ma jej nie widzieć.
const eksport = !!process.env.EKSPORT;
const nextConfig: NextConfig = {
  devIndicators: false, turbopack: { root: import.meta.dirname },
  output: eksport ? "export" : undefined, pageExtensions: ["tsx", "ts", ...(eksport ? [] : ["serwer.ts"])],
};

export default nextConfig;
