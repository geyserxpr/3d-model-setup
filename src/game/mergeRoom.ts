import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * A room file holds one small mesh per piece of furniture and material, each its own draw.
 * Nothing in a room moves, so pieces that share a material are joined into one mesh.
 * Subtrees for which `keep` is true (the fridge, the wardrobe) stay as they are: the game hides them.
 */
export function mergeStaticMeshes(root: THREE.Object3D, keep: (o: THREE.Object3D) => boolean): void {
  if (root.userData["merged"]) return;
  root.userData["merged"] = true;
  root.updateMatrixWorld(true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map<string, THREE.Mesh[]>();

  const visit = (o: THREE.Object3D) => {
    if (!o.visible || (o !== root && keep(o))) return;
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && mergeable(mesh)) {
      const key = signature(mesh);
      const list = groups.get(key);
      if (list) list.push(mesh);
      else groups.set(key, [mesh]);
    }
    for (const c of o.children) visit(c);
  };
  visit(root);

  const place = new THREE.Matrix4();
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((m) => m.geometry.clone().applyMatrix4(place.multiplyMatrices(toRoot, m.matrixWorld)));
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    if (!merged) continue; // these pieces stay separate
    const first = meshes[0] as THREE.Mesh;
    const joined = new THREE.Mesh(merged, first.material);
    joined.name = `joined_${(first.material as THREE.Material).name}`;
    joined.castShadow = first.castShadow;
    joined.receiveShadow = true;
    root.add(joined);
    for (const m of meshes) m.removeFromParent();
  }

  // Nothing here moves again: skip rebuilding every piece's placement each frame.
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o === root) return;
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
}

function mergeable(mesh: THREE.Mesh): boolean {
  if ((mesh as THREE.SkinnedMesh).isSkinnedMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return false;
  if (mesh.children.length > 0 || Array.isArray(mesh.material) || mesh.material.transparent) return false;
  const g = mesh.geometry;
  if (Object.keys(g.morphAttributes).length > 0) return false;
  if (!(g.getAttribute("position")?.array instanceof Float32Array)) return false;
  for (const a of Object.values(g.attributes)) {
    if ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return false;
  }
  // A mirrored piece would come out inside out.
  return mesh.matrixWorld.determinant() > 0;
}

/** Pieces join only when they share a material and store the same kinds of data. */
function signature(mesh: THREE.Mesh): string {
  const g = mesh.geometry;
  const attrs = Object.entries(g.attributes)
    .map(([name, a]) => `${name}:${a.array.constructor.name}:${a.itemSize}:${a.normalized}`)
    .sort()
    .join(",");
  return `${(mesh.material as THREE.Material).uuid}|${g.index ? "i" : "n"}|${attrs}`;
}
