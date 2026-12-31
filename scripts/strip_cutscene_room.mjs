// Keeps only the character of a cutscene file: drops the room around her (the game draws its own)
// and her textures (she wears the playable model's). Run with bun from a folder that has
// @gltf-transform/core and @gltf-transform/functions installed:
//   bun scripts/strip_cutscene_room.mjs in.glb public/models/out.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune } from "@gltf-transform/functions";

// A third argument names the characters (mesh node names, comma separated) that keep their own textures,
// for somebody who has no playable model to borrow them from:
//   bun scripts/strip_cutscene_room.mjs cut_03.glb public/models/hug_scene.glb "Little Brother"
const [input, output, keep = ""] = process.argv.slice(2);
const keepTextures = new Set(keep.split(",").filter(Boolean));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
for (const node of doc.getRoot().listNodes()) {
  if (node.getMesh() && !node.getSkin()) node.dispose();
}
const kept = new Set();
for (const node of doc.getRoot().listNodes()) {
  if (!keepTextures.has(node.getName())) continue;
  for (const primitive of node.getMesh()?.listPrimitives() ?? []) kept.add(primitive.getMaterial());
}
for (const material of doc.getRoot().listMaterials()) {
  if (kept.has(material)) continue;
  material.setBaseColorTexture(null).setNormalTexture(null).setOcclusionTexture(null).setEmissiveTexture(null).setMetallicRoughnessTexture(null);
}
await doc.transform(prune({ keepLeaves: true, keepAttributes: true }));
await io.write(output, doc);
