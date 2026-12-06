import { useEffect, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Pokedex } from './components/Pokedex';
import { Searchbar } from './components/Searchbar';
import { createPokemonPageCache, searchPokemonPage } from './services/pokemonService';
import './App.css';

const PAGE_SIZE = 25;
const normalizeQuery = value => value.trim().toLowerCase().replace(/^#(?=\d)/, '').replace(/\s+/g, '-');
const initialResults = { pokemon: [], count: 0, error: null, loading: true };

export default function App() {
  const resultsTitle = useRef(null);
  const [pageCache] = useState(() => createPokemonPageCache(PAGE_SIZE));
  const [input, setInput] = useState('');
  const [page, setPage] = useState(0);
  const query = normalizeQuery(input);
  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState(initialResults);

  useEffect(() => () => pageCache.clear(), [pageCache]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const data = query
          ? await searchPokemonPage(query, PAGE_SIZE, page * PAGE_SIZE, signal)
          : await pageCache.load(page);
        if (signal.aborted) return;
        setResults({ ...initialResults, ...data, loading: false });
        if (!query && (page + 1) * PAGE_SIZE < data.count) {
          // Prefetch is optional. A later click can retry if it fails.
          pageCache.load(page + 1).catch(() => {});
        }
      } catch {
        if (!signal.aborted) {
          setResults({
            ...initialResults,
            loading: false,
            error: 'network',
          });
        }
      }
    }

    load();
    return () => controller.abort();
  }, [page, query, attempt, pageCache]);

  function retry() {
    setResults(initialResults);
    setAttempt(attempt => attempt + 1);
  }

  function updateInput(value) {
    setInput(value);
    const nextQuery = normalizeQuery(value);
    if (nextQuery !== query) {
      setResults(initialResults);
      setPage(0);
    }
  }

  function changePage(nextPage) {
    const cached = query ? null : pageCache.read(nextPage);
    setResults(cached ? { ...initialResults, ...cached, loading: false } : initialResults);
    setPage(nextPage);
    resultsTitle.current.focus();
  }

  return (
    <>
      <Navbar />
      <main className="shell">
        <section className="hero" aria-labelledby="app-title">
          <div className="hero-content">
            <h1 id="app-title">Pokédex</h1>
            <p>Explore Pokémon by name or national Pokédex number.</p>
            <Searchbar input={input} onInputChange={updateInput} />
          </div>
          <div className="hero-ball" aria-hidden="true" />
        </section>
        <Pokedex
          {...results}
          titleRef={resultsTitle}
          query={query}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={changePage}
          onRetry={retry}
          onClear={() => updateInput('')}
        />
      </main>
      <footer className="shell footer">Pokémon data provided by <a href="https://pokeapi.co/">PokéAPI</a>.</footer>
    </>
  );
}
