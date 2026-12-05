import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHost = supabaseUrl ? new URL(supabaseUrl) : null;
const isLocalSupabase =
  !!supabaseHost &&
  ["localhost", "127.0.0.1", "0.0.0.0"].includes(supabaseHost.hostname);

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
];
if (supabaseHost) {
  remotePatterns.push({
    protocol: supabaseHost.protocol.replace(":", "") as "http" | "https",
    hostname: supabaseHost.hostname,
    port: supabaseHost.port || undefined,
    pathname: "/storage/v1/object/public/**",
  });
}

const nextConfig: NextConfig = {
  // Modelo de caché clásico (ver DECISIONS.md #1).
  cacheComponents: false,
  poweredByHeader: false,
  images: {
    remotePatterns,
    qualities: [60, 75, 85],
    formats: ["image/avif", "image/webp"],
    // Solo para Supabase local (http://127.0.0.1:54321). Nunca en producción.
    dangerouslyAllowLocalIP: isLocalSupabase,
  },
  experimental: {
    // 404 global para URLs fuera del ruteo de idiomas (hay varios layouts raíz).
    globalNotFound: true,
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/(admin|p)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
