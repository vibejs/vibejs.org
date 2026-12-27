import type { Locale } from './i18n.ts';

/** A heading of a docs page, for the "On this page" list. */
export interface Heading {
  depth: number;
  id: string;
  text: string;
}

/** What a `.md` import exports: the page rendered at build time and its h2/h3 headings. */
export interface DocModule {
  html: string;
  headings: Heading[];
}

export interface DocPage {
  path: string;
  title: string;
  description?: string;
}

export interface SidebarGroup {
  text: string;
  items: { text: string; link: string }[];
}

interface Index {
  pages: DocPage[];
  sidebar: SidebarGroup[];
}
// The sync script writes content/pages.json; a glob keeps it outside the TypeScript root.
const index = Object.values(
  import.meta.glob<Index>('../../content/pages.json', { eager: true, import: 'default' }),
)[0]!;

/** Every docs page, error pages included, in path order, with its English title. */
export const pages: readonly DocPage[] = index.pages;

const modules = import.meta.glob<DocModule>('../../content/**/*.md', { import: 'default' });
// The titles of translated pages, without loading the pages themselves.
const titles = import.meta.glob<string>(['../../content/tr/**/*.md', '../../content/ar/**/*.md'], {
  query: '?title',
  import: 'default',
  eager: true,
});
/** The Markdown file of a page in a locale, as the globs name it. */
export const file = (path: string, locale: Locale) =>
  locale === 'en' ? `../../content/${path}.md` : `../../content/${locale}/${path}.md`;

/** The content path of a `/v0/...` URL path: `/v0/` is `index`, `/v0/cli/` is `cli/index`. */
export function contentPath(segments: readonly string[]): string {
  const parts = segments.filter(Boolean);
  if (parts.length === 0) return 'index';
  const path = parts.join('/');
  return pages.some((page) => page.path === path) ? path : `${path}/index`;
}

/** The page at a content path, or undefined when there is none. */
export const findPage = (path: string): DocPage | undefined =>
  pages.find((page) => page.path === path);

/** Whether a page has a translation in a locale (English always does). */
export const isTranslated = (path: string, locale: Locale): boolean =>
  locale === 'en' || file(path, locale) in modules;

/** A page's title in a locale, or in English when it has no translation; undefined if no page. */
export function pageTitle(path: string, locale: Locale): string | undefined {
  const page = findPage(path);
  if (!page) return undefined;
  return (locale !== 'en' && titles[file(path, locale)]) || page.title;
}

// Repeating a finished import() still takes a frame, in which DocsPage would show its skeleton.
const loads = new Map<string, Promise<DocModule>>();

/** Loads a page's rendered HTML in a locale, or the English page when it has no translation. */
export function loadPage(path: string, locale: Locale): Promise<DocModule> | undefined {
  const name = file(path, isTranslated(path, locale) ? locale : 'en');
  const load = loads.get(name) ?? modules[name]?.();
  if (load) {
    loads.set(name, load);
    // A failed load is forgotten, so the next visit tries again.
    load.catch(() => loads.delete(name));
  }
  return load;
}

/**
 * Fills the `{name}` parts of an error page. The link of a production error carries their values as
 * its query. They are text, never HTML, and code examples stay as they are.
 */
export function fillValues(article: Element, query: Readonly<Record<string, unknown>>): void {
  const texts = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode as Text;
    if (text.parentElement!.closest('pre')) continue;
    text.data = text.data.replace(/\{(\w+)\}/g, (part, name: string) => {
      const value = Object.hasOwn(query, name) ? query[name] : part;
      return typeof value === 'string' ? value : part;
    });
  }
}

/** The sidebar groups in a locale; links are site paths under `/v0`, without a locale prefix. */
export function sidebar(locale: Locale): SidebarGroup[] {
  return index.sidebar.map((group) => {
    const items = group.items.map((item) => ({
      text: pageTitle(contentPath(item.link.split('/')), locale) ?? item.text,
      link: `/v0${item.link}`,
    }));
    // Beginners hit UI essentials first; the synced order puts Components ahead of it.
    if (group.text === 'UI') {
      const essentials = items.findIndex((item) => item.link === '/v0/ui/');
      if (essentials > 0) {
        const [page] = items.splice(essentials, 1);
        items.unshift(page!);
      }
    }
    return { text: group.text, items };
  });
}
