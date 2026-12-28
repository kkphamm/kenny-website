import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  ANIMATION_DOCUMENT_VERSION, assertValidAnimationDocument, keyed, marker,
  materials3d, scene3d, withComputedRevision, type AnimationDocument, type Scene3DOptions,
} from "@clayzo/animation/authoring";

const tile = 192;
const frames = 82;
const frameTicks = 8;
const duration = frames * frameTicks;
const landingFrame = 73;
const touchdown = landingFrame * frameTicks;
const idleSize = 80;
const idleDuration = 1440;
const footerSize = { width: 320, height: 192 };
const footerFrames = 112;
const footerFrameTicks = 12;
const footerDuration = footerFrames * footerFrameTicks;
const output = process.argv[2] ?? ".";
mkdirSync(output, { recursive: true });

const v = (x: number, y: number, z: number) => ({ x, y, z });
const glide = { x1: 0.28, y1: 0.25, x2: 0.62, y2: 0.92 };
const settle = { x1: 0.24, y1: 0.54, x2: 0.48, y2: 1 };
const pose = {
  position: keyed("flight.depth", [[0, v(0, 0, 0.05), glide], [19 * frameTicks, v(0, 0, 0.34), glide], [42 * frameTicks, v(0, 0, -0.28), settle], [touchdown, v(0, 0, 0)]]),
  rotation: keyed("flight.bank", [[0, v(3, 33, -15), glide], [20 * frameTicks, v(-3, -6, -8), glide], [42 * frameTicks, v(4, -34, 11), glide], [61 * frameTicks, v(-3, -11, 6), settle], [touchdown, v(1, 0, 0)]]),
  scale: keyed("flight.scale", [[0, 0.98, glide], [20 * frameTicks, 1.02, glide], [45 * frameTicks, 0.93, settle], [touchdown, 0.47]]),
  squash: keyed("flight.squash", [[0, 1], [20 * frameTicks, 1.01], [42 * frameTicks, 0.98], [69 * frameTicks, 1.046], [touchdown, 0.89, settle], [77 * frameTicks, 1.025, settle], [81 * frameTicks, 1]]),
};
const orbit = Array.from({ length: 49 }, (_, index) => ({ tick: index * idleDuration / 48, angle: index * Math.PI / 24 }));
const idlePose = {
  position: keyed("idle.position", orbit.map(({ tick, angle }) => [tick, v(0.105 * Math.sin(angle), 0.078 * (1 - Math.cos(angle)), 0)])),
  rotation: keyed("idle.turn", orbit.map(({ tick, angle }) => [tick, v(1 + 2 * Math.sin(angle), -9 * Math.sin(angle), -5 * Math.sin(angle))])),
  scale: 0.47,
};
// The depth plane crosses at the side margins, clear of the live footer lettering.
const footerRoute = [
  [-1.37, 0.38, -0.76], [-0.90, 0.58, -0.94], [-0.05, 0.56, -1.0],
  [0.83, 0.50, -0.91], [1.51, 0.57, -0.53], [1.73, 0.28, 0.07],
  [1.21, -0.09, 0.64], [0.42, -0.34, 0.85], [0.72, -0.14, 0.88],
  [0.08, -0.43, 0.77], [-0.81, -0.45, 0.48], [-1.55, -0.34, 0.16],
  [-1.75, -0.03, -0.28], [-1.62, 0.17, -0.59],
];
function footerPosition(frame: number) {
  const phase = (frame + footerFrames) % footerFrames * footerRoute.length / footerFrames;
  const index = Math.floor(phase);
  const u = phase - index;
  const knot = (offset: number) => footerRoute[(index + offset + footerRoute.length) % footerRoute.length];
  const [a, b, c, d] = [knot(-1), knot(0), knot(1), knot(2)];
  const axis = (n: number) => {
    const tangent = c[n] - a[n];
    const curve = 2 * a[n] - 5 * b[n] + 4 * c[n] - d[n];
    const turn = -a[n] + 3 * b[n] - 3 * c[n] + d[n];
    return b[n] + 0.5 * u * (tangent + u * (curve + u * turn));
  };
  return v(axis(0), axis(1), axis(2));
}
const footerOrbit = Array.from({ length: footerFrames + 1 }, (_, frame) => {
  const position = footerPosition(frame);
  const before = footerPosition(frame - 1);
  const after = footerPosition(frame + 1);
  const dx = after.x - before.x;
  const rotation = v(4 + 50 * (after.y - before.y), 142 * dx, -58 * dx);
  return { tick: frame * footerFrameTicks, position, rotation, scale: 0.48 + 0.16 * position.z };
});
const footerPose = {
  position: keyed("footer.orbit", footerOrbit.map(({ tick, position }) => [tick, position])),
  rotation: keyed("footer.bank", footerOrbit.map(({ tick, rotation }) => [tick, rotation])),
  scale: keyed("footer.approach", footerOrbit.map(({ tick, scale }) => [tick, scale])),
};
writeFileSync(join(output, "footer-depth.json"), JSON.stringify(footerOrbit.slice(0, footerFrames).map(({ position }) => position.z > 0)));

const palettes = {
  light: { coat: "#a4bc7d", tip: "#f3f9da", root: "#748952", cheek: "#dda595", key: "#fff5eb", rim: "#e6f7da", eye: "#282525" },
  dark: { coat: "#ce905a", tip: "#ffe5bd", root: "#915a36", cheek: "#eb9b83", key: "#ffead7", rim: "#ffdbad", eye: "#342426" },
  gojo: { coat: "#fcfcff", tip: "#ffffff", root: "#c7c9d1", cheek: "#e6a6b8", key: "#fffdfd", rim: "#f7fbff", eye: "#172235" },
};

for (const [theme, p] of Object.entries(palettes)) {
  const fluff = materials3d.down(p.coat, p.tip);
  const eyes = { color: p.eye, roughness: 0.18, clearcoat: 0.8 };
  const sceneOptions: Scene3DOptions = {
    x: tile / 2, y: tile / 2, width: tile, height: tile, outTick: duration,
    camera: { position: v(0, 0, 5), target: v(0, 0, 0), fov: 30 },
    environment: { preset: "studio", background: "transparent", intensity: 0.98 },
    lights: [
      { id: "key", type: "directional", direction: v(0.57, -0.75, -1), color: p.key, intensity: 2.65 },
      { id: "rim", type: "directional", direction: v(-0.69, -0.35, 1), color: p.rim, intensity: 3.05 },
    ],
    objects: [
      { id: "body-pivot", geometry: { type: "group" }, transform: pose },
      { id: "round-coat", parentId: "body-pivot", geometry: { type: "blob", resolution: 80, parts: [
        { shape: "ellipsoid", radius: v(0.79, 0.754, 0.73), position: v(0, 0, 0) },
        { shape: "ellipsoid", radius: v(0.16, 0.112, 0.13), position: v(-0.40, -0.15, 0.62), mode: "paint", color: p.cheek, blend: 0.135 },
        { shape: "ellipsoid", radius: v(0.16, 0.112, 0.13), position: v(0.40, -0.15, 0.62), mode: "paint", color: p.cheek, blend: 0.135 },
      ] }, material: { ...fluff, roughness: 0.71, sheen: 0.45, sheenColor: p.tip,
        pattern: { type: "noise", color: p.tip, scale: 60, bump: 0.072 },
        sparkle: { amount: 24, size: 0.013, density: 0.23 },
        fuzz: { ...fluff.fuzz, rootColor: p.root, comb: v(0.42, -0.58, 0.1), length: 0.206, density: 81, shells: 48, thickness: 0.87, clump: 0.71, clumpSize: 0.045, tousle: 0.42, lengthVariation: 0.44, softTips: 0.4, selfShadow: 0.64 } } },
      { id: "eye", parentId: "body-pivot", geometry: { type: "sphere", radius: 0.102 }, transform: { position: v(-0.21, 0.06, 0.769), scale: v(0.8, 1.14, 0.86) }, material: eyes },
      { id: "wink", parentId: "body-pivot", geometry: { type: "tube", radius: 0.031, points: [v(0.108, 0.039, 0.808), v(0.166, 0.090, 0.817), v(0.229, 0.094, 0.802), v(0.303, 0.043, 0.767)] }, material: eyes },
    ],
  };

  for (const clip of theme === "gojo" ? [theme] : [theme, `idle-${theme}`, `footer-${theme}`]) {
    const idle = clip.startsWith("idle-");
    const footer = clip.startsWith("footer-");
    const gojo = clip === "gojo";
    const looping = idle || footer;
    const size = idle ? idleSize : gojo ? 256 : tile;
    const { width, height } = footer ? footerSize : { width: size, height: size };
    const length = footer ? footerDuration : idle ? idleDuration : gojo ? frameTicks : duration;
    const scene = scene3d("mascot", {
      ...sceneOptions, x: width / 2, y: height / 2, width: idle ? tile : width, height: idle ? tile : height, outTick: length,
      camera: footer ? { position: v(0, 0, 5.5), target: v(0, 0, 0), fov: 30 } : sceneOptions.camera,
      objects: [{ ...sceneOptions.objects[0], transform: footer ? footerPose : idle ? idlePose : gojo ? { rotation: v(1, 0, 0) } : pose }, ...sceneOptions.objects.slice(1)],
    });
    const document: AnimationDocument = withComputedRevision({
      version: ANIMATION_DOCUMENT_VERSION, id: `mascot-${clip}`, name: `Blob (${clip})`,
      canvas: { width, height, pixelAspectRatio: 1, backgroundColor: { r: 0, g: 0, b: 0, a: 0 } },
      timing: { ticksPerSecond: 240, frameRate: { numerator: looping ? 20 : 30, denominator: 1 }, durationTicks: length, displayStartTick: 0 },
      assets: {}, rootCompositionId: "main", components: {},
      compositions: { main: { id: "main", name: "Main", width, height, durationTicks: length, nodes: { mascot: scene }, rootNodeIds: ["mascot"] } },
      markers: looping || gojo ? [] : [marker("over-headline", 20 * frameTicks), marker("bank", 42 * frameTicks), marker("touchdown", touchdown)],
      design: { tokens: { looping } }, capabilities: { required: [], optional: [], unsupportedPolicy: "warn" },
    });
    assertValidAnimationDocument(document);
    writeFileSync(join(output, `${clip}.json`), JSON.stringify(document));
  }
}

// CSS headline-relative positions keep the Clayzo flight aligned at every viewport size.
const arcs = [
  [[-0.44, 0.10], [-0.14, -0.43], [0.60, -0.42], [0.88, 0.20]],
  [[0.88, 0.20], [1.18, 0.86], [0.84, 1.42], [0.50, 1.46]],
];
const path = Array.from({ length: frames }, (_, index) => {
  const time = Math.min(index / landingFrame, 1);
  const t = time * time * (3 - 2 * time);
  const arc = t < 0.47 ? arcs[0] : arcs[1];
  const u = t < 0.47 ? t / 0.47 : (t - 0.47) / 0.53;
  const s = 1 - u;
  const coordinate = (axis: number) => s ** 3 * arc[0][axis] + 3 * s ** 2 * u * arc[1][axis] + 3 * s * u ** 2 * arc[2][axis] + u ** 3 * arc[3][axis];
  const land = Math.max(0, (t - 0.59) / 0.41);
  return [coordinate(0), coordinate(1), land * land * (3 - 2 * land)].map(value => Number(value.toFixed(4)));
});
writeFileSync(join(output, "path.json"), JSON.stringify({ frames: path }) + "\n");
