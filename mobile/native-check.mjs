import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const read = (p) => readFileSync(p, "utf8");
assert.match(
  read("android/app/src/main/AndroidManifest.xml"),
  /android.permission.CAMERA/,
);
assert.match(read("ios/App/App/Info.plist"), /NSCameraUsageDescription/);
const hash = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const assets = Array.from(
  read("dist/index.html").matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g),
  (m) => m[1],
);
assert(assets.length >= 2);
for (const root of [
  "android/app/src/main/assets/public",
  "ios/App/App/public",
]) {
  for (const file of [
    ...assets,
    "/index.html",
    "/models/face_landmarker.task",
    "/models/pose_landmarker_lite.task",
    "/wasm/vision_wasm_internal.wasm",
  ]) {
    assert(existsSync(root + file));
    assert.equal(hash(root + file), hash("dist" + file));
  }
  console.log("Matched JS, CSS, index and vision assets:", root);
}
