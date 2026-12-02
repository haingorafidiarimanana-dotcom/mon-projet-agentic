import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: process.env.ALLOWED_DEV_ORIGINS?.split(',') || ['localhost:3000'],
  /* config option */
};

export default nextConfig;
