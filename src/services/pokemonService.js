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

export async function getPokemonPage(limit, offset, signal) {
  const { count, results } = await readPage(limit, offset, signal);
  const pokemon = await loadCards(results, signal);
  return { count, pokemon };
}

export function getPokemonSpecies(url, signal) {
  return fetchJson(url, signal);
}

export async function getEvolutionChain(url, currentPokemon, currentSpecies, signal) {
  const { chain } = await fetchJson(url, signal);

  async function getSprite(species) {
    const isCurrentSpecies = species.url === currentPokemon.species.url;
    if (isCurrentSpecies && currentPokemon.is_default && currentPokemon.sprites.front_default) {
      return currentPokemon.sprites.front_default;
    }

    try {
      const data = isCurrentSpecies ? currentSpecies : await getPokemonSpecies(species.url, signal);
      const variety = data.varieties?.find(entry => entry.is_default);
      if (!variety) return null;
      const { sprites } = await fetchJson(variety.pokemon.url, signal);
      return sprites.front_default || sprites.other?.['official-artwork']?.front_default;
    } catch {
      return null;
    }
  }

  async function addSprites(stage) {
    const [sprite, evolvesTo] = await Promise.all([
      getSprite(stage.species),
      Promise.all(stage.evolves_to.map(addSprites)),
    ]);
    return { ...stage, sprite, evolves_to: evolvesTo };
  }

  return addSprites(chain);
}
