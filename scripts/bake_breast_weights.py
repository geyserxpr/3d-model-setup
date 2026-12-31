#!/usr/bin/env python3
"""Make a character model's breast bones usable by the game.

The model's file paints its breast bones (Breast.L / Breast.R, or mixamorig:LeftBreast /
RightBreast) weakly, partly or wholly as a fifth influence (JOINTS_1). three.js reads four
influences per vertex, so those bones would move little or nothing.
This keeps the painted area and its falloff, strengthens it, and stores it in the four
influences the game reads. Run it on a new export of the model, then convert the picture:

  python3 scripts/bake_breast_weights.py in.glb /tmp/baked.glb
  bunx @gltf-transform/cli webp /tmp/baked.glb public/models/<name>.glb --quality 90
"""
import json, struct, sys
import numpy as np

SHARE_MAX = 0.92   # share of the bone at the most strongly painted vertex
SHARE_CURVE = 0.6  # below 1 widens the fully soft middle; the edge still fades to nothing

src, dst = sys.argv[1], sys.argv[2]
f = open(src, "rb"); head = f.read(12)
n, _ = struct.unpack("<II", f.read(8)); j = json.loads(f.read(n))
bl, _ = struct.unpack("<II", f.read(8)); b = bytearray(f.read(bl))
CT = {5121: np.uint8, 5123: np.uint16, 5126: np.float32}

def where(i):
    a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]
    dt = np.dtype(CT[a["componentType"]]); size = dt.itemsize * 4
    return bv.get("byteOffset", 0) + a.get("byteOffset", 0), bv.get("byteStride", size), dt, a["count"]

def read(i):
    off, stride, dt, count = where(i)
    return np.stack([np.frombuffer(b, dtype=dt, count=4, offset=off + k * stride) for k in range(count)]).copy()

def write(i, values):
    off, stride, dt, count = where(i)
    for k in range(count):
        b[off + k * stride: off + k * stride + dt.itemsize * 4] = values[k].astype(dt).tobytes()

joints = j["skins"][0]["joints"]
# "Breast.L" or "mixamorig:LeftBreast", but not the "_End" tip bones, which carry no skin.
breast = [i for i, node in enumerate(joints)
          if "Breast" in (name := j["nodes"][node].get("name", "")) and not name.endswith("End")]
assert breast, "no Breast bones in the skin"
done = 0
for mesh in j["meshes"]:
    for prim in mesh["primitives"]:
        at = prim["attributes"]
        if "JOINTS_0" not in at: continue
        J0, W0 = read(at["JOINTS_0"]), read(at["WEIGHTS_0"]).astype(np.float64)
        J, W = J0.astype(np.int64), W0
        if "JOINTS_1" in at:
            J = np.concatenate([J, read(at["JOINTS_1"]).astype(np.int64)], 1)
            W = np.concatenate([W, read(at["WEIGHTS_1"]).astype(np.float64)], 1)
        # How strongly each vertex is painted to each breast bone, over all its influences.
        painted = np.stack([np.where((J == bone) & (W > 0), W, 0).sum(1) for bone in breast], 1)
        top = painted.max(0)
        if not (top > 0).any():
            assert "JOINTS_1" not in at, "more than four influences, and none of them a Breast bone"
            continue
        share = SHARE_MAX * (painted / np.where(top > 0, top, 1)) ** SHARE_CURVE
        over = share.sum(1) > SHARE_MAX  # painted to both sides: split the limit between them
        share[over] *= (SHARE_MAX / share[over].sum(1))[:, None]
        other = np.where(np.isin(J, breast), 0, W)
        for v in range(len(J)):
            mine = [(breast[k], share[v, k]) for k in range(len(breast)) if share[v, k] > 0]
            if not mine and J.shape[1] == 4: continue
            keep = np.argsort(-other[v])[: 4 - len(mine)]
            left = other[v, keep]
            left = left * (1 - sum(s for _, s in mine)) / (left.sum() or 1)
            pairs = mine + [(int(J[v, k]), w) for k, w in zip(keep, left)]
            J0[v] = [bone for bone, _ in pairs]
            W0[v] = [w for _, w in pairs]
            done += bool(mine)
        W0 /= W0.sum(1, keepdims=True)
        write(at["JOINTS_0"], J0); write(at["WEIGHTS_0"], W0)
        at.pop("JOINTS_1", None); at.pop("WEIGHTS_1", None)
assert done, "no vertex is painted to a Breast bone"
out = json.dumps(j, separators=(",", ":")).encode(); out += b" " * (-len(out) % 4)
with open(dst, "wb") as o:
    o.write(struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(out) + 8 + len(b)))
    o.write(struct.pack("<II", len(out), 0x4E4F534A)); o.write(out)
    o.write(struct.pack("<II", len(b), 0x004E4942)); o.write(b)
print(f"{done} vertices now follow {len(breast)} breast bones")
