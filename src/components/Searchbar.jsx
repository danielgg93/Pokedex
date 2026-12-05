export function Searchbar({ input, onInputChange }) {
  return (
    <div className="search" role="search">
      <label className="visually-hidden" htmlFor="pokemon-search">Pokémon name or number</label>
      <input
        id="pokemon-search"
        type="search"
        placeholder="Try Pikachu or #025"
        autoComplete="off"
        value={input}
        onChange={event => onInputChange(event.target.value)}
      />
      <button className="button button-clear" type="button" onClick={() => onInputChange('')}>Clear</button>
    </div>
  );
}
