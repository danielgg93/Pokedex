# Pokédex

A responsive React app for exploring the original 151 Pokémon. The grid adjusts the page size to the viewport. Search by name or National Pokédex number.

[Live demo](https://danielgg93.github.io/Pokedex/)

The app loads one same-origin catalog with Kanto profiles, PokéAPI pixel sprites, and evolution relationships. Search, paging, and details use the loaded catalog.

## Run locally

Use Node.js 22.22.2+, 24.15.0+, or 26+.

```sh
npm ci
npm start
```

Open the local URL shown in the terminal.

## Check and build

```sh
npm test
npm run build
npm run preview
```

The production site is generated in `dist/` and can be hosted under a subdirectory, including on GitHub Pages.

Pokémon data and artwork are provided by [PokéAPI](https://pokeapi.co/).
