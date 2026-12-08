import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The platform is almost entirely live, session-aware collaborative data,
  // so we use the classic dynamic rendering model instead of Cache Components.
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Routes moved when the platform was reorganised around the community (December 2026); old links keep working.
  async redirects() {
    return [
      { source: "/programme/themes", destination: "/themes", permanent: false },
      { source: "/programme/themes/:slug", destination: "/themes/:slug", permanent: false },
      { source: "/programme/speakers", destination: "/experts", permanent: false },
      { source: "/resources/venue", destination: "/venue", permanent: false },
      { source: "/resources", destination: "/funding", permanent: false },
      { source: "/resources/:path*", destination: "/funding/:path*", permanent: false },
    ];
  },
};

export default nextConfig;
