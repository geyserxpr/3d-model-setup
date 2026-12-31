import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { softenCharacter } from "./characterLight";
import { eliseCasualModel, hugSceneModel } from "./assets";
import { HUG_SCALE, onRunLine, type HugStage } from "./sim/brother";
import { ROOM_SCALE } from "./sim/collision";
import type { Story } from "./sim/story";

useGLTF.preload(hugSceneModel.url);

const CAMERA_HEIGHT = 1.4;
const CAMERA_FOV = 45;
const LOOK_HEIGHT = 0.8;
// In the clip's own units along his run (+X, towards the door) and to Elise's left of it (-Z in the clip).
const CAMERA_BEHIND = 1.1;
const CAMERA_ASIDE = 0.8;
const LOOK_AHEAD = 1.0;
const AT = new THREE.Vector3();
const LOOK = new THREE.Vector3();

/** Frame the shot: from behind Elise's shoulder, looking down his run to the front door. */
export function frameHugScene(camera: THREE.PerspectiveCamera, stage: HugStage): void {
  const behind = onRunLine(stage, -CAMERA_BEHIND);
  const ahead = onRunLine(stage, LOOK_AHEAD);
  // A quarter turn of the run's direction gives the side step.
  const side = onRunLine({ ...stage, angle: stage.angle + Math.PI / 2 }, CAMERA_ASIDE);
  AT.set((behind.x + side.x - stage.x) * ROOM_SCALE, CAMERA_HEIGHT, (behind.z + side.z - stage.z) * ROOM_SCALE);
  LOOK.set(ahead.x * ROOM_SCALE, LOOK_HEIGHT, ahead.z * ROOM_SCALE);
  camera.position.copy(AT);
  camera.lookAt(LOOK);
  if (Math.abs(camera.fov - CAMERA_FOV) > 1e-4) {
    camera.fov = CAMERA_FOV;
    camera.updateProjectionMatrix();
  }
}

/** The clip "Run Up and Hug": its own Elise and her little brother, put where the playable Elise stands. */
export function HugScene({
  story,
  stage,
  warmUp,
  onLoaded,
}: {
  story: Story;
  /** Where the clip stands in the living room; null until it starts. */
  stage: () => HugStage | null;
  /** Drawn while the game loads, so its first showing does not stall. */
  warmUp: boolean;
  onLoaded: () => void;
}) {
  const { scene, animations } = useGLTF(hugSceneModel.url);
  const elise = useGLTF(eliseCasualModel.url);
  const group = useRef<THREE.Group>(null);

  const mixer = useMemo(() => {
    const m = new THREE.AnimationMixer(scene);
    const clip = animations[0];
    if (clip) {
      const action = m.clipAction(clip);
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
    }
    m.setTime(0);
    return m;
  }, [scene, animations]);

  useLayoutEffect(() => {
    // Elise is the casual model's mesh, so she wears its textures instead of a second copy. Her brother keeps his own.
    softenCharacter(elise.scene);
    let skin: THREE.Material | THREE.Material[] | null = null;
    elise.scene.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) skin ??= (o as THREE.SkinnedMesh).material;
    });
    scene.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isSkinnedMesh) return;
      const own = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (skin && !(own as THREE.MeshStandardMaterial | undefined)?.map) mesh.material = skin;
      mesh.castShadow = true;
      mesh.frustumCulled = false; // skinned bounds do not follow the animation
    });
    softenCharacter(scene);
    onLoaded();
  }, [scene, elise, onLoaded]);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const playing = story.hug.phase === "playing";
    g.visible = warmUp || playing;
    if (!playing) return;
    const at = stage();
    if (at) {
      g.position.set(at.x * ROOM_SCALE, 0, at.z * ROOM_SCALE);
      g.rotation.y = at.angle;
    }
    mixer.setTime(story.hug.t);
  });

  return (
    <group ref={group} scale={HUG_SCALE * ROOM_SCALE}>
      <primitive object={scene} />
    </group>
  );
}
