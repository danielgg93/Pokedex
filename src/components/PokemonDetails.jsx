import { useEffect, useRef, useState } from 'react';
import { getEvolutionChain, getPokemonSpecies } from '../services/pokemonService';

const statNames = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  'special-attack': 'Special Attack',
  'special-defense': 'Special Defense',
  speed: 'Speed',
};

function label(name) {
  return name.replace(/-/g, ' ');
}

function Evolution({ stage }) {
  return (
    <li>
      <span>{label(stage.species.name)}</span>
      {stage.evolves_to.length > 0 && (
        <ul>
          {stage.evolves_to.map(next => <Evolution key={next.species.name} stage={next} />)}
        </ul>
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
          const { chain } = await getEvolutionChain(data.evolution_chain.url, signal);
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
  }, [pokemon.species]);

  const { abilities = [], cries, forms = [], height, held_items: items = [], id, moves = [], name, sprites, stats = [], types, weight } = pokemon;
  const artwork = sprites.other?.['official-artwork']?.front_default || sprites.front_default;
  const description = species?.flavor_text_entries?.find(entry => entry.language.name === 'en')?.flavor_text;
  const genus = species?.genera?.find(entry => entry.language.name === 'en')?.genus;
  const cry = cries?.latest || cries?.legacy;
  const facts = [
    ['Height', height == null ? null : `${height / 10} m`],
    ['Weight', weight == null ? null : `${weight / 10} kg`],
    ['Base experience', pokemon.base_experience],
    ['Generation', species?.generation?.name.split('-').at(-1).toUpperCase()],
    ['Habitat', species?.habitat && label(species.habitat.name)],
    ['Capture rate', species?.capture_rate],
    ['Base happiness', species?.base_happiness],
    ['Growth rate', species?.growth_rate && label(species.growth_rate.name)],
    ['Egg groups', species?.egg_groups?.map(group => label(group.name)).join(', ')],
  ].filter(([, value]) => value != null && value !== '');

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
      <article className="details-panel">
        <button className="button details-close" type="button" onClick={() => dialogRef.current.close()}>
          Close
        </button>
        <header className="details-header">
          {artwork && (
            <div className="details-art card-art" data-type={types[0]?.type.name}>
              <img src={artwork} alt="" width="150" height="150" />
            </div>
          )}
          <div>
            <span className="details-number">#{String(id).padStart(3, '0')}</span>
            <h2 id="pokemon-details-title">{label(name)}</h2>
            {genus && <p>{genus}</p>}
            <ul className="type-list" aria-label="Pokémon types">
              {types.map(({ type }) => (
                <li key={type.name} className="type" data-type={type.name}>{type.name}</li>
              ))}
            </ul>
          </div>
        </header>

        {description && <p className="details-description">{description.replace(/\s+/g, ' ')}</p>}
        {status === 'loading' && <p role="status">Loading species and evolution details…</p>}
        {status === 'unavailable' && <p role="status">Some species or evolution details are unavailable.</p>}

        {facts.length > 0 && (
          <dl className="details-facts">
            {facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
          </dl>
        )}

        {stats.length > 0 && (
          <section className="details-section">
            <h3>Base stats</h3>
            <dl className="details-stats">
              {stats.map(({ base_stat, stat }) => (
                <div key={stat.name}><dt>{statNames[stat.name] || label(stat.name)}</dt><dd>{base_stat}</dd></div>
              ))}
            </dl>
          </section>
        )}

        {abilities.length > 0 && (
          <section className="details-section">
            <h3>Abilities</h3>
            <ul className="details-tags">
              {abilities.map(({ ability, is_hidden }) => (
                <li key={ability.name}>{label(ability.name)}{is_hidden && ' (hidden)'}</li>
              ))}
            </ul>
          </section>
        )}

        {evolution && (
          <section className="details-section">
            <h3>Evolution line</h3>
            <ul className="details-evolution"><Evolution stage={evolution} /></ul>
          </section>
        )}

        {moves.length > 0 && (
          <details className="details-section">
            <summary>Moves ({moves.length})</summary>
            <ul className="details-tags">
              {moves.map(({ move }) => <li key={move.name}>{label(move.name)}</li>)}
            </ul>
          </details>
        )}

        <DetailsList title="Forms" entries={species?.varieties?.map(({ pokemon: variety }) => variety) ?? forms} />
        <DetailsList title="Held items" entries={items.map(({ item }) => item)} />

        {cry && (
          <section className="details-section">
            <h3>Pokémon cry</h3>
            <audio controls preload="none" src={cry} aria-label={`${label(name)} cry`} />
          </section>
        )}
      </article>
    </dialog>
  );
}

function DetailsList({ title, entries }) {
  if (!entries.length) return null;
  return (
    <section className="details-section">
      <h3>{title}</h3>
      <ul className="details-tags">
        {entries.map(({ name }) => <li key={name}>{label(name)}</li>)}
      </ul>
    </section>
  );
}
