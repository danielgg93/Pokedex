import { Pokemon } from './Pokemon';

export function Pokedex({
  titleRef, pokemon, count, error, loading, query, page, pageSize, onPageChange, onRetry, onClear,
}) {
  const pages = Math.ceil(count / pageSize);
  const first = page * pageSize + 1;
  const last = Math.min((page + 1) * pageSize, count);
  const showResults = !loading && !error;

  return (
    <section className="collection" aria-labelledby="results-title">
      <header className="section-heading">
        <h2 id="results-title" ref={titleRef} tabIndex={-1}>{query ? 'Search results' : 'All Pokémon'}</h2>
        {showResults && (
          <p role="status">
            {query ? '1 Pokémon found' : `Showing ${first.toLocaleString()}–${last.toLocaleString()} of ${count.toLocaleString()}`}
          </p>
        )}
      </header>

      {loading && <p className="notice" role="status">Loading Pokémon…</p>}
      {error === 'missing' && (
        <div className="notice">
          <p role="status">No Pokémon found for “{query}”. Try a name or number.</p>
          <button className="button" onClick={onClear}>Browse all Pokémon</button>
        </div>
      )}
      {error === 'network' && (
        <div className="notice">
          <p role="alert">Couldn’t load Pokémon. Please try again.</p>
          <button className="button" onClick={onRetry}>Try again</button>
        </div>
      )}
      {showResults && (
        <ul className="pokemon-grid">
          {pokemon.map(entry => <Pokemon key={entry.id} pokemon={entry} />)}
        </ul>
      )}
      {showResults && !query && pages > 1 && (
        <nav className="pagination" aria-label="Pokédex pages">
          <button className="button" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
            Previous
          </button>
          <span>Page {page + 1} of {pages}</span>
          <button className="button" disabled={page + 1 >= pages} onClick={() => onPageChange(page + 1)}>
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
