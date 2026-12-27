import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

// Puts all code and fonts into one HTML file that can be sent and opened anywhere.
const oneFile = {
  name: 'one-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const html = bundle['index.html'];
    for (const [name, item] of Object.entries(bundle)) {
      if (item.type === 'chunk') {
        html.source = html.source.replace(/<script type="module"[^>]*><\/script>/, '')
          .replace('</body>', () => `<script type="module">${item.code.replace(/<\/script/gi, '<\\/script')}</script></body>`);
      } else if (name.endsWith('.css')) {
        html.source = html.source.replace(/<link rel="stylesheet"[^>]*>/, '').replace('</head>', () => `<style>${item.source}</style></head>`);
      } else continue;
      delete bundle[name];
    }
  },
};

export default defineConfig({
  root: here('.'),
  publicDir: false,
  plugins: [react(), oneFile],
  resolve: { alias: { 'node:sqlite': here('./sqlite.js') } },
  build: {
    outDir: here('../release/demo'), emptyOutDir: true, target: 'es2022', cssCodeSplit: false, assetsInlineLimit: 1e8, modulePreload: false,
    commonjsOptions: { include: [/node_modules/, /\.cjs$/] },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
