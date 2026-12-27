import { afterEach, beforeEach, expect, it } from 'vitest';
import shell from '../index.html?raw';
import headers from '../public/_headers?raw';
import sitemap from '../public/sitemap.xml?raw';
import wrangler from '../../wrangler.jsonc?raw';
import { contentPath, findPage, pages } from './docs.ts';
import { applyLocale, splitLocale, t } from './i18n.ts';
import { drawNotFound, drawPage, fileOf, linkMarkdown, markdownOf } from './prerender.ts';

const head = (selector: string, attribute = 'content') =>
  document.head.querySelector(selector)?.getAttribute(attribute);

beforeEach(() => {
  const page = new DOMParser().parseFromString(shell, 'text/html');
  document.head.innerHTML = page.head.innerHTML;
  document.body.innerHTML = page.body.innerHTML;
});
afterEach(() => {
  applyLocale('en');
  document.head.innerHTML = '';
  document.body.innerHTML = '';
});

it('draws an error page with its text, title and canonical address', async () => {
  await drawPage('/v0/errors/VIBE2203');
  expect(document.querySelector('article h1')!.textContent).toBe('VIBE2203: v-for without key');
  expect(document.body.textContent).toContain('Add a unique, stable key');
  expect(document.title).toBe('v-for without key | vibe.js');
  expect(head('link[rel="canonical"]', 'href')).toBe('https://vibejs.org/v0/errors/VIBE2203');
  expect(head('meta[property="og:url"]')).toBe('https://vibejs.org/v0/errors/VIBE2203');
  expect(document.body.textContent).not.toContain('Turn on JavaScript');
});

it('draws a translated page in its language, and marks an untranslated one', async () => {
  await drawPage('/ar/v0/ui/routing');
  expect(document.documentElement.lang).toBe('ar');
  expect(document.documentElement.dir).toBe('rtl');
  expect(document.querySelector('article h1')!.textContent).toBe('التوجيه');
  expect(head('link[rel="canonical"]', 'href')).toBe('https://vibejs.org/ar/v0/ui/routing');
  await drawPage('/ar/v0/errors/VIBE2203');
  expect(document.querySelector('article')!.dir).toBe('ltr');
  expect(document.querySelector('main > p')!.textContent).toBe(t('docs.englishOnly'));
  await drawPage('/ar/v0/');
  expect(document.querySelector('main > p')!.textContent).toBe(t('docs.localeCoverage'));
});

it('escapes what it puts into the page', async () => {
  await drawPage('/v0/errors/VIBE1105');
  expect(document.head.innerHTML).toContain('<title>End of file after `&lt;` | vibe.js</title>');
  expect(document.title).toBe('End of file after `<` | vibe.js');
});

it('leaves the pages that are not Markdown to the app', async () => {
  await drawPage('/tr/tutorial/forms');
  expect(document.querySelector('#app')!.childElementCount).toBe(0);
  expect(document.title).toBe('Tarayıcıda öğren | vibe.js');
  expect(head('link[rel="canonical"]', 'href')).toBe('https://vibejs.org/tr/tutorial/forms');
});

it('knows every address of the sitemap, and answers 404 for the others', async () => {
  const addresses = [...sitemap.matchAll(/<loc>https:\/\/vibejs\.org([^<]+)<\/loc>/g)].map(
    (match) => splitLocale(match[1]!).path,
  );
  expect(addresses.length).toBeGreaterThan(pages.length * 3);
  const known = (path: string) =>
    path.startsWith('/v0')
      ? findPage(contentPath(path.slice(3).split('/')))
      : /^\/(tutorial(\/[\w-]+)?)?$/.test(path);
  expect(addresses.filter((path) => !known(path))).toEqual([]);
  await expect(drawPage('/v0/errors/VIBE9999')).rejects.toThrow('not a docs page');
  expect(wrangler).toContain('"not_found_handling": "404-page"');
});

it('names the file that a static host serves without a redirect', () => {
  expect(['/', '/tr', '/v0/', '/v0/ecosystem'].map(fileOf)).toEqual([
    '/index.html',
    '/tr.html',
    '/v0/index.html',
    '/v0/ecosystem.html',
  ]);
});

it('links Markdown files for agents, and leaves other links alone', () => {
  expect(['/v0/', '/v0/ui/', '/v0/ui/data'].map(markdownOf)).toEqual([
    '/v0/index.md',
    '/v0/ui/index.md',
    '/v0/ui/data.md',
  ]);
  const site = 'https://vibejs.org';
  expect(
    linkMarkdown(`[a](${site}/v0/ui/data#cache) [b](${site}/v0/guides/migrating-to-0.2)`),
  ).toBe(`[a](${site}/v0/ui/data.md#cache) [b](${site}/v0/guides/migrating-to-0.2.md)`);
  const other = `[c](${site}/v0/llms-full.txt) [d](${site}/tutorial) [e](https://example.com/v0/x)`;
  expect(linkMarkdown(other)).toBe(other);
});

it('allows the inline scripts of index.html in the security policy', async () => {
  const page = new DOMParser().parseFromString(shell, 'text/html');
  const scripts = [
    ...[...page.querySelectorAll('script:not([src])')].map((script) => script.textContent),
    ...[...page.querySelectorAll('[onload]')].map((el) => el.getAttribute('onload')!),
  ];
  expect(scripts).toHaveLength(2);
  for (const script of scripts) {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(script));
    expect(headers).toContain(`'sha256-${btoa(String.fromCharCode(...new Uint8Array(hash)))}'`);
  }
});

it('draws a not-found page that has links but no address of its own', () => {
  drawNotFound('tr');
  expect(document.title).toBe('Sayfa bulunamadı | vibe.js');
  expect(document.querySelector('h1')!.textContent).toBe('Böyle bir sayfa yok.');
  expect(document.querySelector('a[href="/tr/v0/errors/"]')).not.toBeNull();
  expect(head('link[rel="canonical"]', 'href')).toBeUndefined();
  expect(head('meta[property="og:url"]')).toBeUndefined();
});
