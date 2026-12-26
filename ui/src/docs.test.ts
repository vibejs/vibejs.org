import { expect, it } from 'vitest';
import {
  contentPath,
  findPage,
  isTranslated,
  loadPage,
  pages,
  pageTitle,
  sidebar,
} from './docs.ts';

it('maps URL segments to content paths, index pages included', () => {
  expect(contentPath([])).toBe('index');
  expect(contentPath(['guides', 'tutorial'])).toBe('guides/tutorial');
  expect(contentPath(['errors'])).toBe('errors/index');
  expect(contentPath(['cli', ''])).toBe('cli/index');
});

it('knows every page and links the sidebar under /v0', () => {
  expect(pages.length).toBeGreaterThan(250);
  expect(findPage('errors/VIBE7103')?.title).toBe('Unsupported router option');
  expect(findPage('nope')).toBeUndefined();
  expect(sidebar('en')[0]!.items[0]).toEqual({
    text: 'Getting started',
    link: '/v0/guides/getting-started',
  });
  expect(sidebar('en').find((group) => group.text === 'UI')!.items[0]).toEqual({
    text: 'UI essentials',
    link: '/v0/ui/',
  });
});

it('titles pages in a locale and falls back to English', () => {
  expect(isTranslated('ui/routing', 'tr')).toBe(true);
  expect(isTranslated('errors/VIBE7103', 'tr')).toBe(false);
  expect(pageTitle('errors/VIBE7103', 'ar')).toBe('Unsupported router option');
  expect(pageTitle('ui/routing', 'tr')).not.toBe('Routing');
  expect(pageTitle('nope', 'tr')).toBeUndefined();
});

it('loads a page rendered at build time, with site links turned into paths', async () => {
  const page = await loadPage('ui/routing', 'en')!;
  expect(page.html).toContain('<h1>Routing</h1>');
  expect(page.html).toContain('href="/v0/errors/VIBE7103"');
  expect(page.html).not.toContain('https://vibejs.org/v0/');
  expect(page.headings[0]).toEqual({ depth: 2, id: 'routes', text: 'Routes' });
  expect(loadPage('nope', 'en')).toBeUndefined();
});

it('turns absolute tutorial and home links into site paths', async () => {
  const page = await loadPage('index', 'tr')!;
  expect(page.html).toContain('href="/tutorial"');
  expect(page.html).not.toContain('https://vibejs.org/tutorial');
  expect(page.html).not.toContain('https://vibejs.org/v0/');
});

it('keeps the English anchors in translated pages', async () => {
  const page = await loadPage('ui/routing', 'tr')!;
  expect(page.headings[0]!.id).toBe('routes');
  expect(page.html).not.toContain('{#');
  const fallback = await loadPage('errors/VIBE7103', 'tr')!;
  expect(fallback.html).toContain('VIBE7103');
});

it('lists the ecosystem page, with install commands only for published packages', async () => {
  expect(sidebar('en').find((group) => group.text === 'Ecosystem')!.items[0]).toEqual({
    text: 'Ecosystem',
    link: '/v0/ecosystem',
  });
  const page = await loadPage('ecosystem', 'en')!;
  const text = page.html.replace(/<[^>]+>/g, '');
  expect(page.html).toContain('<h1>Ecosystem</h1>');
  expect(text).toContain('npm install @usevibejs/ui');
  expect(text).toContain('pnpm add @usevibejs/auth better-auth');
  expect(text).toContain('pnpm create vibejs my-app --preset saas');
  expect(text).toContain('(coming)');
  expect(text).not.toContain('pnpm add @usevibejs/flags');
  expect(text).not.toContain('pnpm add @usevibejs/billing');
});
