import * as THREE from "three";

// Look constants. The ceiling lights shine straight down, which leaves the eyes and the
// underside of the fringe unlit and burns out the skin. Characters therefore take less of
// that direct light and show part of their own painted colours evenly, like a drawn face.
export const CHARACTER_DIRECT = 0.5; // share of the room's light a character takes
export const CHARACTER_FILL = 0.42; // share of her own colours shown whatever the light
export const CHARACTER_FILL_TINT = "#ffe6d0"; // warm, like the room lights

/** Soften how a character model is lit. Safe to call again on the same model. */
export function softenCharacter(model: THREE.Object3D): void {
  model.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const mat = m as THREE.MeshStandardMaterial;
      if (!mat.isMeshStandardMaterial || mat.userData["softened"]) continue;
      mat.userData["softened"] = true;
      mat.color.multiplyScalar(CHARACTER_DIRECT);
      mat.emissiveMap = mat.map;
      mat.emissive.set(CHARACTER_FILL_TINT);
      mat.emissiveIntensity = CHARACTER_FILL;
      mat.needsUpdate = true;
    }
  });
}
