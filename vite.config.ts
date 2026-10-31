import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, PluginOption, UserConfig } from 'vite';

export default defineConfig(async ({ command }): Promise<UserConfig> => {
  const virtualPwaPlugin: PluginOption = {
    name: 'virtual-pwa-register-fallback',
    resolveId(id) {
      if (id === 'virtual:pwa-register') {
        return '\0virtual:pwa-register';
      }
      if (id === 'virtual:pwa-register/react') {
        return '\0virtual:pwa-register/react';
      }
    },
    load(id) {
      if (id === '\0virtual:pwa-register') {
        return `
          export function registerSW(options = {}) {
            return async function updateServiceWorker(reloadPage) {};
          }
        `;
      }
      if (id === '\0virtual:pwa-register/react') {
        return `
          import { useState } from 'react';
          export function useRegisterSW(options = {}) {
            const [needRefresh, setNeedRefresh] = useState(false);
            const [offlineReady, setOfflineReady] = useState(false);
            return {
              needRefresh: [needRefresh, setNeedRefresh],
              offlineReady: [offlineReady, setOfflineReady],
              updateServiceWorker: async (reloadPage) => {}
            };
          }
        `;
      }
    }
  };

  const plugins: PluginOption[] = [
    react(), 
    tailwindcss(),
    virtualPwaPlugin
  ];

  if (command === 'build') {
    try {
      const { VitePWA } = await import('vite-plugin-pwa');
      plugins.push(
        VitePWA({
          registerType: 'autoUpdate',
          includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'logo-192.png', 'logo-512.png', 'pwa-logo.svg', 'pwa-logo-192.svg', 'icon.svg'],
          manifest: {
            name: 'Compta Algérie',
            short_name: 'Compta',
            description: 'Application SaaS de comptabilité (SCF Algérie)',
            theme_color: '#00964b',
            background_color: '#ffffff',
            icons: [
              {
                src: 'pwa-logo-192.svg',
                sizes: '192x192',
                type: 'image/svg+xml',
                purpose: 'any'
              },
              {
                src: 'pwa-logo.svg',
                sizes: '512x512',
                type: 'image/svg+xml',
                purpose: 'any'
              },
              {
                src: 'logo-192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'any'
              },
              {
                src: 'logo-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'any'
              },
              {
                src: 'logo-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable'
              },
              {
                src: 'icon.svg',
                sizes: '512x512',
                type: 'image/svg+xml',
                purpose: 'any maskable'
              }
            ]
          },
          workbox: {
            maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
            globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
            runtimeCaching: [
              {
                urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'google-fonts-cache',
                  expiration: {
                    maxEntries: 10,
                    maxAgeSeconds: 60 * 60 * 24 * 365
                  },
                  cacheableResponse: {
                    statuses: [0, 200]
                  }
                }
              },
              {
                urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'gstatic-fonts-cache',
                  expiration: {
                    maxEntries: 10,
                    maxAgeSeconds: 60 * 60 * 24 * 365
                  },
                  cacheableResponse: {
                    statuses: [0, 200]
                  }
                }
              }
            ]
          }
        })
      );
    } catch (err) {
      console.warn('VitePWA initialization skipped:', err);
    }
  }

  return {
    plugins,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
      dedupe: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        '@emotion/react',
        '@emotion/styled',
        '@mui/material'
      ],
    },
    optimizeDeps: {
      entries: ['index.html', 'src/**/*.{ts,tsx}'],
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        '@emotion/react',
        '@emotion/cache',
        '@emotion/styled',
        '@mui/material',
        '@mui/icons-material',
        'lucide-react',
        'framer-motion',
        '@supabase/supabase-js',
        '@supabase/ssr',
        'stylis',
        'stylis-plugin-rtl',
        'xlsx',
        'jspdf',
        'jspdf-autotable',
        'html-to-image',
        'algeria-locations'
      ]
    },
    build: {
      target: 'esnext',
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('xlsx')) {
                return 'vendor-xlsx';
              }
              if (id.includes('jspdf') || id.includes('html-to-image') || id.includes('canvg') || id.includes('jspdf-autotable')) {
                return 'vendor-pdf';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              if (id.includes('framer-motion')) {
                return 'vendor-motion';
              }
              if (id.includes('react') || id.includes('react-dom') || id.includes('@mui') || id.includes('@emotion')) {
                return 'vendor-react-ui';
              }
            }
          }
        }
      }
    },
    esbuild: {
      drop: command === 'build' ? ['console', 'debugger'] : [],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR === 'true' ? false : true,
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
