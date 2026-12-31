// Keeps only the character of a cutscene file: drops the room around her (the game draws its own)
// and her textures (she wears the playable model's). Run with bun from a folder that has
// @gltf-transform/core and @gltf-transform/functions installed:
//   bun scripts/strip_cutscene_room.mjs in.glb public/models/out.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune } from "@gltf-transform/functions";

const [input, output] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
for (const node of doc.getRoot().listNodes()) {
  if (node.getMesh() && !node.getSkin()) node.dispose();
}
for (const material of doc.getRoot().listMaterials()) {
  material.setBaseColorTexture(null).setNormalTexture(null).setOcclusionTexture(null).setEmissiveTexture(null).setMetallicRoughnessTexture(null);
}
await doc.transform(prune({ keepLeaves: true, keepAttributes: true }));
await io.write(output, doc);
