import type { MetadataRoute } from 'next';

// Lets phones install the app ("Add to Home Screen") with a proper name and icon
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CR Assistant',
    short_name: 'CR Assistant',
    description: 'Scout opponents and learn from your Clash Royale matches',
    start_url: '/',
    display: 'standalone',
    background_color: '#0a0e1a',
    theme_color: '#0a0e1a',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
