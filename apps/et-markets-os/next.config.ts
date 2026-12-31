import type { NextConfig } from 'next';

export default {
  poweredByHeader: false,
  async redirects() {
    return [{ source: '/', destination: '/et-markets-os', permanent: false }];
  },
  async headers() {
    return [{
      source: '/api/et/:path*',
      headers: [
        { key: 'Access-Control-Allow-Origin', value: '*' },
        { key: 'Access-Control-Allow-Methods', value: 'GET,POST,DELETE,OPTIONS' },
        { key: 'Access-Control-Allow-Headers', value: 'content-type' },
      ],
    }];
  },
} satisfies NextConfig;
