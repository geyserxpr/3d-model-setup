import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { softenCharacter } from "./characterLight";
import { eliseCasualModel, hugSceneModel } from "./assets";
import { HUG_SCALE, type HugStage } from "./sim/brother";
import { ROOM_SCALE } from "./sim/collision";
import type { Story } from "./sim/story";

useGLTF.preload(hugSceneModel.url);

// The camera of the user's reference picture, solved from where the plant, the curtain and the front
// door sit in it: beside the balcony curtain, a little above her shoulder, with Elise in the middle
// of the frame and the front door to her right.
const CAMERA_AT = new THREE.Vector3(-2.35, 1.55, -0.15).multiplyScalar(ROOM_SCALE);
const LOOK_HEIGHT = 1.1;
const CAMERA_FOV = 58;
const PICTURE_ASPECT = 1327 / 775;
const LOOK = new THREE.Vector3();

/** Frame the shot, aimed at Elise. A screen narrower than the picture sees more floor and ceiling, never less of the sides. */
export function frameHugScene(camera: THREE.PerspectiveCamera, stage: HugStage): void {
  camera.position.copy(CAMERA_AT);
  camera.lookAt(LOOK.set(stage.x * ROOM_SCALE, LOOK_HEIGHT, stage.z * ROOM_SCALE));
  const half = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
  const fov = THREE.MathUtils.radToDeg(2 * Math.atan(half * Math.max(1, PICTURE_ASPECT / camera.aspect)));
  if (Math.abs(camera.fov - fov) > 1e-4) {
    camera.fov = fov;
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
