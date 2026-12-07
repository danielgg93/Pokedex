export function buildEvolutionLine(catalog, pokemon) {
  const family = catalog.filter(entry => entry.evolutionChain === pokemon.evolutionChain);
  const ids = new Set(family.map(entry => entry.id));

  function buildStage(entry) {
    return {
      pokemon: entry,
      next: family.filter(child => child.evolvesFrom === entry.id).map(buildStage),
    };
  }

  return family.filter(entry => !ids.has(entry.evolvesFrom)).map(buildStage);
}
