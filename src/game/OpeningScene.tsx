import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { softenCharacter } from "./characterLight";
import { eliseModel, openingSceneModel } from "./assets";
import { ROOM_SCALE } from "./sim/collision";
import type { Story } from "./sim/story";

useGLTF.preload(openingSceneModel.url);

// A fixed camera in front of her, a little to the side: the bed she sits on and the spot she steps to are both in view.
const CAMERA_AT = new THREE.Vector3(2.05, 1.3, 0.75).multiplyScalar(ROOM_SCALE);
const CAMERA_LOOK = new THREE.Vector3(0, 0.95, -0.68).multiplyScalar(ROOM_SCALE);
const CAMERA_FOV = 42;

export function frameOpeningScene(camera: THREE.PerspectiveCamera): void {
  camera.position.copy(CAMERA_AT);
  camera.lookAt(CAMERA_LOOK);
  if (Math.abs(camera.fov - CAMERA_FOV) > 1e-4) {
    camera.fov = CAMERA_FOV;
    camera.updateProjectionMatrix();
  }
}

/**
 * The opening: its own Elise, in the bedroom's coordinates, playing "Sit on bed and stand"
 * (the file's "Step forward and stretch" is left out). The playable Elise takes over where this one ends (SPAWN).
 */
export function OpeningScene({ story, onLoaded }: { story: Story; onLoaded: () => void }) {
  const { scene, animations } = useGLTF(openingSceneModel.url);
  const elise = useGLTF(eliseModel.url);
  const group = useRef<THREE.Group>(null);

  const rig = useMemo(() => {
    const mixer = new THREE.AnimationMixer(scene);
    const actions = ["Sit on bed and stand"].flatMap((name) => {
      const clip = animations.find((c) => c.name === name);
      if (!clip) return [];
      const action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
      action.paused = true; // the story's clock sets the time
      return [action];
    });
    return { mixer, actions };
  }, [scene, animations]);

  useLayoutEffect(() => {
    // It is the same character mesh, so it wears the playable model's textures instead of a second copy.
    softenCharacter(elise.scene);
    let skin: THREE.Material | THREE.Material[] | null = null;
    elise.scene.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) skin ??= (o as THREE.SkinnedMesh).material;
    });
    scene.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isSkinnedMesh) return;
      if (skin) mesh.material = skin;
      mesh.castShadow = true;
      mesh.frustumCulled = false; // skinned bounds do not follow the animation
    });
    onLoaded();
  }, [scene, elise, onLoaded]);

  useFrame(() => {
    const t = story.opening;
    if (group.current) group.current.visible = t !== null;
    if (t === null) return;
    // One clip after the other on the same clock.
    let start = 0;
    rig.actions.forEach((action, i) => {
      const length = action.getClip().duration;
      const last = i === rig.actions.length - 1;
      const mine = t >= start && (last || t < start + length);
      action.setEffectiveWeight(mine ? 1 : 0);
      action.time = THREE.MathUtils.clamp(t - start, 0, length);
      start += length;
    });
    rig.mixer.update(0);
  });

  return (
    <group ref={group} scale={ROOM_SCALE}>
      <primitive object={scene} />
    </group>
  );
}
