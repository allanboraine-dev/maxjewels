import type { NextConfig } from "next";

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  {
    protocol: "https",
    hostname: "**.supabase.co",
    pathname: "/storage/v1/object/public/**",
  },
];

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (supabaseUrl) {
  try {
    const parsed = new URL(supabaseUrl);
    if (parsed.protocol === "https:" && !parsed.hostname.endsWith(".supabase.co")) {
      remotePatterns.push({
        protocol: "https",
        hostname: parsed.hostname,
        pathname: "/storage/v1/object/public/**",
      });
    }
  } catch {
    // Invalid URL ignored at build time; runtime validation handles env errors.
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns,
    formats: ["image/avif", "image/webp"],
    unoptimized: false,
  },
  poweredByHeader: false,
};

export default nextConfig;
