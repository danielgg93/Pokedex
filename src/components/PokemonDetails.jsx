import { PokemonSprite } from './PokemonSprite';
import { useEffect, useRef, useState } from 'react';
import { buildEvolutionLine } from '../services/evolution';

function label(name) {
  return name.replace(/-/g, ' ');
}

function Evolution({ stage, currentId, onSelect }) {
  const { pokemon, next } = stage;
  const current = pokemon.id === currentId;

  return (
    <li className="evolution-step">
      <button
        className="evolution-card"
        type="button"
        aria-current={current ? 'true' : undefined}
        onClick={() => onSelect(pokemon)}
      >
        <PokemonSprite sprites={pokemon.sprites} alt="" width="72" height="72" />
        <span>{label(pokemon.name)}</span>
      </button>
      {next.length > 0 && (
        <>
          <span className="evolution-arrow" aria-hidden="true">→</span>
          <ul className="evolution-branches">
            {next.map(child => (
              <Evolution key={child.pokemon.id} stage={child} currentId={currentId} onSelect={onSelect} />
            ))}
          </ul>
        </>
      )}
    </li>
  );
}

export function PokemonDetails({ pokemon, catalog, onClose }) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const [displayedPokemon, setDisplayedPokemon] = useState(pokemon);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const { height, id, name, sprites, types, weight, description, genus, habitat } = displayedPokemon;
  const evolution = buildEvolutionLine(catalog, displayedPokemon);

  function selectProfile(profile) {
    if (profile.id === id) return;
    setDisplayedPokemon(profile);
    titleRef.current.focus({ preventScroll: true });
  }

  const facts = [
    ['Height', `${height / 10} m`],
    ['Weight', `${weight / 10} kg`],
    ['Generation', 'I'],
    ['Habitat', habitat && label(habitat)],
  ].filter(([, value]) => value != null);

  return (
    <dialog
      ref={dialogRef}
      className="pokemon-dialog"
      aria-labelledby="pokemon-details-title"
      onClose={onClose}
      onClick={event => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <article className="details-panel" data-type={types[0]?.type.name}>
        <button className="button details-close" type="button" onClick={() => dialogRef.current.close()}>
          Close
        </button>
        <div className="details-hero">
          {sprites.front_default && (
            <div className="details-art">
              <PokemonSprite sprites={sprites} alt={label(name)} width="350" height="350" />
            </div>
          )}
          <div className="details-copy">
            <header>
              <span className="details-number">#{String(id).padStart(3, '0')}</span>
              <h2 id="pokemon-details-title" ref={titleRef} tabIndex={-1}>{label(name)}</h2>
              {genus && <p className="details-genus">{genus}</p>}
              <ul className="type-list" aria-label="Pokémon types">
                {types.map(({ type }) => (
                  <li key={type.name} className="type" data-type={type.name}>{type.name}</li>
                ))}
              </ul>
            </header>

            {description && <p className="details-description">{description.replace(/\s+/g, ' ')}</p>}

            {facts.length > 0 && (
              <dl className="details-facts">
                {facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
              </dl>
            )}

          </div>
        </div>

        {evolution.some(stage => stage.next.length > 0) && (
          <section className="details-evolution">
            <h3>Evolution line</h3>
            <ul className="evolution-branches">
              {evolution.map(stage => (
                <Evolution key={stage.pokemon.id} stage={stage} currentId={id} onSelect={selectProfile} />
              ))}
            </ul>
          </section>
        )}
      </article>
    </dialog>
  );
}
