import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  base: './',
  plugins: [
    viteSingleFile(),
    {
      name: 'strip-external-manifest-for-singlefile',
      enforce: 'post',
      transformIndexHtml(html) {
        return html.replace(/<link\s+rel="manifest"[^>]*>\s*/i, '');
      },
    },
  ],
  build: {
    outDir: 'dist-single',
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
  },
});
