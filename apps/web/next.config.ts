import type {NextConfig} from "next";
export default {
  transpilePackages: ["@dropsafe/shared"],
  distDir: process.env.DROPSAFE_BUILD || ".next",
  serverExternalPackages: ["@solana/web3.js", "@solana/spl-token"],
  devIndicators: false,
  async redirects() {
    return Object.entries({
      kieszen: "pocket",
      sejf: "vault",
      historia: "history",
      limity: "limits",
    }).map(([previous, current]) => ({
      source: "/:mode(demo|app)/" + previous,
      destination: "/:mode/" + current,
      permanent: true,
    }));
  },
  async rewrites() {
    return [
      {
        source: "/:mode(demo|app)/:section(start|pocket|vault|history|limits)",
        destination: "/",
      },
      { source: "/:mode(demo|app)", destination: "/" },
    ];
  },
} satisfies NextConfig;
