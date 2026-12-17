import type { NextConfig } from "next";
import { networkInterfaces } from "os";

const apiTarget = process.env.API_PROXY_TARGET ?? "http://localhost:3001";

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

/**
 * Content-Security-Policy. Scripts are limited to our own origin plus Google
 * sign-in/analytics; nothing can frame the site, plugins are off, and forms
 * and <base> can't be pointed elsewhere. Map tiles/styles come from several
 * HTTPS hosts, so images and fetches allow https:.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  [
    "script-src 'self' 'unsafe-inline'",
    "https://accounts.google.com https://www.googletagmanager.com",
    isProd ? "" : "'unsafe-eval'",
  ]
    .filter(Boolean)
    .join(" "),
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  isProd
    ? "connect-src 'self' https: wss:"
    : "connect-src 'self' https: wss: ws: http://localhost:* http://127.0.0.1:*",
  "media-src 'self' blob: data: https:",
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "frame-src 'self' https://accounts.google.com https://www.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "manifest-src 'self'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(self), payment=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  // Cloudflare already terminates TLS; HSTS tells browsers to stay on HTTPS.
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  ...(isProd ? {} : { allowedDevOrigins: getDevLanOrigins() }),
  output: "standalone",
  transpilePackages: ["@commucircle/ui"],
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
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
        // Socket.IO Engine.IO path (namespace /realtime is not an HTTP path)
        source: "/socket.io/:path*",
        destination: `${apiTarget}/socket.io/:path*`,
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
