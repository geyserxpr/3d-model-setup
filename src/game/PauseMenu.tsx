import { useState } from "react";
import { ControlsOption } from "./ControlsOption";
import type { ControlScheme } from "./sim/controls";

const ITEM =
  "w-full cursor-pointer rounded-full border-[3px] border-dialogue-accent bg-dialogue py-2 text-xl font-bold text-dialogue-accent transition-colors hover:bg-dialogue-soft focus-visible:ring-4 focus-visible:ring-dialogue-accent/40 focus-visible:outline-hidden";

/** The pause screen (Esc): the game stands still behind it. Esc again, or Resume, goes back to the game. */
export function PauseMenu({
  controls,
  onControls,
  onResume,
  onQuit,
}: {
  controls: ControlScheme;
  onControls: (scheme: ControlScheme) => void;
  onResume: () => void;
  /** Back to the title screen. */
  onQuit: () => void;
}) {
  const [options, setOptions] = useState(false);
  return (
    <div
      data-testid="pause"
      className="absolute inset-0 z-30 flex cursor-default items-center justify-center bg-foreground/50 p-4 font-soft"
      onPointerDown={(e) => e.stopPropagation()}
      onPointerMove={(e) => e.stopPropagation()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={options ? "Options" : "Paused"}
        className="max-h-full w-[min(22rem,100%)] overflow-y-auto rounded-3xl border-[3px] border-dialogue-accent bg-dialogue px-6 py-5 text-dialogue-accent shadow-xl"
      >
        <h2 className="text-center text-2xl font-bold">{options ? "Options" : "Paused"}</h2>
        {options ? (
          <>
            <div data-testid="pause-options-content" className="pt-4 pb-2">
              <ControlsOption value={controls} onChange={onControls} />
            </div>
            <button
              type="button"
              autoFocus
              data-testid="pause-options-back"
              onClick={() => setOptions(false)}
              className="mx-auto mt-4 block cursor-pointer rounded-full border-[3px] border-dialogue-accent bg-dialogue-accent px-7 py-1 font-bold text-dialogue"
            >
              Back
            </button>
          </>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            <button type="button" autoFocus data-testid="pause-resume" onClick={onResume} className={ITEM}>
              Resume
            </button>
            <button type="button" data-testid="pause-options" onClick={() => setOptions(true)} className={ITEM}>
              Options
            </button>
            <button type="button" data-testid="pause-quit" onClick={onQuit} className={ITEM}>
              Quit
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
