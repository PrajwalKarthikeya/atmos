import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration for ATMOS (JavaScript + React)
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // Only scan our app entry HTML; ignore offline three.js-master example HTML files
    entries: ['index.html'],
  },
  server: {
    watch: {
      // Ignore the large offline Three.js reference repository so hot reload stays fast
      ignored: ['**/three.js-master/**', '**/three.js-master.zip'],
    },
  },
});
