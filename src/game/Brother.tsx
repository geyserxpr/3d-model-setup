import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { softenCharacter } from "./characterLight";
import { brotherModel } from "./assets";
import { BROTHER_ROOM, HUG_SCALE, type Brother as BrotherState } from "./sim/brother";
import type { PlayerState } from "./sim/player";

useGLTF.preload(brotherModel.url);

// His file: 1 unit tall with feet at y = 0, facing +X. In "Run Up and Hug" he is 0.57 of that
// beside an Elise of 1 unit, so he keeps that size next to her here.
const SCALE = HUG_SCALE * 0.57;
const FACING = -Math.PI / 2;

/** Her little brother once he has arrived: he stands where the hug left him. Only draws the sim's state. */
export function Brother({
  brother,
  player,
  warmUp,
  onLoaded,
}: {
  brother: BrotherState;
  player: PlayerState;
  /** Drawn while the game loads, so his first showing does not stall. */
  warmUp: boolean;
  onLoaded: () => void;
}) {
  const { scene, animations } = useGLTF(brotherModel.url);
  const group = useRef<THREE.Group>(null);

  const mixer = useMemo(() => {
    const m = new THREE.AnimationMixer(scene);
    const idle = animations.find((c) => c.name === "Idle");
    if (idle) m.clipAction(idle).play();
    return m;
  }, [scene, animations]);

  useLayoutEffect(() => {
    softenCharacter(scene);
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.frustumCulled = false; // skinned bounds do not follow the animation
      }
    });
    onLoaded();
    return () => {
      mixer.stopAllAction();
    };
  }, [scene, mixer, onLoaded]);

  useFrame((_, rawDelta) => {
    const g = group.current;
    if (!g) return;
    g.visible = warmUp || (brother.phase === "here" && player.room === BROTHER_ROOM);
    if (!g.visible) return;
    g.position.set(brother.x, 0, brother.z);
    g.rotation.y = brother.yaw + FACING;
    mixer.update(Math.min(rawDelta, 0.05));
  });

  return (
    <group ref={group}>
      <primitive object={scene} scale={SCALE} />
    </group>
  );
}
