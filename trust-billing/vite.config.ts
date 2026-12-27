import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative paths, because the app is opened from a file and not a web server.
export default defineConfig({ base: './', plugins: [react()] });
