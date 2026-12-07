import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import App from './App';
import catalog from '../public/kanto.json';

// jsdom exposes the dialog element without its native modal methods.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

let container;
let root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('innerWidth', 1440);
  vi.stubGlobal('innerHeight', 900);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

test('loads Kanto once and reuses it for browsing, search, and evolution details', async () => {
  const request = vi.fn(async () => ({ ok: true, json: async () => catalog }));
  vi.stubGlobal('fetch', request);

  function button(label) {
    return [...container.querySelectorAll('button')].find(element => element.textContent.trim() === label);
  }

  await act(async () => root.render(<App />));
  expect(catalog.map(({ id }) => id)).toEqual(Array.from({ length: 151 }, (_, index) => index + 1));
  expect(container.querySelectorAll('.pokemon-card')).toHaveLength(54);
  expect(container.querySelector('.brand-credit').textContent).toBe('Made by Daniel Gomez');
  expect(button('Previous').disabled).toBe(true);

  await act(async () => button('Next').click());
  expect(container.textContent).toContain('Page 2 of 3');
  await act(async () => {
    container.querySelector('#pokedex-page').value = '3';
    container.querySelector('.page-picker').requestSubmit();
  });
  expect(button('Next').disabled).toBe(true);
  expect(button('mew')).toBeDefined();

  const input = container.querySelector('#pokemon-search');
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  async function search(value) {
    await act(async () => {
      setValue.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  await search('#025');
  expect(container.querySelectorAll('.pokemon-card')).toHaveLength(1);
  await act(async () => button('pikachu').click());
  const dialog = container.querySelector('dialog');
  expect(dialog.open).toBe(true);
  expect(dialog.textContent).toContain('0.4 m');
  expect(dialog.querySelector('.details-art img').src).toMatch(/^data:image\/png;base64,/);
  expect(dialog.querySelector('.evolution-card[aria-current]').textContent).toBe('pikachu');
  expect(dialog.textContent).not.toContain('pichu');
  await act(async () => button('raichu').click());
  expect(dialog.querySelector('h2').textContent).toBe('raichu');
  expect(dialog.querySelector('.evolution-card[aria-current]').textContent).toBe('raichu');
  await act(async () => button('Close').click());
  expect(container.querySelector('dialog')).toBeNull();

  await search('chikorita');
  expect(container.textContent).toContain('No Pokémon found');
  await act(async () => button('Browse all Pokémon').click());
  expect(input.value).toBe('');
  expect(container.textContent).toContain('Page 1 of 3');
  expect(request).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/kanto\.json$/));
});
