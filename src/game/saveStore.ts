import { SAVE_KEY, parseSave, type SaveData } from "./sim/save";

// The browser side of saving: sim/save.ts decides what a save is, this file keeps it in
// localStorage. Storage can be switched off or full, so every call may quietly do nothing.

/** The saved game, or null when there is none (or it cannot be read). */
export function readSave(): SaveData | null {
  try {
    return parseSave(window.localStorage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

/** Returns true when the text was stored. */
export function writeSave(text: string): boolean {
  try {
    window.localStorage.setItem(SAVE_KEY, text);
    return true;
  } catch {
    return false;
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // nothing to clear
  }
}
