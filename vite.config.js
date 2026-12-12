import { defineConfig } from 'vite';

/** Puts the code, styles and every asset inside one HTML file, so the game opens with a double click. */
function singleFile() {
  return {
    name: 'single-file',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = Object.values(bundle).find((f) => f.fileName.endsWith('.html'));
      const js = Object.values(bundle).find((f) => f.type === 'chunk' && f.isEntry);
      const css = Object.values(bundle).filter((f) => f.fileName.endsWith('.css'));
      let page = String(html.source)
        .replace(/<script type="module"[^>]*><\/script>/, '')
        .replace(/<link rel="(stylesheet|modulepreload)"[^>]*>/g, '');
      const style = css.map((f) => f.source).join('\n');
      const code = js.code.replace(/<\/script/g, '<\\/script');
      page = page
        .replace('</head>', () => `<style>${style}</style>\n</head>`)
        .replace('</body>', () => `<script type="module">${code}</script>\n</body>`);
      for (const name of Object.keys(bundle)) delete bundle[name];
      this.emitFile({ type: 'asset', fileName: 'Tree Chopper.html', source: page });
    },
  };
}

/** The CrazyGames SDK. The file for a double click works without it. */
const sdkTag = () => ({ name: 'sdk', transformIndexHtml: () => [{ tag: 'script', attrs: { src: 'https://sdk.crazygames.com/crazygames-sdk-v3.js', async: true }, injectTo: 'head' }] });

// npm run build          one HTML file in play/
// npm run build:crazy    the folder for CrazyGames: small files that load one after the other
export default defineConfig(({ mode, command }) => {
  const crazy = mode === 'crazygames';
  return {
    base: './',
    publicDir: false,
    assetsInclude: ['**/*.glb'],
    server: { host: '127.0.0.1', port: 8765, strictPort: true },
    preview: { host: '127.0.0.1', port: 8790, strictPort: true },
    build: {
      outDir: crazy ? 'crazygames' : 'play',
      emptyOutDir: crazy,
      target: 'es2022',
      assetsInlineLimit: crazy ? 0 : () => true,
      cssCodeSplit: false,
      modulePreload: false,
      reportCompressedSize: false,
      chunkSizeWarningLimit: 60000,
    },
    plugins: crazy || command === 'serve' ? [sdkTag()] : [singleFile()],
  };
});
