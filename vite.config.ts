import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  envPrefix: ['VITE_', 'WD_'],
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon-v2.svg',
        'wealthdrift-logo.svg',
        'icon-192-v2.png',
        'icon-512-v2.png',
        'icon-maskable-512.png',
        'apple-touch-icon-v2.png',
      ],
      manifest: {
        name: 'Wealth Drift',
        short_name: 'Wealth Drift',
        description:
          'Wealthdrift is a mobile-first personal finance Progressive Web App for tracking income, expenses, category budgets, and upcoming loan or credit-card payments.',
        theme_color: '#1E293B',
        background_color: '#F8FAFC',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon-192-v2.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512-v2.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: { navigateFallback: '/index.html' },
    }),
  ],
});
