import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    // Serve AERIA Site Intelligence workspace under /app/ while the
    // copied Product_Build showcase landing site owns the root /.
    base: '/app/',
    build: {
      outDir: 'dist/app',
      emptyOutDir: false,
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'assemble-unified-dist',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distRoot = path.resolve(import.meta.dirname, 'dist');
          const distApp = path.resolve(distRoot, 'app');
          const showcaseDist = path.resolve(import.meta.dirname, 'product-build-site/dist');
          const srcAssets = path.resolve(import.meta.dirname, 'public/assets');
          const srcBrand = path.resolve(import.meta.dirname, 'public/brand');
          const srcImages = path.resolve(import.meta.dirname, 'public/images');

          // 1. Copy freshly built Product_Build static export into dist/ root
          if (fs.existsSync(showcaseDist)) {
            fs.cpSync(showcaseDist, distRoot, { recursive: true, force: true });
          }

          // 2. Ensure shared root paths (/assets/aeria/*, /brand/*, /images/*) exist at dist/ root
          if (fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, path.resolve(distRoot, 'assets'), { recursive: true, force: true });
          }
          if (fs.existsSync(srcBrand)) {
            fs.cpSync(srcBrand, path.resolve(distRoot, 'brand'), { recursive: true, force: true });
          }
          if (fs.existsSync(srcImages)) {
            fs.cpSync(srcImages, path.resolve(distRoot, 'images'), { recursive: true, force: true });
            fs.cpSync(srcImages, path.resolve(distApp, 'images'), { recursive: true, force: true });
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
