import { PokemonSprite } from './PokemonSprite';

export function Pokemon({ pokemon, onSelect }) {
  const { id, name, sprites, types } = pokemon;
  const displayName = name.replace(/-/g, ' ');
  const primaryType = types[0]?.type.name;

  return (
    <li className="pokemon-card">
      <div className="card-art" data-type={primaryType}>
        <span className="pokemon-number">#{String(id).padStart(3, '0')}</span>
        {sprites.front_default ? (
          <PokemonSprite sprites={sprites} alt="" width="150" height="150" loading="lazy" />
        ) : (
          <span className="missing-art">No artwork available</span>
        )}
      </div>
      <div className="card-info">
        <h3>
          <button className="pokemon-card-button" type="button" onClick={() => onSelect(pokemon)}>
            {displayName}
          </button>
        </h3>
        <ul className="type-list" aria-label="Pokémon types">
          {types.map(({ type }) => (
            <li key={type.name} className="type" data-type={type.name}>{type.name}</li>
          ))}
        </ul>
      </div>
    </li>
  );
}
