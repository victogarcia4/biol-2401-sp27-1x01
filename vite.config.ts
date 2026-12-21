import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const rootDir = import.meta.dirname;
  return {
    base: '/',
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-firebase',
                test: /[\\/]node_modules[\\/](firebase|@firebase)[\\/]/,
              },
              {
                name: 'vendor-react',
                test: /[\\/]node_modules[\\/](react|react-dom|lucide-react)[\\/]/,
              },
            ],
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs still resolve
      // in production builds, and strips all raw CSV/HTML attachments
      // (including *GradesExport*.csv) from dist/assets/aistudio/ so only
      // public brand/credit images are deployed to Netlify.
      {
        name: 'prepare-netlify-dist-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const distAiStudioAssets = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(distAiStudioAssets)) {
            for (const file of fs.readdirSync(distAiStudioAssets)) {
              const lower = file.toLowerCase();
              if (
                lower.includes('gradesexport') ||
                lower.endsWith('.csv') ||
                lower.endsWith('.html')
              ) {
                fs.rmSync(path.join(distAiStudioAssets, file), {force: true});
              }
            }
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
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
