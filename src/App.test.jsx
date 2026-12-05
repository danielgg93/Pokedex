import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import App from './App';

let container;
let root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

test('browses pages and returns to the same page after clearing a search', async () => {
  const entries = {
    1: { id: 1, name: 'bulbasaur', sprites: {}, types: [] },
    25: { id: 25, name: 'pikachu', sprites: {}, types: [] },
  };

  vi.stubGlobal('fetch', vi.fn(async address => {
    const url = new URL(address);
    if (url.searchParams.has('offset')) {
      const id = Number(url.searchParams.get('offset')) + 1;
      const results = [{ url: new URL(`${id}/`, url).href }];
      return { ok: true, json: async () => ({ count: 25, results }) };
    }
    const key = url.pathname.split('/').filter(Boolean).at(-1);
    const entry = entries[key === 'pikachu' ? 25 : key];
    return entry ? { ok: true, json: async () => entry } : { ok: false, status: 404 };
  }));

  function button(label) {
    return [...container.querySelectorAll('button')].find(element => element.textContent.trim() === label);
  }

  await act(async () => root.render(<App />));
  expect(container.textContent).toContain('bulbasaur');
  expect(button('Previous').disabled).toBe(true);

  await act(async () => button('Next').click());
  expect(container.textContent).toContain('Page 2 of 2');
  expect(button('Next').disabled).toBe(true);

  const input = container.querySelector('input');
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  async function search(value) {
    await act(async () => {
      setValue.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => container.querySelector('form').requestSubmit());
  }

  await search(' PiKaChu ');
  expect(container.textContent).toContain('1 Pokémon found');
  expect(container.textContent).toContain('pikachu');

  await search('#025');
  expect(fetch).toHaveBeenLastCalledWith('https://pokeapi.co/api/v2/pokemon/25/', expect.any(Object));

  await search('absent');
  expect(container.textContent).toContain('No Pokémon found');

  await act(async () => button('Browse all Pokémon').click());
  expect(input.value).toBe('');
  expect(container.textContent).toContain('Page 2 of 2');
});
