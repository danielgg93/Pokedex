const POKEMON_URL = 'https://pokeapi.co/api/v2/pokemon';

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    const error = new Error('Unable to load Pokémon data.');
    error.status = response.status;
    throw error;
  }

  return response.json();
}

export function searchPokemon(query, signal) {
  return fetchJson(`${POKEMON_URL}/${encodeURIComponent(query)}/`, signal);
}

export async function getPokemonPage(limit, offset, signal) {
  const { count, results } = await fetchJson(
    `${POKEMON_URL}/?limit=${limit}&offset=${offset}`,
    signal
  );
  const pokemon = await Promise.all(results.map(({ url }) => fetchJson(url, signal)));
  return { count, pokemon };
}
