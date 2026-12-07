export function PokemonSprite({ sprites, ...imageProps }) {
  const still = sprites.front_default;
  if (!still) return null;

  return (
    <picture className="pokemon-sprite">
      {sprites.animated && (
        <source
          media="(prefers-reduced-motion: no-preference)"
          srcSet={sprites.animated}
          type="image/webp"
        />
      )}
      <img src={still} {...imageProps} />
    </picture>
  );
}
