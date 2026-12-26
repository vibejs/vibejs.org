import { file, pages, pageTitle, type DocPage } from './docs.ts';
import type { Locale } from './i18n.ts';

// The text of every page: only the search dialog imports this module, so it stays its own chunk.
const rawMarkdown = import.meta.glob<string>('../../content/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Strips Markdown noise so search matches the words and code names a reader would see. */
function searchable(markdown: string): string {
  return markdown
    .replace(/^\s*```.*$/gm, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
    .replace(/\{#[\w-]+\}/g, ' ')
    .replace(/^\s*(?:>|#+)\s/gm, ' ')
    .replace(/`|\*\*/g, '')
    .toLowerCase();
}

const bodies = new Map(
  Object.entries(rawMarkdown).map(([key, text]) => [key, searchable(text)] as const),
);

/** Pages whose title, path, description or body matches every word of the query. */
export function search(query: string, locale: Locale, limit = 12): DocPage[] {
  // Plain lowercasing: Turkish rules would turn the I of VIBE into a dotless ı.
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const score = (page: DocPage): number => {
    const title = (pageTitle(page.path, locale) ?? page.title).toLowerCase();
    const body = bodies.get(file(page.path, locale)) ?? bodies.get(file(page.path, 'en')) ?? '';
    const haystack = `${title} ${page.title.toLowerCase()} ${page.path.toLowerCase()} ${(page.description ?? '').toLowerCase()} ${body}`;
    if (!words.every((word) => haystack.includes(word))) return 0;
    const base = words.reduce((sum, word) => {
      if (title.startsWith(word)) return sum + 3;
      if (title.includes(word)) return sum + 2;
      if (
        page.path.toLowerCase().includes(word) ||
        (page.description ?? '').toLowerCase().includes(word)
      )
        return sum + 1.5;
      // The page that says a name most often is the one about it; still below a path match.
      return sum + 1 + Math.min(body.split(word).length - 1, 8) / 20;
    }, 0);
    // A guide outranks an error page with the same words, unless the query is the code itself.
    const code = /^errors\/(.+)/.exec(page.path)?.[1]!.toLowerCase();
    return code && !words.includes(code) ? base - 0.5 : base;
  };
  return pages
    .map((page) => ({
      page: { ...page, title: pageTitle(page.path, locale) ?? page.title },
      score: score(page),
    }))
    .filter((hit) => hit.score > 0)
    .toSorted((a, b) => b.score - a.score || a.page.path.localeCompare(b.page.path))
    .slice(0, limit)
    .map((hit) => hit.page);
}
