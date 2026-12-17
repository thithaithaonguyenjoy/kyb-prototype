import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site from /kyb-prototype/
export default defineConfig({
  base: '/kyb-prototype/',
  plugins: [react()],
});
