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
                name: 'projeto-dnd',
                short_name: 'projeto-dnd',
                description: 'Ferramentas de D&D 5ª edição em português',
                theme_color: '#006bc4',
                background_color: '#0f172a',
                display: 'standalone',
                lang: 'pt-BR',
                start_url: '/',
                icons: [
                    { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                    { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
                ],
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png}'],
                maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
                runtimeCaching: [
                    {
                        urlPattern: /\/data\/.*\.json$/i,
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'dnd-data-v1',
                            expiration: { maxEntries: 500, maxAgeSeconds: 60 * 60 * 24 * 90 },
                            cacheableResponse: { statuses: [0, 200] },
                        },
                    },
                ],
            },
        }),
    ],
    resolve: {
        alias: {
            '@': new URL('./src', import.meta.url).pathname,
        },
    },
    build: {
        outDir: 'dist',
        sourcemap: true,
        rollupOptions: {
            output: {
                manualChunks: function (id) {
                    if (
                        id.includes('node_modules/react') ||
                        id.includes('node_modules/react-dom') ||
                        id.includes('node_modules/react-router-dom') ||
                        id.includes('node_modules/zustand')
                    ) {
                        return 'vendor';
                    }
                    if (
                        id.includes('node_modules/lucide-react') ||
                        id.includes('node_modules/clsx') ||
                        id.includes('node_modules/tailwind-merge') ||
                        id.includes('node_modules/framer-motion')
                    ) {
                        return 'ui';
                    }
                },
            },
        },
    },
    server: {
        port: 5173,
        open: true,
    },
});
