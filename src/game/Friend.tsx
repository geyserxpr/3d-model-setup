import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { softenCharacter } from "./characterLight";
import { friendModel } from "./assets";
import { FRIEND_ROOM, standAdvance, type Friend as FriendState } from "./sim/friend";
import type { PlayerState } from "./sim/player";

useGLTF.preload(friendModel.url);

// Her file: 1.68 m tall with feet at y = 0, facing +X.
const FACING = -Math.PI / 2;
/** Raises her so she sits on the sofa cushion rather than in it. */
const SEAT_LIFT = 0;
const FADE = 0.25;

// From beside the television: the sofa on the left, the front door and Elise on the right.
const CAMERA_AT = new THREE.Vector3(-1.75, 1.55, 0.35);
const CAMERA_LOOK = new THREE.Vector3(0.25, 0.95, 2.85);
const CAMERA_FOV = 50;
const FRAMED_ASPECT = 16 / 10;

/** Frame Aly's arrival. A narrow screen sees more floor and ceiling, never less of the sides. */
export function frameFriendScene(camera: THREE.PerspectiveCamera): void {
  camera.position.copy(CAMERA_AT);
  camera.lookAt(CAMERA_LOOK);
  const half = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
  const fov = THREE.MathUtils.radToDeg(2 * Math.atan(half * Math.max(1, FRAMED_ASPECT / camera.aspect)));
  if (Math.abs(camera.fov - fov) > 1e-4) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

/** Aly: seated on the sofa, standing up, walking over, standing by Elise, then walking out. Only draws the sim's state. */
export function Friend({
  friend,
  player,
  warmUp,
  onLoaded,
}: {
  friend: FriendState;
  player: PlayerState;
  /** Drawn while the game loads, so her first showing does not stall. */
  warmUp: boolean;
  onLoaded: () => void;
}) {
  const { scene, animations } = useGLTF(friendModel.url);
  const group = useRef<THREE.Group>(null);

  const rig = useMemo(() => {
    const mixer = new THREE.AnimationMixer(scene);
    const action = (name: string, clip = animations.find((c) => c.name === name)) => (clip ? mixer.clipAction(clip) : null);
    // The standing clip carries her hips forward off the sofa. The sim moves her by the same
    // amount, so that travel is taken out of the clip: she ends it standing over her own feet.
    let standClip = animations.find((c) => c.name === "standing from seated")?.clone();
    const hips = scene.getObjectByName("mixamorigHips");
    const track = standClip?.tracks.find((t) => t.name === "mixamorigHips.position");
    if (standClip && hips?.parent && track) {
      scene.updateMatrixWorld(true);
      const metresPerUnit = hips.parent.getWorldScale(new THREE.Vector3()).x;
      for (let i = 0; i < track.times.length; i++) {
        track.values[i * 3] = (track.values[i * 3] ?? 0) - standAdvance(track.times[i] ?? 0) / metresPerUnit;
      }
    } else standClip = undefined;
    const stand = standClip ? mixer.clipAction(standClip) : null;
    if (stand) {
      stand.setLoop(THREE.LoopOnce, 1);
      stand.clampWhenFinished = true;
    }
    return { mixer, sit: action("seated_idle"), stand, walk: action("walking"), idle: action("standing_idle") };
  }, [scene, animations]);
  const current = useRef<THREE.AnimationAction | null>(null);

  useLayoutEffect(() => {
    softenCharacter(scene);
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.frustumCulled = false; // skinned bounds do not follow the animation
      }
    });
    current.current = null;
    onLoaded();
    return () => {
      rig.mixer.stopAllAction();
    };
  }, [scene, rig, onLoaded]);

  useFrame((_, rawDelta) => {
    const g = group.current;
    if (!g) return;
    g.visible = warmUp || (friend.phase !== "away" && friend.phase !== "gone" && player.room === FRIEND_ROOM);
    if (!g.visible) return;
    const seated = friend.phase === "away" || friend.phase === "seated";
    g.position.set(friend.x, seated ? SEAT_LIFT : friend.phase === "standing" ? SEAT_LIFT * (1 - friend.t / 0.6 > 0 ? 1 - friend.t / 0.6 : 0) : 0, friend.z);
    g.rotation.y = friend.yaw + FACING;

    const want = seated ? rig.sit : friend.phase === "standing" ? rig.stand : friend.phase === "walking" || friend.phase === "leaving" ? rig.walk : rig.idle;
    if (want && want !== current.current) {
      current.current?.fadeOut(FADE);
      want.reset().setEffectiveWeight(1).fadeIn(FADE).play();
      current.current = want;
    }
    if (rig.stand && want === rig.stand) {
      // The sim owns the clock of this clip, so her feet and her place on the floor stay in step.
      rig.stand.paused = true;
      rig.stand.time = Math.min(friend.t, rig.stand.getClip().duration);
    }
    rig.mixer.update(Math.min(rawDelta, 0.05));
  });

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  );
}
