import { expect, it } from 'vitest';
import { search } from './search.ts';

it('ranks guides above error pages and finds codes', () => {
  expect(search('', 'en')).toEqual([]);
  expect(search('contracts', 'en')[0]!.path).toBe('server/contracts');
  expect(search('VIBE7103', 'tr')[0]!.path).toBe('errors/VIBE7103');
  expect(search('zzzz', 'en')).toEqual([]);
});

it('matches words from the body of a guide, not only its title', () => {
  // "virtual" appears in coming-from-vue prose, not in that page's title.
  // The ecosystem page also contains both words, and its path sorts first on a tie.
  const hits = search('virtual DOM', 'en').map((page) => page.path);
  expect(hits).toContain('guides/coming-from-vue');
  expect(hits[0]).not.toMatch(/^errors\//);
});

it('finds code names, and the page about a name before pages that mention it', () => {
  const hits = search('onMounted', 'en').map((page) => page.path);
  expect(hits[0]).toBe('ui/lifecycle');
  expect(hits).toContain('guides/coming-from-vue');
  expect(search('onMounted', 'tr')[0]!.path).toBe('ui/lifecycle');
  // Only in fenced code, and with a dash that Markdown stripping used to eat.
  expect(search('onBeforeUnmount(() => observer.disconnect())', 'en')[0]!.path).toBe(
    'ui/lifecycle',
  );
  expect(search('v-for', 'en').length).toBeGreaterThan(2);
});
