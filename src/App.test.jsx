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

test('filters names and numbers while typing and paginates both views', async () => {
  const entries = Array.from({ length: 25 }, (_, index) => ({
    id: index + 1,
    name: index === 0 ? 'bulbasaur' : index === 24 ? 'pikachu' : `pokemon-${index + 1}`,
    sprites: {},
    types: [],
  }));

  vi.stubGlobal('fetch', vi.fn(async address => {
    const url = new URL(address);
    if (url.searchParams.has('offset')) {
      const offset = Number(url.searchParams.get('offset'));
      const limit = Number(url.searchParams.get('limit'));
      const results = entries.slice(offset, offset + limit).map(({ id, name }) => ({
        name, url: new URL(`${id}/`, url).href,
      }));
      return { ok: true, json: async () => ({ count: entries.length, results }) };
    }
    const id = Number(url.pathname.split('/').filter(Boolean).at(-1));
    const entry = entries[id - 1];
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
  }

  await search('o');
  expect(container.textContent).toContain('23 matches');

  await search('p');
  expect(container.textContent).toContain('24 matches');
  expect(container.textContent).not.toContain('bulbasaur');

  await search('a');
  expect(container.textContent).toContain('2 matches');
  expect(container.textContent).toContain('bulbasaur');

  await search(' PiKaChu ');
  expect(container.textContent).toContain('1 match');
  expect(container.textContent).toContain('pikachu');

  await search('0');
  expect(container.textContent).toContain('25 matches');
  await act(async () => button('Next').click());
  expect(container.textContent).toContain('Page 2 of 2');

  await search('#025');
  expect(fetch).toHaveBeenLastCalledWith('https://pokeapi.co/api/v2/pokemon/25/', expect.any(Object));

  await search('absent');
  expect(container.textContent).toContain('No Pokémon found');

  await act(async () => button('Browse all Pokémon').click());
  expect(input.value).toBe('');
  expect(container.textContent).toContain('Page 1 of 2');
});
