import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    base: '/1D100/',
    server: {
        proxy: {
            '/api': {
                target: 'https://api.mistlane.top',
                changeOrigin: true,
                secure: true,
            },
        },
    },
});