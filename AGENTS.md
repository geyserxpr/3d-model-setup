<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game

- The game is built on three.js with the `3d-game` skill. Before any change to the game, its rendering or its performance, small fixes included, read that skill when it is in your skill list. Why: flicker, freezes and lag in a three.js scene have causes that the obvious fix misses.
- Movement and collision rules live in `src/game/sim/` as plain TypeScript (no React or three.js); `src/game/Game.tsx` only draws them. Why: the rules stay unit-testable.
- Each room has its own walkable grid in `src/game/sim/` (`roomGrid.json` for the bedroom, `livingRoomGrid.json`, `washroomGrid.json`, `storeGrid.json`), baked offline from its room model with `scripts/bake_room_grid.py` (`--inside` for a room with open doorways, `--floor` when its floor is not at 0); re-bake it when that room model changes. Player x/z are in the current room's own coordinates, and doors (`sim/door.ts`) move her between rooms. Why: the grid and the drawn room must agree.
- Every model, cutscene and picture the game loads is a plain file under `public/` (`public/models`, `public/outfits`, `public/title`), listed once in `src/game/assets.ts`; do not move them to CDN asset pointers (`.asset.json`) or any other storage. Keep each file under 10 MB (store model textures as WebP), and bump the file's `?v=` in `assets.ts` when its contents change. Why: the user wants the repository to be complete on its own, so a ZIP of it or an import into Lovable runs with no manual set-up.
- A character model with its own breast bones (`Breast.L` / `Breast.R` or `mixamorig:LeftBreast` / `RightBreast`; the casual and pajamas Elise) is run through `scripts/bake_breast_weights.py` before it goes into `public/models`, and `src/game/jiggle.ts` springs those bones; models without them get bones added at load. Why: the export paints those bones as a weak fifth influence, which three.js cannot read.
- Every character model (Elise's outfits, the cashier, Aly, the cutscene Elise) passes through `softenCharacter` in `src/game/characterLight.ts`, which trades part of the room's direct light for an even fill of the model's own colours; tune faces with its constants, not with the room lights. Why: the overhead room lights leave the eyes and under the fringe black on these drawn-style faces.
- Progress is saved in the browser's `localStorage` only (no backend): `src/game/sim/save.ts` decides what a save holds and when one may be taken (`canSave`: only at rest, never mid-scene), `src/game/saveStore.ts` reads and writes it, and the title screen's "Continue Game" starts from it. When a new story step adds state that must survive, add it to `SaveData` and bump `SAVE_VERSION`. Why: the user asked for saving straight to localStorage, and a save taken mid-scene cannot be resumed.
- The repository stays import-ready: `README.md` lists the layout and the import notes, and `src/test/assets.test.ts` fails when a file in `assets.ts` is missing from `public/` or over 10 MB; keep both current. Why: another Lovable agent must be able to import it from GitHub with no manual set-up.
