// The static HTML of a page, drawn into the global document from the built index.html. Only
// scripts/prerender.ts and the tests import this module. main.ts replaces what it draws.
import { contentPath, findPage, isTranslated, loadPage } from './docs.ts';
import { applyLocale, localePath, splitLocale, t, type Locale } from './i18n.ts';
import { applyRouteMeta, titleOf } from './meta.ts';

/** The header of App.vibe, at the same height, with the logo alone. */
function draw(body: string): void {
  document.querySelector('#app')!.innerHTML = `
<header class="sticky top-0 z-30 border-b">
  <div class="mx-auto flex h-14 max-w-screen-xl items-center gap-4 px-4 sm:px-6">
    <a href="${localePath('/')}" class="flex items-center gap-2.5 font-semibold tracking-tight">
      <img src="/logo.png" alt="" width="28" height="28" class="size-7 rounded-md" />
      <span>vibe.js</span>
    </a>
  </div>
</header>
${body}`;
  // It says that the page needs JavaScript, which is no longer true.
  document.querySelector('body > noscript')?.remove();
}

/** The file that a static host serves at an address without redirecting: `/v0/` is its index.html. */
export const fileOf = (address: string): string =>
  address.endsWith('/') ? `${address}index.html` : `${address}.html`;

/** The Markdown file of a docs page, next to its HTML file. */
export const markdownOf = (address: string): string => fileOf(address).replace(/html$/, 'md');

/** Markdown for coding agents: its links to docs pages lead to their Markdown files. */
export const linkMarkdown = (text: string): string =>
  text.replace(/(?<=\(https:\/\/vibejs\.org)\/v0\/[^)#]*(?=[)#])/g, (address) =>
    address.endsWith('.txt') ? address : markdownOf(address),
  );

/** Draws a site address: its language, title and meta tags, and the text of a docs page. */
export async function drawPage(address: string): Promise<void> {
  const { locale, path } = splitLocale(address);
  applyLocale(locale);
  applyRouteMeta(address, titleOf(address));
  // The home page and the tutorial are not Markdown: the app draws them, as before.
  if (!path.startsWith('/v0')) return;
  const page = contentPath(path.slice(3).split('/'));
  if (!findPage(page)) throw new Error(`${address} is not a docs page`);
  const { html } = await loadPage(page, locale)!;
  const translated = isTranslated(page, locale);
  const notice = !translated
    ? t('docs.englishOnly')
    : locale !== 'en' && page === 'index'
      ? t('docs.localeCoverage')
      : '';
  // The wrappers of DocsPage.vibe, so nothing moves when the app takes over.
  draw(`<div class="mx-auto max-w-screen-xl lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:px-6 xl:grid-cols-[15rem_minmax(0,1fr)_13rem]">
  <div class="border-b px-4 py-2 lg:border-0"><div class="h-11"></div></div>
  <main class="min-w-0 px-4 pt-6 pb-16 sm:px-6 lg:px-0 lg:pt-10">
    ${notice && `<p class="bg-muted text-muted-foreground mb-6 max-w-3xl rounded-lg border px-4 py-2.5 text-sm">${notice}</p>`}
    <article class="doc"${translated ? '' : ' dir="ltr"'}>${html}</article>
  </main>
</div>`);
}

/** Draws the page that unknown addresses answer with; it has no address of its own. */
export function drawNotFound(locale: Locale): void {
  applyLocale(locale);
  document.title = titleOf(localePath('/404'));
  document
    .querySelectorAll('link[rel="canonical"], meta[property="og:url"]')
    .forEach((el) => el.remove());
  const links = [
    [localePath('/'), t('notFound.home')],
    [localePath('/v0/'), t('notFound.docs')],
    [localePath('/v0/guides/getting-started'), t('nav.getStarted')],
    [localePath('/v0/errors/'), t('docs.errorCodes')],
    ['/v0/llms.txt', 'llms.txt'],
  ];
  draw(`<main class="mx-auto max-w-xl px-4 py-20 sm:px-6">
  <h1 class="text-3xl font-semibold tracking-tight">${t('notFound.title')}</h1>
  <ul class="doc">${links.map(([href, text]) => `<li><a href="${href}">${text}</a></li>`).join('')}</ul>
</main>`);
}
