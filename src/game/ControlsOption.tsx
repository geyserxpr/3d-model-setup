import { CONTROL_SCHEMES, type ControlScheme } from "./sim/controls";

/** The "Movement keys" choice, shown in Options on the title screen and on the pause screen. */
export function ControlsOption({ value, onChange }: { value: ControlScheme; onChange: (scheme: ControlScheme) => void }) {
  return (
    <div role="group" aria-labelledby="options-movement">
      <h3 id="options-movement" className="text-sm font-bold tracking-widest uppercase opacity-70">
        Movement keys
      </h3>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {CONTROL_SCHEMES.map((scheme) => {
          const picked = scheme.id === value;
          return (
            <button
              key={scheme.id}
              type="button"
              data-testid={`controls-${scheme.id}`}
              aria-pressed={picked}
              onClick={() => onChange(scheme.id)}
              className={`cursor-pointer rounded-full border-[3px] border-dialogue-accent px-3 py-1.5 font-bold transition-colors ${picked ? "bg-dialogue-accent text-dialogue" : "bg-dialogue text-dialogue-accent hover:bg-dialogue-soft"}`}
            >
              {scheme.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
