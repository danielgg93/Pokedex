import { useEffect, useState } from 'react';
import { loadPokemonCatalog } from '../services/pokemonService';

const pending = { entries: [], loading: true, error: null };

export function usePokemonCatalog(loadCatalog = loadPokemonCatalog) {
  const [attempt, setAttempt] = useState(0);
  const [catalog, setCatalog] = useState(pending);

  useEffect(() => {
    let active = true;
    loadCatalog().then(
      entries => { if (active) setCatalog({ entries, loading: false, error: null }); },
      () => { if (active) setCatalog({ entries: [], loading: false, error: 'network' }); },
    );
    return () => { active = false; };
  }, [attempt, loadCatalog]);

  function retry() {
    setCatalog(pending);
    setAttempt(current => current + 1);
  }

  return { ...catalog, retry };
}
