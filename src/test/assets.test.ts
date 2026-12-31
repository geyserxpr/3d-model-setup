import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as assets from "@/game/assets";

// The repository must run as it is after a download or an import: every file the game loads
// is a plain file under public/, small enough for any host.
const MAX_BYTES = 10 * 1024 * 1024;

describe("game files", () => {
  const files = Object.entries(assets).map(([name, asset]) => ({ name, file: path.join("public", asset.url.split("?")[0] ?? "") }));

  it.each(files)("$name is in the repository and under 10 MB", ({ file }) => {
    expect(existsSync(file), `${file} is missing`).toBe(true);
    expect(statSync(file).size).toBeLessThan(MAX_BYTES);
  });
});
