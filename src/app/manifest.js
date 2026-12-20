export default function manifest() {
  return {
    // OLD: name: '9Router - AI Infrastructure Management',
    // OLD: short_name: '9Router',
    name: 'iHome - Router - AI Infrastructure Management',
    short_name: 'iHome-Router',
    description: 'One endpoint for all your AI providers. Manage keys, monitor usage, and scale effortlessly.',
    start_url: '/',
    display: 'standalone',
    // OLD: background_color: '#0a0a0a',
    // OLD: theme_color: '#0a0a0a',
    background_color: '#070d1a',
    theme_color: '#070d1a',
    orientation: 'portrait-primary',
    icons: [
      // OLD:
      // {
      //   src: '/icons/icon-192.svg',
      //   sizes: '192x192',
      //   type: 'image/svg+xml',
      // },
      // {
      //   src: '/icons/icon-512.svg',
      //   sizes: '512x512',
      //   type: 'image/svg+xml',
      // },
      // {
      //   src: '/icons/icon-512.svg',
      //   sizes: '512x512',
      //   type: 'image/svg+xml',
      //   purpose: 'maskable',
      // },
      // OLD:
      // { src: '/ihomerouter.jpeg', sizes: '192x192', type: 'image/jpeg' },
      // { src: '/ihomerouter.jpeg', sizes: '512x512', type: 'image/jpeg' },
      // { src: '/ihomerouter.jpeg', sizes: '512x512', type: 'image/jpeg', purpose: 'maskable' },
      {
        src: '/ihomerouter-icon-192.jpg',
        sizes: '192x192',
        type: 'image/jpeg',
      },
      {
        src: '/ihomerouter-icon-512.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
      },
      {
        src: '/ihomerouter-icon-512.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
        purpose: 'maskable',
      },
    ],
  }
}
