import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/**
 * Writes sw.js from sw/sw.template.js after the bundle is known:
 * the precache list holds every emitted file plus the static files from public/,
 * and the cache version is the app version plus a hash of all file contents.
 * So each deploy that changes anything gets a new cache, and an unchanged deploy keeps it.
 */
function serviceWorker(): Plugin {
  return {
    name: 'feder4web-service-worker',
    apply: 'build',
    enforce: 'post', // after Vite has emitted index.html
    generateBundle(_options, bundle) {
      const publicFiles = [
        'manifest.webmanifest',
        'favicon.svg',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-512.png',
        'icons/apple-touch-icon.png',
      ];
      const hash = createHash('sha256');
      const files = new Set<string>(['./', './index.html']);
      for (const [name, item] of Object.entries(bundle)) {
        if (name.endsWith('.map')) continue;
        files.add(`./${name}`);
        hash.update(name);
        hash.update(item.type === 'chunk' ? item.code : item.source);
      }
      for (const name of publicFiles) {
        files.add(`./${name}`);
        hash.update(readFileSync(new URL(`./public/${name}`, import.meta.url)));
      }
      const version = `${pkg.version}-${hash.digest('hex').slice(0, 10)}`;
      const source = readFileSync(new URL('./sw/sw.template.js', import.meta.url), 'utf8')
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify([...files].sort(), null, 2));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // Relative paths everywhere: the same build runs in any sub-directory
  // (example.com/feder4web/, netlusche.github.io/Feder4Web/) or at a domain root.
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    // CodeMirror's Markdown mode brings HTML/CSS/JS parsers for embedded code; cached once by the service worker.
    chunkSizeWarningLimit: 1600, // Mermaid's lazily loaded layout engine (ELK) is ~1.5 MB
  },
  plugins: [serviceWorker()],
});
