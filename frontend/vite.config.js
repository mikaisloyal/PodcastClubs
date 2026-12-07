import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, every request to /api/... is forwarded to Django on port 8000.
// The browser sees one origin, so Django does not need CORS settings for local work.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
});
