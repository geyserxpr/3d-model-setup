# Elise Quest

A small 3D story game: play Elise through her day — her bedroom, the living room, the washroom and the store.

## Everything is in this repository

Nothing has to be uploaded, connected or configured after you download it. The source code and every file the game loads are here:

| Folder | What it holds |
| --- | --- |
| `src/routes/index.tsx` | The only page: the title screen, then the game |
| `src/game/` | The game: scenes, cutscenes and the title screen (New Game, Continue Game, Options) |
| `src/game/sim/` | The rules (movement, doors, closet, story) and each room's walkable grid |
| `src/game/sim/save.ts`, `src/game/saveStore.ts` | Saving: what a save holds and when one is taken, and the code that keeps it in the browser |
| `src/game/assets.ts` | The one list of every model and picture the game loads |
| `src/game/DEV-HOOKS.md` | The test ids and live state a check of the running game can use |
| `public/models/` | All 3D models (`.glb`): the three Elise outfits, the cashier, the four rooms, the title scene, her little brother (`brother.glb`) and the cutscenes (`opening_scene.glb`, `fridge_scene.glb`, `closet_scene.glb`, `hug_scene.glb`) |
| `public/outfits/` | The three outfit pictures shown in the closet |
| `public/title/` | The "Elise Quest" title image the game shows |
| `source-assets/` | Original artwork that the game does not load directly (`title.png`) |
| `scripts/` | The tools that prepare a model for the game: `bake_room_grid.py` (a room's walkable grid), `bake_breast_weights.py` (character models), `strip_cutscene_room.mjs` (cutscene files) |
| `src/test/` | Tests for the rules, and a check that every file in `assets.ts` is in `public/` and under 10 MB |
| `AGENTS.md` | The rules this project is built by; read it before changing the game |
| `roadmap.md` | What has been built, and what is still open |

About the models: `elise_v2_b.glb`, `elise_v2_c.glb` and `cashier.glb` are the supplied models with their textures stored as WebP, which makes them much smaller to download. `fridge_scene.glb` and `closet_scene.glb` are the supplied cutscene files `cut_01.glb` and `cut_02.glb` without the room parts the game already draws.

## Saving

Progress is saved by itself in the browser (`localStorage`, key `elise-quest:save`): the room and spot Elise stands at, her outfit, the quests, and whether her brother has arrived. "Continue Game" on the title screen starts from it; "New Game" starts over. There is no server, account or database.

## Run it

Download the repository (Code → Download ZIP, or `git clone`), then in its folder:

```sh
bun install      # or: npm install
bun run dev      # or: npm run dev   — then open the address it prints
bun run test     # the rule tests
bun run build    # a production build
```

## Import it into Lovable

Give the repository's address to Lovable (or use Import project → Upload code with the ZIP). The models and pictures are plain files under `public/`, so they are served as they are: there is nothing to upload to storage and no asset to re-create. Copy the repository as it is and install the packages.

Notes for the agent doing the import:

- It is a TanStack Start project with one page, `/`, drawn in the browser only (`ssr: false`). It needs no backend, no secrets and no environment variables.
- Copy every file except `.git`, `node_modules` and `src/routeTree.gen.ts` (generated). Keep `public/` byte for byte: do not turn its files into CDN asset pointers, recompress them or rename them.
- The packages beyond the template are `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing` and `postprocessing`, at the versions in `package.json`.
- Carry `AGENTS.md` and `roadmap.md` over as they are; `AGENTS.md` holds the rules for later changes.
- The import is good when `bun run test` and `bun run build` pass. The owner plays the game and reports back, so do not playtest it in a browser unless asked.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
