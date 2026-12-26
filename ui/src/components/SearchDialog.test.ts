import { createMemoryHistory, createRouter } from '@usevibejs/ui/router';
import { mount } from '@usevibejs/ui/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { routes } from '../routes.ts';
import SearchDialog from './SearchDialog.vibe';

beforeEach(() => {
  // jsdom has no showModal().
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
});
afterEach(() => {
  vi.doUnmock('../search.ts');
  vi.resetModules();
});

async function openDialog() {
  const router = createRouter({ history: createMemoryHistory(), routes });
  const wrapper = mount(SearchDialog, { props: { open: false }, plugins: [router] });
  await wrapper.setProps({ open: true });
  return wrapper;
}

it('loads the index when it first opens, then finds a code name', { timeout: 20_000 }, async () => {
  const wrapper = await openDialog();
  expect(wrapper.get('[role="status"]').text()).toBe('Loading the search index…');
  await wrapper.get('input').setValue('onMounted');
  await vi.waitFor(() => expect(wrapper.get('[role="option"]').text()).toContain('Lifecycle'), {
    timeout: 15_000,
  });
  expect(wrapper.find('[role="status"]').exists()).toBe(false);
});

it('says so when the index cannot load', async () => {
  vi.doMock('../search.ts', () => {
    throw new Error('offline');
  });
  const wrapper = await openDialog();
  await vi.waitFor(() =>
    expect(wrapper.get('[role="alert"]').text()).toContain('Search could not load.'),
  );
});
