import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import CanvasKitInit from "canvaskit-wasm";

// Run after author.mts and the Clayzo exports.
// For light and gojo: `clayzo export <clip>.json <clip>-frames --format png-sequence --alpha preserve --full-resolution`.
// Idle: `clayzo export idle-light.json idle-light.webp --format webp --alpha preserve --quality 79`.
// Mobile idle: `clayzo export idle-light.json idle-light-mobile.webp --format webp --alpha preserve --max-dimension 60 --step 16 --quality 44`.
const [renderDir, siteDir] = process.argv.slice(2);
assert(renderDir && siteDir, "Usage: node pack.mjs <render directory> <site asset directory>");
const tile = 192;
const columns = 8;
const rest = 80;
const path = JSON.parse(readFileSync(join(renderDir, "path.json"), "utf8"));
assert(path.frames.length > 1);
assert.equal(path.frames.length, path.windows.length);
assert.equal(path.frames.at(-1)[2], 1);
const kit = await CanvasKitInit();

function save(surface, filename, quality = "93", width = 0) {
  const image = surface.makeImageSnapshot();
  const bytes = image.encodeToBytes(kit.ImageFormat.PNG);
  assert(bytes, `Could not encode ${filename}`);
  const png = join(renderDir, `${filename}.png`);
  writeFileSync(png, bytes);
  const resize = width ? ["-alpha_q", "90", "-resize", String(width), "0"] : [];
  execFileSync("cwebp", ["-quiet", "-m", "6", "-q", quality, "-sharp_yuv", ...resize, png, "-o", join(siteDir, filename)]);
  image.delete();
  surface.delete();
  return png;
}

function readFrame(clip, frame) {
  const name = `frame-${String(frame).padStart(6, "0")}.png`;
  const image = kit.MakeImageFromEncoded(readFileSync(join(renderDir, `${clip}-frames`, name)));
  assert(image && image.width() === tile && image.height() === tile, `Invalid Clayzo ${clip} frame ${name}`);
  return image;
}

function makeAtlas(clip, frameCount) {
  const atlas = kit.MakeSurface(tile * columns, tile * Math.ceil(frameCount / columns));
  assert(atlas, `Could not create ${clip} atlas`);
  const canvas = atlas.getCanvas();
  canvas.clear(kit.TRANSPARENT);
  for (let frame = 0; frame < frameCount; frame++) {
    const image = readFrame(clip, frame);
    canvas.drawImage(image, frame % columns * tile, Math.floor(frame / columns) * tile);
    image.delete();
  }
  return atlas;
}

const png = save(makeAtlas("light", path.frames.length), "light.webp", "82", 176 * columns);
execFileSync("cwebp", ["-quiet", "-m", "6", "-q", "73", "-alpha_q", "85", "-sharp_yuv", "-resize", String(144 * columns), "0", png,
  "-o", join(siteDir, "light-mobile.webp")]);

const still = kit.MakeSurface(rest, rest);
const paint = new kit.Paint();
const inset = (tile - rest) / 2;
const image = readFrame("light", path.frames.length - 1);
still.getCanvas().clear(kit.TRANSPARENT);
still.getCanvas().drawImageRect(image, [inset, inset, inset + rest, inset + rest], [0, 0, rest, rest], paint);
image.delete();
paint.delete();
save(still, "rest-light.webp");
copyFileSync(join(renderDir, "idle-light.webp"), join(siteDir, "idle-light.webp"));
copyFileSync(join(renderDir, "idle-light-mobile.webp"), join(siteDir, "idle-light-mobile.webp"));
save(makeAtlas("gojo", 48), "gojo.webp", "76");
writeFileSync(join(siteDir, "path.json"), JSON.stringify(path) + "\n");
