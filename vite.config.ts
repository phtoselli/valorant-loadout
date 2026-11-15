import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the static build works from any folder / GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5180 },
});
