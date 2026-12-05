export function Searchbar({ input, onInputChange, onSearch }) {

  function submit(event) {
    event.preventDefault();
    const value = input.trim().toLowerCase();
    const query = /^#?\d+$/.test(value)
      ? value.replace(/^#?0*(?=\d)/, '')
      : value.replace(/\s+/g, '-');
    onSearch(query);
  }

  function clear() {
    onInputChange('');
    onSearch('');
  }

  return (
    <form className="search" role="search" onSubmit={submit}>
      <label className="visually-hidden" htmlFor="pokemon-search">Pokémon name or number</label>
      <input
        id="pokemon-search"
        type="search"
        placeholder="Try Pikachu or #025"
        autoComplete="off"
        value={input}
        onChange={event => onInputChange(event.target.value)}
      />
      <button className="button button-primary" type="submit">Search</button>
      <button className="button button-clear" type="button" onClick={clear}>Clear</button>
    </form>
  );
}
