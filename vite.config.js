import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
    plugins: [react()],
    server: { port: 5173, host: true },
    build: {
        chunkSizeWarningLimit: 800,
        rollupOptions: {
            output: {
                manualChunks: {
                    'react-vendor': ['react', 'react-dom'],
                    'motion-vendor': ['framer-motion'],
                    'chart-vendor': ['recharts'],
                    'icon-vendor': ['lucide-react'],
                    'data-vendor': ['@supabase/supabase-js', '@tanstack/react-query'],
                },
            },
        },
    },
});
