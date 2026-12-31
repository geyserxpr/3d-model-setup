import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { titleModel, titleLogo } from "./assets";
import { CONTROL_SCHEMES, type ControlScheme } from "./sim/controls";
import { readControls, writeControls } from "./settingsStore";

// The camera of the user's reference picture, worked out from its pixels (945 x 522).
const SHOT = { width: 945, height: 522 };
// The lens is centred below the middle of the picture, so the full frame is taller than what is shown.
const FRAME = { width: 940, height: 685 };
const CAMERA_AT = [2.511, 0.815, 1.389] as const;
const CAMERA_YAW = 1.0807;
const CAMERA_PITCH = -0.1538;
const CAMERA_FOV = 45.26; // of the full frame
/** Elise's right side in the picture: a narrow screen slides sideways to keep her in view. */
const ELISE_RIGHT = 720;

const GAME_VERSION = "v1.0.6";

useGLTF.preload(titleModel.url);

/** Fills the screen with the reference picture's view, cropping the edges rather than changing the angle. */
function Framing() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);
  useLayoutEffect(() => {
    const scale = Math.max(width / SHOT.width, height / SHOT.height);
    const w = width / scale;
    const h = height / scale;
    const centreX = Math.max(SHOT.width / 2, ELISE_RIGHT - w / 2);
    camera.position.set(...CAMERA_AT);
    camera.rotation.set(CAMERA_PITCH, CAMERA_YAW, 0, "YXZ");
    camera.aspect = FRAME.width / FRAME.height;
    camera.setViewOffset(FRAME.width, FRAME.height, centreX - w / 2, (SHOT.height - h) / 2, w, h);
  }, [camera, width, height]);
  return null;
}

function Scene({ onReady }: { onReady: () => void }) {
  const { scene, animations } = useGLTF(titleModel.url);
  const mixer = useMemo(() => new THREE.AnimationMixer(scene), [scene]);
  const frames = useRef(0);
  useLayoutEffect(() => {
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false; // skinned bounds do not follow the animation
      }
    });
    const swing = animations[0];
    if (swing) mixer.clipAction(swing).play();
    return () => {
      mixer.stopAllAction();
    };
  }, [scene, animations, mixer]);
  useFrame((_, delta) => {
    mixer.update(Math.min(delta, 0.05));
    if (frames.current < 3 && (frames.current += 1) === 3) onReady();
  });
  return <primitive object={scene} />;
}

const BUTTON =
  "w-60 cursor-pointer rounded-full border-[3px] border-dialogue-accent bg-dialogue py-2.5 text-2xl font-bold text-dialogue-accent shadow-lg transition-colors enabled:hover:bg-dialogue-soft focus-visible:ring-4 focus-visible:ring-dialogue-accent/40 focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-60";

const DIALOG =
  "relative max-h-full w-[min(24rem,100%)] overflow-y-auto rounded-3xl border-[3px] border-dialogue-accent bg-dialogue px-6 py-5 text-dialogue-accent shadow-xl";
const DIALOG_BUTTON = "cursor-pointer rounded-full border-[3px] border-dialogue-accent px-7 py-1 font-bold";

export function TitleScreen({
  hasSave,
  onNewGame,
  onContinue,
}: {
  /** True when there is saved progress: "Continue Game" can be pressed, and "New Game" asks first. */
  hasSave: boolean;
  onNewGame: () => void;
  onContinue: () => void;
}) {
  const [ready, setReady] = useState(false);
  const [options, setOptions] = useState(false);
  const [controls, setControls] = useState(readControls);
  const pickControls = (scheme: ControlScheme) => {
    setControls(scheme);
    writeControls(scheme);
  };
  // Starting over replaces the saved progress, so it is asked about first.
  const [startOver, setStartOver] = useState(false);

  useEffect(() => {
    if (!options && !startOver) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Escape") return;
      setOptions(false);
      setStartOver(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [options, startOver]);

  return (
    <div data-testid="title-screen" data-scene-ready={ready ? "1" : undefined} className="fixed inset-0 select-none bg-background font-soft">
      <div className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}>
        {/* "flat": no tone mapping, so the colours stay as light as in the reference picture. */}
        <Canvas flat shadows dpr={[1, 1.5]} camera={{ fov: CAMERA_FOV, near: 0.1, far: 20, manual: true }}>
          <Framing />
          <color attach="background" args={["#d9d4d1"]} />
          <hemisphereLight args={["#ffffff", "#c9b4aa", 2.1]} />
          <directionalLight
            position={[2.5, 4, 1.8]}
            intensity={1.1}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-4}
            shadow-camera-right={4}
            shadow-camera-top={4}
            shadow-camera-bottom={-4}
            shadow-bias={-0.0004}
            shadow-normalBias={0.02}
          />
          <Suspense fallback={null}>
            <Scene onReady={() => setReady(true)} />
          </Suspense>
        </Canvas>
      </div>

      <div className="pointer-events-none absolute top-[5%] left-[4%] w-[min(46vw,36rem)] portrait:left-1/2 portrait:w-[min(86vw,30rem)] portrait:-translate-x-1/2">
        <h1>
          <img data-testid="title-logo" src={titleLogo.url} alt="Elise Quest" draggable={false} fetchPriority="high" className="block h-auto w-full" />
        </h1>
        <p data-testid="title-version" className="-mt-1 pr-[4%] text-right text-sm font-bold text-dialogue-accent">
          {GAME_VERSION}
        </p>
      </div>

      <div className="absolute bottom-[6%] left-[5%] flex flex-col gap-3 portrait:left-1/2 portrait:-translate-x-1/2">
        <button type="button" data-testid="new-game" onClick={() => (hasSave ? setStartOver(true) : onNewGame())} className={BUTTON}>
          New Game
        </button>
        <button type="button" data-testid="continue-game" disabled={!hasSave} onClick={onContinue} className={BUTTON}>
          Continue Game
        </button>
        <button type="button" data-testid="options" onClick={() => setOptions(true)} className={BUTTON}>
          Options
        </button>
      </div>

      {options && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-foreground/30 p-4" onClick={() => setOptions(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Options"
            onClick={(e) => e.stopPropagation()}
            className={DIALOG}
          >
            <h2 className="text-center text-2xl font-bold">Options</h2>
            <div data-testid="options-content" className="min-h-48 pt-4">
              <div role="group" aria-labelledby="options-movement">
                <h3 id="options-movement" className="text-sm font-bold tracking-widest uppercase opacity-70">
                  Movement keys
                </h3>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {CONTROL_SCHEMES.map((scheme) => {
                    const picked = scheme.id === controls;
                    return (
                      <button
                        key={scheme.id}
                        type="button"
                        data-testid={`controls-${scheme.id}`}
                        aria-pressed={picked}
                        onClick={() => pickControls(scheme.id)}
                        className={`cursor-pointer rounded-full border-[3px] border-dialogue-accent px-3 py-1.5 font-bold transition-colors ${picked ? "bg-dialogue-accent text-dialogue" : "bg-dialogue text-dialogue-accent hover:bg-dialogue-soft"}`}
                      >
                        {scheme.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <button
              type="button"
              autoFocus
              onClick={() => setOptions(false)}
              className="mx-auto mt-4 block cursor-pointer rounded-full border-[3px] border-dialogue-accent bg-dialogue-accent px-7 py-1 font-bold text-dialogue"
            >
              Back
            </button>
          </div>
        </div>
      )}

      {startOver && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-foreground/30 p-4" onClick={() => setStartOver(false)}>
          <div role="dialog" aria-modal="true" aria-label="Start a new game?" data-testid="start-over" onClick={(e) => e.stopPropagation()} className={DIALOG}>
            <h2 className="text-center text-2xl font-bold">Start a new game?</h2>
            <p className="mt-3 text-center font-semibold">Your saved progress will be replaced.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button type="button" autoFocus data-testid="start-over-back" onClick={() => setStartOver(false)} className={`${DIALOG_BUTTON} bg-dialogue text-dialogue-accent`}>
                Back
              </button>
              <button type="button" data-testid="start-over-confirm" onClick={onNewGame} className={`${DIALOG_BUTTON} bg-dialogue-accent text-dialogue`}>
                Start over
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
