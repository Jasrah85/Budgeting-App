import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@clarity/ui', '@clarity/api'],
  experimental: {
    optimizePackageImports: ['@clarity/ui'],
  },
};

export default config;
