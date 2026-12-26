import { defineRoutes } from '@usevibejs/ui/router';
import { prefixOf, type Locale } from './i18n.ts';
import HomePage from './pages/HomePage.vibe';
import NotFoundPage from './pages/NotFoundPage.vibe';

const DocsPage = () => import('./pages/DocsPage.vibe');
const TutorialPage = () => import('./pages/TutorialPage.vibe');

/** The same pages under each locale prefix: none for English, `/tr` and `/ar` for the others. */
const localized = (code: Locale) => {
  const prefix = prefixOf(code);
  const name = (base: string) => (code === 'en' ? base : `${base}-${code}`);
  return [
    { path: prefix || '/', name: name('home'), component: HomePage },
    { path: `${prefix}/docs`, redirect: `${prefix}/v0/` },
    { path: `${prefix}/tutorial/:step?`, name: name('tutorial'), component: TutorialPage },
    { path: `${prefix}/v0/:path*`, name: name('docs'), component: DocsPage },
  ];
};

export const routes = defineRoutes([
  ...localized('en'),
  ...localized('tr'),
  ...localized('ar'),
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage },
]);
