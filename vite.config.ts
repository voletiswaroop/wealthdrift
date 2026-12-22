import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Wealth Drift',
        short_name: 'Wealth Drift',
        description: 'Wealthdrift is a mobile-first personal finance Progressive Web App for tracking income, expenses, category budgets, and upcoming loan or credit-card payments. The interface is designed for a phone-sized screen, with a compact home dashboard, a floating add-transaction action, and persistent bottom navigation.',
        theme_color: '#1E293B',
        background_color: '#F8FAFC',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        ],
      },
      workbox: { navigateFallback: '/index.html' },
    }),
  ],
});
