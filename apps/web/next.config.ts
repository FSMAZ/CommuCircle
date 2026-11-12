import type { NextConfig } from "next";
import { networkInterfaces } from "os";

const apiTarget =
  process.env.API_PROXY_TARGET ?? "http://localhost:3001";

const mapsApiTarget =
  process.env.MAPS_API_PROXY_TARGET ?? "http://localhost:8000";

/** LAN / phone-on-Wi-Fi: Next 16 blocks /_next/* from private IPs unless allow-listed. */
function getDevLanOrigins(): string[] {
  const patterns = [
    "192.168.*.*",
    "10.*.*.*",
    "172.16.*.*",
    "172.17.*.*",
    "172.18.*.*",
    "172.19.*.*",
    "172.20.*.*",
    "172.21.*.*",
    "172.22.*.*",
    "172.23.*.*",
    "172.24.*.*",
    "172.25.*.*",
    "172.26.*.*",
    "172.27.*.*",
    "172.28.*.*",
    "172.29.*.*",
    "172.30.*.*",
    "172.31.*.*",
  ];
  const ips: string[] = [];
  for (const net of Object.values(networkInterfaces())) {
    for (const iface of net ?? []) {
      if (iface.family === "IPv4" && !iface.internal) {
        ips.push(iface.address);
      }
    }
  }
  const extra =
    process.env.DEV_LAN_ORIGINS?.split(",")
      .map((o) => o.trim())
      .filter(Boolean) ?? [];
  return [...new Set([...patterns, ...ips, ...extra])];
}

const isProd = process.env.NODE_ENV === "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self), payment=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(isProd ? {} : { allowedDevOrigins: getDevLanOrigins() }),
  output: "standalone",
  transpilePackages: ["@commucircle/ui"],
  webpack: (config, { dev, isServer }) => {
    // Relative chunk URLs — dev must not hardcode localhost when opened via LAN IP.
    if (dev && !isServer) {
      config.output.publicPath = "/_next/";
    }
    return config;
  },
  async rewrites() {
    return [
      {
        source: "/favicon.ico",
        destination: "/favicon-32.png",
      },
      {
        source: "/v1/:path*",
        destination: `${apiTarget}/v1/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${apiTarget}/uploads/:path*`,
      },
      {
        source: "/maps-api/:path*",
        destination: `${mapsApiTarget}/:path*`,
      },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/admin",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
