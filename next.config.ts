import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  allowedDevOrigins: process.env.ALLOWED_DEV_ORIGINS?.split(',') || ['localhost:3000'],
  outputFileTracingIncludes: {
    '/api/chat': ['./knowledge/causal-doctrine/*.md'],
  },
  /* config option */
};

export default nextConfig;
