let catalogRequest;

async function fetchCatalog() {
  const response = await fetch(import.meta.env.BASE_URL + 'kanto.json');
  if (!response.ok) throw new Error('Unable to load the Kanto Pokédex.');
  return response.json();
}

export function loadPokemonCatalog() {
  catalogRequest ??= fetchCatalog().catch(error => {
    catalogRequest = undefined;
    throw error;
  });
  return catalogRequest;
}

export function normalizeQuery(value) {
  return value.trim().toLowerCase().replace(/^#(?=\d)/, '').replace(/\s+/g, '-');
}

export function filterPokemon(entries, query) {
  if (!query) return entries;
  if (/^\d+$/.test(query)) {
    return entries.filter(({ id }) => String(id).padStart(3, '0').includes(query));
  }
  return entries.filter(({ name }) => name.includes(query));
}
