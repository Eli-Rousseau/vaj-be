import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  publicDir: false,
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: 'public/react',
    rollupOptions: {
      input: 'src/fe/main.tsx',
      output: { entryFileNames: 'app.js', assetFileNames: 'app.[ext]' },
    },
    exclude: [
      '**/node_modules/**', 
      '**/.git/**',
      'src/be',
      'src/tests',
      '.vscode',
    ]
  },
});