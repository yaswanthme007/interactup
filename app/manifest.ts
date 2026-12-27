import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'InteractUp: say it out loud (concept)', short_name: 'InteractUp', description: 'Practise speaking, one day at a time.', start_url: '/', display: 'standalone', background_color: '#1f0410', theme_color: '#a62b45', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }], shortcuts: [{ name: 'The hall', url: '/hall' }, { name: 'Your garland', url: '/progress' }] }
}
