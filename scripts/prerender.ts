// Runs after `vite build`: writes one HTML file for each address in the sitemap, the 404 pages, and
// the English docs as Markdown with their index /llms.txt, into ui/dist. Vite loads the site's own
// modules, so pages render as they do in the app.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

const ui = join(dirname(fileURLToPath(import.meta.url)), '../ui');
const dist = join(ui, 'dist');
const shell = readFileSync(join(dist, 'index.html'), 'utf8');
const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
const addresses = [...sitemap.matchAll(/<loc>https:\/\/vibejs\.org([^<]+)<\/loc>/g)].map(
  (match) => match[1]!,
);
if (addresses.length === 0) throw new Error('ui/dist/sitemap.xml has no addresses');

/** Draws into a fresh copy of the built index.html and writes the result. */
async function write(name: string, draw: () => void | Promise<void>): Promise<void> {
  const dom = new JSDOM(shell);
  globalThis.document = dom.window.document;
  await draw();
  const file = join(dist, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, dom.serialize());
}

// theme.ts reads the document as soon as it is imported.
globalThis.document = new JSDOM(shell).window.document;
const vite = await createServer({
  root: ui,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
});
try {
  const { drawNotFound, drawPage, fileOf, linkMarkdown, markdownOf } = (await vite.ssrLoadModule(
    '/src/prerender.ts',
  )) as typeof import('../ui/src/prerender.ts');
  for (const address of addresses) await write(fileOf(address), () => drawPage(address));
  // A host serves the nearest 404.html above an unknown address.
  await write('404.html', () => drawNotFound('en'));
  await write('tr/404.html', () => drawNotFound('tr'));
  await write('ar/404.html', () => drawNotFound('ar'));
  for (const address of addresses.filter((one) => one.startsWith('/v0/'))) {
    const file = markdownOf(address);
    const text = readFileSync(join(ui, '../content', file.slice('/v0'.length)), 'utf8');
    writeFileSync(join(dist, file), linkMarkdown(text));
  }
  const index = linkMarkdown(readFileSync(join(dist, 'v0/llms.txt'), 'utf8'));
  for (const file of ['llms.txt', 'v0/llms.txt']) writeFileSync(join(dist, file), index);
} finally {
  await vite.close();
}
console.log(`prerendered ${addresses.length} pages`);
