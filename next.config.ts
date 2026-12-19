import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep the external widget sandboxed even when its page is opened directly.
  async headers() {
    return [{
      source: "/transring.html",
      headers: [{
        key: "Content-Security-Policy",
        value: "sandbox allow-scripts allow-top-navigation-by-user-activation; default-src 'none'; script-src https://transring.neocities.org; img-src https://transring.neocities.org; style-src 'unsafe-inline'",
      }],
    }];
  },
  // Ensure better-sqlite3 is treated as an external package (not bundled)
  serverExternalPackages: ["better-sqlite3"], 
  turbopack: {
    // Turbopack options
    resolveAlias: {
      // Example aliases if needed, currently empty as standard setup works
    },
  },
};

export default nextConfig;
