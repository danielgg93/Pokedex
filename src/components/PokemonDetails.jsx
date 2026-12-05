import { useEffect, useRef, useState } from 'react';
import { getEvolutionChain, getPokemonSpecies } from '../services/pokemonService';

function label(name) {
  return name.replace(/-/g, ' ');
}

function Evolution({ stage, currentSpecies }) {
  return (
    <li className="evolution-step">
      <div className="evolution-card" aria-current={stage.species.name === currentSpecies ? 'true' : undefined}>
        {stage.sprite && <img src={stage.sprite} alt="" width="72" height="72" />}
        <span>{label(stage.species.name)}</span>
      </div>
      {stage.evolves_to.length > 0 && (
        <>
          <span className="evolution-arrow" aria-hidden="true">→</span>
          <ul className="evolution-branches">
            {stage.evolves_to.map(next => (
              <Evolution key={next.species.name} stage={next} currentSpecies={currentSpecies} />
            ))}
          </ul>
        </>
      )}
    </li>
  );
}

export function PokemonDetails({ pokemon, onClose }) {
  const dialogRef = useRef(null);
  const [species, setSpecies] = useState(null);
  const [evolution, setEvolution] = useState(null);
  const [status, setStatus] = useState(pokemon.species ? 'loading' : 'unavailable');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    if (!pokemon.species) return;
    const controller = new AbortController();
    const { signal } = controller;

    async function loadSpecies() {
      try {
        const data = await getPokemonSpecies(pokemon.species.url, signal);
        if (signal.aborted) return;
        setSpecies(data);
        if (data.evolution_chain) {
          const chain = await getEvolutionChain(data.evolution_chain.url, pokemon, data, signal);
          if (signal.aborted) return;
          setEvolution(chain);
        }
        setStatus('ready');
      } catch {
        if (!signal.aborted) setStatus('unavailable');
      }
    }

    loadSpecies();
    return () => controller.abort();
  }, [pokemon]);

  const { cries, height, id, name, sprites, types, weight } = pokemon;
  const artwork = sprites.other?.['official-artwork']?.front_default || sprites.front_default;
  const description = species?.flavor_text_entries?.find(entry => entry.language.name === 'en')?.flavor_text;
  const genus = species?.genera?.find(entry => entry.language.name === 'en')?.genus;
  const cry = cries?.latest || cries?.legacy;
  const facts = [
    ['Height', height == null ? null : `${height / 10} m`],
    ['Weight', weight == null ? null : `${weight / 10} kg`],
    ['Generation', species?.generation?.name.split('-').at(-1).toUpperCase()],
    ['Habitat', species?.habitat && label(species.habitat.name)],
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
          <div className="details-copy">
            <header>
              <span className="details-number">#{String(id).padStart(3, '0')}</span>
              <h2 id="pokemon-details-title">{label(name)}</h2>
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

            {cry && (
              <div className="details-cry">
                <span>Pokémon cry</span>
                <audio controls preload="none" src={cry} aria-label={`${label(name)} cry`} />
              </div>
            )}
          </div>

          {artwork && (
            <div className="details-art">
              <img src={artwork} alt={label(name)} width="350" height="350" />
            </div>
          )}
        </div>

        {status === 'loading' && <p className="evolution-status" role="status">Loading evolution details…</p>}
        {status === 'unavailable' && <p className="evolution-status" role="status">Some Pokédex details are unavailable.</p>}
        {evolution && (
          <section className="details-evolution">
            <h3>Evolution line</h3>
            <ul className="evolution-branches">
              <Evolution stage={evolution} currentSpecies={pokemon.species.name} />
            </ul>
          </section>
        )}
      </article>
    </dialog>
  );
}
