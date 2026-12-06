import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import App from './App';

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
  const entries = Array.from({ length: 26 }, (_, index) => ({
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
  expect(container.querySelectorAll('.pokemon-card')).toHaveLength(25);
  expect(container.querySelector('.brand-credit').textContent).toBe('Made by Daniel Gomez');
  const pageRequests = offset => fetch.mock.calls.filter(([url]) => {
    const params = new URL(url).searchParams;
    return params.get('limit') === '25' && params.get('offset') === String(offset);
  });
  expect(pageRequests(25)).toHaveLength(1);

  await act(async () => button('Next').click());
  expect(container.textContent).toContain('Page 2 of 2');
  expect(button('Next').disabled).toBe(true);
  expect(pageRequests(25)).toHaveLength(1);
  await act(async () => button('Previous').click());
  expect(container.querySelectorAll('.pokemon-card')).toHaveLength(25);
  expect(pageRequests(0)).toHaveLength(1);

  const input = container.querySelector('input');
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  async function search(value) {
    await act(async () => {
      setValue.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  await search('o');
  expect(container.textContent).toContain('24 matches');

  await search('p');
  expect(container.textContent).toContain('25 matches');
  expect(container.textContent).not.toContain('bulbasaur');

  await search('a');
  expect(container.textContent).toContain('2 matches');
  expect(container.textContent).toContain('bulbasaur');

  await search(' PiKaChu ');
  expect(container.textContent).toContain('1 match');
  expect(container.textContent).toContain('pikachu');

  await search('0');
  expect(container.textContent).toContain('26 matches');
  await act(async () => {
    container.querySelector('#pokedex-page').value = '2';
    container.querySelector('.page-picker').requestSubmit();
  });
  expect(container.textContent).toContain('Page 2 of 2');

  await search('#025');
  expect(fetch).toHaveBeenLastCalledWith('https://pokeapi.co/api/v2/pokemon/25/', expect.any(Object));

  await search('absent');
  expect(container.textContent).toContain('No Pokémon found');

  await act(async () => button('Browse all Pokémon').click());
  expect(input.value).toBe('');
  expect(container.textContent).toContain('Page 1 of 2');
});

test('opens a card, follows an evolution sprite, and closes the modal', async () => {
  const api = 'https://pokeapi.co/api/v2';
  const pikachu = {
    id: 25,
    name: 'pikachu',
    height: 4,
    weight: 60,
    is_default: true,
    sprites: {
      front_default: 'https://example.com/pikachu-sprite.png',
      other: { 'official-artwork': { front_default: 'https://example.com/pikachu-artwork.png' } },
    },
    types: [{ type: { name: 'electric' } }],
    stats: [{ base_stat: 90, stat: { name: 'speed' } }],
    abilities: [{ ability: { name: 'static' } }],
    moves: [{ move: { name: 'thunder-shock' } }],
    species: { name: 'pikachu', url: `${api}/pokemon-species/25/` },
  };
  const responses = {
    '/api/v2/pokemon/': { count: 1, results: [{ url: `${api}/pokemon/25/` }] },
    '/api/v2/pokemon/25/': pikachu,
    '/api/v2/pokemon-species/25/': {
      flavor_text_entries: [
        { language: { name: 'es' }, flavor_text: 'Spanish text' },
        { language: { name: 'en' }, flavor_text: 'It stores electricity.' },
      ],
      evolution_chain: { url: `${api}/evolution-chain/10/` },
    },
    '/api/v2/pokemon-species/26/': {
      flavor_text_entries: [{ language: { name: 'en' }, flavor_text: 'Its tail discharges electricity.' }],
      varieties: [{ is_default: true, pokemon: { url: `${api}/pokemon/26/` } }],
    },
    '/api/v2/pokemon/26/': {
      id: 26, name: 'raichu', height: 8, weight: 300,
      sprites: { front_default: 'https://example.com/raichu-sprite.png' },
      types: [{ type: { name: 'electric' } }],
    },
    '/api/v2/evolution-chain/10/': {
      chain: {
        species: { name: 'pikachu', url: `${api}/pokemon-species/25/` },
        evolves_to: [{ species: { name: 'raichu', url: `${api}/pokemon-species/26/` }, evolves_to: [] }],
      },
    },
  };
  vi.stubGlobal('fetch', vi.fn(async url => ({
    ok: true,
    json: async () => responses[new URL(url).pathname],
  })));

  await act(async () => root.render(<App />));
  const card = container.querySelector('.pokemon-card-button');
  expect(card.textContent.trim()).toBe('pikachu');
  await act(async () => card.click());

  const dialog = container.querySelector('dialog');
  expect(dialog.open).toBe(true);
  expect(dialog.textContent).toContain('It stores electricity.');
  expect(dialog.textContent).not.toContain('Spanish text');
  expect(dialog.textContent).toContain('0.4 m');
  expect(dialog.querySelector('.details-art img').src).toContain('pikachu-artwork.png');
  expect([...dialog.querySelectorAll('.evolution-card img')].map(img => img.src)).toEqual([
    'https://example.com/pikachu-sprite.png',
    'https://example.com/raichu-sprite.png',
  ]);
  expect(dialog.querySelector('.evolution-card[aria-current]').textContent).toContain('pikachu');
  expect(dialog.textContent).toContain('raichu');
  for (const removed of ['Base stats', 'Abilities', 'Moves', 'Forms']) {
    expect(dialog.textContent).not.toContain(removed);
  }

  expect(dialog.querySelector('.details-hero').firstElementChild.className).toBe('details-art');
  await act(async () => [...dialog.querySelectorAll('button.evolution-card')]
    .find(button => button.textContent === 'raichu').click());
  expect(dialog.open).toBe(true);
  expect(dialog.querySelector('h2').textContent).toBe('raichu');
  expect(dialog.querySelector('.details-art img').src).toContain('raichu-sprite.png');
  expect(dialog.textContent).toContain('Its tail discharges electricity.');
  expect(dialog.textContent).toContain('0.8 m');
  expect(dialog.querySelector('.evolution-card[aria-current]').textContent).toBe('raichu');

  await act(async () => dialog.querySelector('.details-close').click());
  expect(container.querySelector('dialog')).toBeNull();
});
