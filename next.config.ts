import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The platform is almost entirely live, session-aware collaborative data,
  // so we use the classic dynamic rendering model instead of Cache Components.
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
