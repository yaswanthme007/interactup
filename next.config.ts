import type { NextConfig } from 'next'
import path from 'node:path'
const config: NextConfig = {
  turbopack: { root: path.resolve('.') },
  async headers() {
    return [
      { source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self)' }] },
      { source: '/(img|reels)/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
    ]
  },
}
export default config
