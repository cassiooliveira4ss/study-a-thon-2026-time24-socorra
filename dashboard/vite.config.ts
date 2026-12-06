import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('recharts')) return 'recharts';
          if (id.includes('d3-') || id.includes('victory-vendor')) return 'd3-vendor';
          if (id.includes('lucide-react')) return 'icons';
          if (id.includes('@svg-maps')) return 'brazil-map';
          return undefined;
        },
      },
    },
  },
});
