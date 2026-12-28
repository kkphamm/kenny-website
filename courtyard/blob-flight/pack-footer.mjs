import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import CanvasKitInit from "canvaskit-wasm";

// Run author.mts, then `clayzo export footer-light.json light-frames --format png-sequence --alpha preserve --full-resolution`.
const [renderDir, siteDir] = process.argv.slice(2);
assert(renderDir && siteDir, "Usage: node pack-footer.mjs <render directory> <site asset directory>");
const width = 320;
const height = 192;
const tile = 112;
const columns = 8;
const depth = JSON.parse(readFileSync(join(renderDir, "footer-depth.json"), "utf8"));
const arrival = JSON.parse(readFileSync(join(renderDir, "footer-arrival.json"), "utf8"));
assert.equal(depth.length, 180);
assert(depth.every(value => typeof value === "boolean") && depth.includes(true) && depth.includes(false));
assert.equal(depth[0], depth.at(-1));
assert.deepEqual(arrival[0], [1, 1, 0, 0]);
assert.deepEqual(arrival.at(-1), [0, 0, 0, 1]);
const kit = await CanvasKitInit();
const paint = new kit.Paint();
const pixelInfo = { width, height, colorType: kit.ColorType.RGBA_8888, alphaType: kit.AlphaType.Unpremul, colorSpace: kit.ColorSpace.SRGB };
const frameDir = join(renderDir, "light-frames");
assert.equal(readdirSync(frameDir).filter(name => /^frame-\d+\.png$/.test(name)).length, depth.length);
const surface = kit.MakeSurface(tile * columns, tile * Math.ceil(depth.length / columns));
assert(surface, "Could not create footer atlas");
const canvas = surface.getCanvas();
canvas.clear(kit.TRANSPARENT);
const light = depth.map((front, frame) => {
  const filename = `frame-${String(frame).padStart(6, "0")}.png`;
  const image = kit.MakeImageFromEncoded(readFileSync(join(frameDir, filename)));
  assert(image && image.width() === width && image.height() === height, `Invalid Clayzo footer frame ${filename}`);
  const pixels = image.readPixels(0, 0, pixelInfo);
  assert(pixels, `Could not read alpha in ${filename}`);
  let left = width, right = -1, top = height, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!pixels[(y * width + x) * 4 + 3]) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  const cropWidth = right - left + 1;
  const cropHeight = bottom - top + 1;
  assert(cropWidth > 0 && cropWidth <= tile && cropHeight > 0 && cropHeight <= tile, `Footer crop ${filename} is ${cropWidth}×${cropHeight}`);
  assert(left > 0 && top > 0 && right < width - 1 && bottom < height - 1, `Footer crop ${filename} touches the stage edge`);
  const x = frame % columns * tile;
  const y = Math.floor(frame / columns) * tile;
  canvas.drawImageRect(image, [left, top, right + 1, bottom + 1], [x, y, x + cropWidth, y + cropHeight], paint);
  image.delete();
  return [left, top, cropWidth, cropHeight, front];
});
const snapshot = surface.makeImageSnapshot();
const bytes = snapshot.encodeToBytes(kit.ImageFormat.PNG);
assert(bytes, "Could not encode footer atlas");
const png = join(renderDir, "footer-light-atlas.png");
writeFileSync(png, bytes);
execFileSync("cwebp", ["-quiet", "-q", "76", "-m", "6", png, "-o", join(siteDir, "footer-light.webp")]);
snapshot.delete();
surface.delete();
paint.delete();
writeFileSync(join(siteDir, "footer-path.json"), JSON.stringify({ light, arrival }) + "\n");
