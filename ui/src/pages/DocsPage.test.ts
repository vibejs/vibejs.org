import { createMemoryHistory, createRouter } from '@usevibejs/ui/router';
import { mount } from '@usevibejs/ui/testing';
import { expect, it, vi } from 'vitest';
import { routes } from '../routes.ts';
import DocsPage from './DocsPage.vibe';

vi.mock(import('../docs.ts'), async (original) => ({
  ...(await original()),
  loadPage: () => Promise.reject(new Error('offline')),
}));

it('says that a page could not load', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push('/v0/ui/data');
  const wrapper = mount(DocsPage, { plugins: [router] });
  await vi.waitFor(() =>
    expect(wrapper.get('[role=alert]').text()).toMatch(/^This page could not load/),
  );
  expect(wrapper.find('article').exists()).toBe(false);
});
