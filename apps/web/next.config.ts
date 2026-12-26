import type { NextConfig } from "next";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), interest-cohort=()" },
];

// Salon photos live in Supabase Storage. Allow next/image to resize them (smaller files, modern formats).
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHost = supabaseUrl ? new URL(supabaseUrl) : null;

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseHost?.protocol === "https:" ? [{ protocol: "https", hostname: supabaseHost.hostname, pathname: "/storage/v1/object/public/**" }] : [],
  },
  // Shared workspace packages ship TypeScript source.
  transpilePackages: ["@app/core", "@app/db"],
  poweredByHeader: false,
  async redirects() {
    // The old contact URL now lives at /contact.
    return [{ source: "/legal/contact", destination: "/contact", permanent: true }];
  },
  async headers() {
    return [
      // Every page except the embeddable booking card refuses to be framed by other sites.
      { source: "/((?!embed/).*)", headers: securityHeaders },
      {
        source: "/embed/:path*",
        headers: [
          ...securityHeaders.filter((h) => h.key !== "X-Frame-Options"),
          { key: "Content-Security-Policy", value: "frame-ancestors *" },
        ],
      },
      {
        // The service worker must always be revalidated, otherwise browsers can keep running an old one.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
