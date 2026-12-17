import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Derrumbe (juego de torre de bloques): vive en public/tower como página estática
  async rewrites() {
    return {
      beforeFiles: [
        // tower.s3bxs.com abre el juego en la raíz
        {
          source: '/',
          has: [{ type: 'host', value: 'tower.s3bxs.com' }],
          destination: '/tower/index.html'
        }
      ],
      afterFiles: [
        // s3bxs.com/tower
        { source: '/tower', destination: '/tower/index.html' }
      ],
      fallback: []
    }
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          }
        ]
      }
    ]
  }
};

export default nextConfig;