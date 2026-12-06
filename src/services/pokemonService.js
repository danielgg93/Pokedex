const POKEMON_URL = 'https://pokeapi.co/api/v2/pokemon';
const INDEX_BATCH_SIZE = 2000;
let catalogPromise;

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Unable to load Pokémon data.');
  return response.json();
}

function readPage(limit, offset, signal) {
  return fetchJson(`${POKEMON_URL}/?limit=${limit}&offset=${offset}`, signal);
}

async function loadCards(entries, signal) {
  signal.throwIfAborted();
  return Promise.all(entries.map(({ url }) => fetchJson(url, signal)));
}

async function loadCatalog() {
  const catalog = [];
  let count;
  do {
    const page = await readPage(INDEX_BATCH_SIZE, catalog.length);
    count = page.count;
    catalog.push(...page.results);
    if (!page.results.length) break;
  } while (catalog.length < count);
  return catalog;
}

function getCatalog() {
  catalogPromise ??= loadCatalog().catch(error => {
    catalogPromise = undefined;
    throw error;
  });
  return catalogPromise;
}

export async function searchPokemonPage(query, limit, offset, signal) {
  const catalog = await getCatalog();
  const isNumber = /^\d+$/.test(query);
  const matches = catalog.filter(({ name, url }) => {
    if (!isNumber) return name.includes(query);
    const id = new URL(url).pathname.split('/').filter(Boolean).at(-1);
    return id.padStart(3, '0').includes(query);
  });
  const pokemon = await loadCards(matches.slice(offset, offset + limit), signal);
  return { count: matches.length, pokemon };
}

async function getPokemonPage(limit, offset, signal) {
  const { count, results } = await readPage(limit, offset, signal);
  const pokemon = await loadCards(results, signal);
  return { count, pokemon };
}

export function createPokemonPageCache(pageSize) {
  const pages = new Map();

  return {
    read(page) {
      return pages.get(page)?.data;
    },

    load(page) {
      const cached = pages.get(page);
      if (cached) return cached.request;

      const controller = new AbortController();
      const entry = { controller };
      entry.request = getPokemonPage(pageSize, page * pageSize, controller.signal)
        .then(data => {
          entry.data = data;
          return data;
        })
        .catch(error => {
          if (pages.get(page) === entry) pages.delete(page);
          throw error;
        });
      pages.set(page, entry);
      return entry.request;
    },

    clear() {
      for (const { controller } of pages.values()) controller.abort();
      pages.clear();
    },
  };
}

export function getPokemonSpecies(url, signal) {
  return fetchJson(url, signal);
}

export async function getEvolutionChain(url, currentPokemon, currentSpecies, signal) {
  const { chain } = await fetchJson(url, signal);

  async function getProfile(species) {
    const isCurrentSpecies = species.url === currentPokemon.species.url;
    if (isCurrentSpecies && currentPokemon.is_default) {
      return { pokemon: currentPokemon, species: currentSpecies };
    }

    try {
      const data = isCurrentSpecies ? currentSpecies : await getPokemonSpecies(species.url, signal);
      const variety = data.varieties?.find(entry => entry.is_default);
      if (!variety) return null;
      const pokemon = await fetchJson(variety.pokemon.url, signal);
      return { pokemon, species: data };
    } catch {
      return null;
    }
  }

  async function addSprites(stage) {
    const [profile, evolvesTo] = await Promise.all([
      getProfile(stage.species),
      Promise.all(stage.evolves_to.map(addSprites)),
    ]);
    const sprites = profile?.pokemon.sprites;
    const sprite = sprites?.front_default || sprites?.other?.['official-artwork']?.front_default;
    return { ...stage, profile, sprite, evolves_to: evolvesTo };
  }

  return addSprites(chain);
}
