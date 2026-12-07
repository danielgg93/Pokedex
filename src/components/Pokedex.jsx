import { useState } from 'react';
import { Pokemon } from './Pokemon';
import { PokemonDetails } from './PokemonDetails';

export function Pokedex({
  titleRef, pokemon, catalog, columns, count, error, loading, query, page, pageSize, onPageChange, onRetry, onClear,
}) {
  const [selected, setSelected] = useState(null);
  const pages = Math.ceil(count / pageSize);
  const first = page * pageSize + 1;
  const last = Math.min((page + 1) * pageSize, count);
  const showResults = !loading && !error && count > 0;

  return (
    <section className="collection" aria-labelledby="results-title">
      <header className="section-heading">
        <h2 id="results-title" ref={titleRef} tabIndex={-1}>{query ? 'Search results' : 'Kanto Pokédex'}</h2>
        {showResults && (
          <p role="status">
            Showing {first.toLocaleString()}–{last.toLocaleString()} of {count.toLocaleString()}{query && (count === 1 ? ' match' : ' matches')}
          </p>
        )}
      </header>

      {loading && <p className="notice" role="status">Loading Pokémon…</p>}
      {!loading && !error && count === 0 && (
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
        <ul className="pokemon-grid" style={{ '--columns': columns }}>
          {pokemon.map(entry => <Pokemon key={entry.id} pokemon={entry} onSelect={setSelected} />)}
        </ul>
      )}
      {showResults && pages > 1 && (
        <nav className="pagination" aria-label="Pokédex pages">
          <div className="pagination-steps">
            <button className="button" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
              Previous
            </button>
            <span>Page {page + 1} of {pages}</span>
            <button className="button" disabled={page + 1 >= pages} onClick={() => onPageChange(page + 1)}>
              Next
            </button>
          </div>
          <form
            key={page}
            className="page-picker"
            onSubmit={event => {
              event.preventDefault();
              const nextPage = Number(new FormData(event.currentTarget).get('page')) - 1;
              if (Number.isInteger(nextPage) && nextPage >= 0 && nextPage < pages && nextPage !== page) {
                onPageChange(nextPage);
              }
            }}
          >
            <label htmlFor="pokedex-page">Go to page</label>
            <select id="pokedex-page" name="page" defaultValue={page + 1}>
              {Array.from({ length: pages }, (_, index) => (
                <option key={index + 1} value={index + 1}>{index + 1}</option>
              ))}
            </select>
            <button className="button" type="submit">Go</button>
          </form>
        </nav>
      )}
      {selected && <PokemonDetails pokemon={selected} catalog={catalog} onClose={() => setSelected(null)} />}
    </section>
  );
}
