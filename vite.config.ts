import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GEMINI_API_KEY is provided to the client through Vite's native env system:
// set VITE_GEMINI_API_KEY in .env.local (see .env.example). Vite exposes only
// VITE_*-prefixed variables via import.meta.env.
export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    }
  }
});
