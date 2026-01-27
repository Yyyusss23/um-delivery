import type { NextConfig } from "next";

// @ts-ignore
const nextConfig: any = {
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
