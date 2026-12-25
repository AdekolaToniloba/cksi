/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
  },
  // Old staff bookmarks for the retired content editors land on the Overview,
  // which explains that publishing is now handled by engineers (PUBLISHING.md).
  // Temporary redirects; the admin sign-in check still applies at /admin.
  async redirects() {
    return [
      { source: '/admin/:section(homepage|media|blog|gallery)', destination: '/admin?notice=publishing', permanent: false },
      { source: '/admin/:section(homepage|media|blog|gallery)/:rest*', destination: '/admin?notice=publishing', permanent: false },
    ]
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
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
          {
            key: 'Content-Security-Policy',
            // UPDATED POLICY BELOW:
            value: `
              default-src 'self';
              script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.googletagmanager.com;
              style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
              img-src 'self' blob: data: https://res.cloudinary.com https://www.googletagmanager.com https://*.google-analytics.com;
              font-src 'self' data: https://fonts.gstatic.com;
              frame-src 'self';
              connect-src 'self' ws: wss: https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com https://analytics.google.com https://stats.g.doubleclick.net;
            `.replace(/\s{2,}/g, ' ').trim()
          }
        ]
      }
    ]
  }
}

export default nextConfig
