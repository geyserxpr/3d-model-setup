import { CONTROLS_KEY, parseControls, type ControlScheme } from "./sim/controls";

// The player's settings, kept in localStorage. Storage can be switched off, so each call may quietly do nothing.

export function readControls(): ControlScheme {
  try {
    return parseControls(window.localStorage.getItem(CONTROLS_KEY));
  } catch {
    return parseControls(null);
  }
}

export function writeControls(scheme: ControlScheme): void {
  try {
    window.localStorage.setItem(CONTROLS_KEY, scheme);
  } catch {
    // the choice then lasts until the page is closed
  }
}
