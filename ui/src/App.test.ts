import { createMemoryHistory, createRouter } from '@usevibejs/ui/router';
import { flushPromises, mount } from '@usevibejs/ui/testing';
import { expect, it, vi } from 'vitest';
import App from './App.vibe';
import { routes } from './routes.ts';

async function render(path: string) {
  const router = createRouter({ history: createMemoryHistory(), routes });
  const wrapper = mount(App, { plugins: [router] });
  await router.push(path);
  await flushPromises();
  return { wrapper, router };
}

it('renders the home page with the live counter', async () => {
  const { wrapper } = await render('/');
  expect(wrapper.text()).toContain('vibe.js');
  expect(wrapper.text()).toContain('Ecosystem');
  expect(wrapper.get('h1').text()).toBe('If the check passes, both sides agree.');
  expect(wrapper.text()).toContain('@usevibejs');
  const button = wrapper.findAll('button').find((b) => b.text().startsWith('Tapped'))!;
  await button.trigger('click');
  expect(button.text()).toBe('Tapped 1 times');
});

it('renders a docs page and its title', async () => {
  const { wrapper } = await render('/v0/ui/routing');
  // The page chunk loads after the navigation; wait for it to render.
  await vi.waitFor(() => expect(wrapper.get('.doc h1').text()).toBe('Routing'), {
    timeout: 10_000,
  });
});

it('shows the values of an error link as text', async () => {
  const { wrapper } = await render('/v0/errors/VIBE5206?key=%3Cimg%20src%3Dx%3E');
  await vi.waitFor(() => expect(wrapper.get('.doc blockquote').text()).toContain('<img src=x>'), {
    timeout: 10_000,
  });
  expect(wrapper.get('.doc').text()).not.toContain('{key}');
  expect(wrapper.find('.doc img').exists()).toBe(false);
});

it('shows a not-found page for unknown paths', async () => {
  const { wrapper } = await render('/nope');
  expect(wrapper.get('h1').text()).toBe('This page does not exist.');
});
