import { useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Pokedex } from './components/Pokedex';
import { Searchbar } from './components/Searchbar';
import { useGridLayout } from './hooks/useGridLayout';
import { usePokemonCatalog } from './hooks/usePokemonCatalog';
import { filterPokemon, normalizeQuery } from './services/pokemonService';
import './App.css';

export default function App({ loadCatalog }) {
  const resultsTitle = useRef(null);
  const { entries, loading, error, retry } = usePokemonCatalog(loadCatalog);
  const { columns, rows } = useGridLayout();
  const pageSize = columns * rows;
  const [input, setInput] = useState('');
  const [offset, setOffset] = useState(0);
  const query = normalizeQuery(input);
  const matches = filterPokemon(entries, query);
  const page = Math.floor(offset / pageSize);

  function updateInput(value) {
    setInput(value);
    if (normalizeQuery(value) !== query) setOffset(0);
  }

  function changePage(nextPage) {
    setOffset(nextPage * pageSize);
    resultsTitle.current.focus({ preventScroll: true });
  }

  return (
    <div className="pokedex-screen">
      <Navbar />
      <main className="shell">
        <section className="hero" aria-label="Search Kanto Pokémon">
          <Searchbar input={input} onInputChange={updateInput} />
        </section>
        <Pokedex
          pokemon={matches.slice(page * pageSize, (page + 1) * pageSize)}
          catalog={entries}
          count={matches.length}
          loading={loading}
          error={error}
          titleRef={resultsTitle}
          query={query}
          page={page}
          pageSize={pageSize}
          columns={columns}
          onPageChange={changePage}
          onRetry={retry}
          onClear={() => updateInput('')}
        />
      </main>
      <footer className="shell footer">Data and sprites from <a href="https://pokeapi.co/">PokéAPI</a>.</footer>
    </div>
  );
}
