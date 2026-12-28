import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import CanvasKitInit from "canvaskit-wasm";

// Run after author.mts and the full-resolution Clayzo exports for both themes.
// Entrance: `clayzo export <theme>.json <theme>-frames --format png-sequence --alpha preserve`.
// Idle: `clayzo export idle-<theme>.json idle-<theme>.webp --format webp --alpha preserve`.
// Gojo: `clayzo render-frame gojo.json gojo.png --tick 0` followed by `cwebp gojo.png -o gojo.webp`.
const [renderDir, siteDir] = process.argv.slice(2);
assert(renderDir && siteDir, "Usage: node pack.mjs <render directory> <site asset directory>");
const tile = 192;
const columns = 8;
const rest = 80;
const path = JSON.parse(readFileSync(join(renderDir, "path.json"), "utf8"));
assert(path.frames.length > 1);
assert.equal(path.frames.at(-1)[2], 1);
const kit = await CanvasKitInit();

function save(surface, filename, quality = "93") {
  const image = surface.makeImageSnapshot();
  const bytes = image.encodeToBytes(kit.ImageFormat.PNG);
  assert(bytes, `Could not encode ${filename}`);
  const png = join(renderDir, `${filename}.png`);
  writeFileSync(png, bytes);
  execFileSync("cwebp", ["-quiet", "-m", "6", "-q", quality, "-sharp_yuv", png, "-o", join(siteDir, filename)]);
  image.delete();
  surface.delete();
  return png;
}

for (const theme of ["light", "dark"]) {
  const atlas = kit.MakeSurface(tile * columns, tile * Math.ceil(path.frames.length / columns));
  const still = kit.MakeSurface(rest, rest);
  const paint = new kit.Paint();
  const inset = (tile - rest) / 2;
  const canvas = atlas.getCanvas();
  canvas.clear(kit.TRANSPARENT);
  still.getCanvas().clear(kit.TRANSPARENT);
  path.frames.forEach((_, frame) => {
    const filename = `frame-${String(frame).padStart(6, "0")}.png`;
    const image = kit.MakeImageFromEncoded(readFileSync(join(renderDir, `${theme}-frames`, filename)));
    assert(image && image.width() === tile && image.height() === tile, `Invalid Clayzo frame ${filename}`);
    canvas.drawImage(image, frame % columns * tile, Math.floor(frame / columns) * tile);
    if (frame === path.frames.length - 1) {
      still.getCanvas().drawImageRect(image, [inset, inset, inset + rest, inset + rest], [0, 0, rest, rest], paint);
    }
    image.delete();
  });
  const png = save(atlas, `${theme}.webp`, "89");
  execFileSync("cwebp", ["-quiet", "-m", "6", "-q", "89", "-sharp_yuv", "-resize", String(160 * columns), "0", png,
    "-o", join(siteDir, `${theme}-mobile.webp`)]);
  save(still, `rest-${theme}.webp`);
  copyFileSync(join(renderDir, `idle-${theme}.webp`), join(siteDir, `idle-${theme}.webp`));
  paint.delete();
}
copyFileSync(join(renderDir, "gojo.webp"), join(siteDir, "gojo.webp"));
writeFileSync(join(siteDir, "path.json"), JSON.stringify(path) + "\n");
