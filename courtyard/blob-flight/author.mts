import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  ANIMATION_DOCUMENT_VERSION, assertValidAnimationDocument, keyed, marker,
  materials3d, scene3d, valueAt, withComputedRevision, type AnimationDocument, type Key, type Scene3DOptions,
} from "@clayzo/animation/authoring";

const tile = 192;
const frames = 148;
const frameTicks = 8;
const duration = frames * frameTicks;
const flightTick = (frame: number) => Math.round(frame * (frames - 1) / 81 * frameTicks);
const touchdown = flightTick(73);
const idleSize = 80;
const idleDuration = 1440;
const gojoDuration = 48 * 12;
const footerSize = { width: 320, height: 192 };
const footerFrames = 180;
const footerFrameTicks = 8;
const footerDuration = footerFrames * footerFrameTicks;
const output = process.argv[2] ?? ".";
mkdirSync(output, { recursive: true });

const v = (x: number, y: number, z: number) => ({ x, y, z });
const glide = { x1: 0.28, y1: 0.25, x2: 0.62, y2: 0.92 };
const settle = { x1: 0.24, y1: 0.54, x2: 0.48, y2: 1 };
const pose = {
  position: keyed("flight.depth", [[0, v(0, 0, 0.05), glide], [flightTick(19), v(0, 0, 0.34), glide], [flightTick(42), v(0, 0, -0.28), settle], [touchdown, v(0, 0, 0)]]),
  rotation: keyed("flight.bank", [[0, v(3, 33, -15), glide], [flightTick(20), v(-3, -6, -8), glide], [flightTick(42), v(4, -34, 11), glide], [flightTick(61), v(-3, -11, 6), settle], [touchdown, v(1, 0, 0)]]),
  scale: keyed("flight.scale", [[0, 0.98, glide], [flightTick(20), 1.02, glide], [flightTick(45), 0.93, settle], [touchdown, 0.47]]),
  squash: keyed("flight.squash", [[0, 1], [flightTick(20), 1.01], [flightTick(42), 0.98], [flightTick(69), 1.046], [touchdown, 0.89, settle], [flightTick(77), 1.025, settle], [flightTick(81), 1]]),
};
const orbit = Array.from({ length: 49 }, (_, index) => ({ tick: index * idleDuration / 48, angle: index * Math.PI / 24 }));
const idlePose = {
  position: keyed("idle.position", orbit.map(({ tick, angle }) => [tick, v(0.105 * Math.sin(angle), 0.078 * (1 - Math.cos(angle)), 0)])),
  rotation: keyed("idle.turn", orbit.map(({ tick, angle }) => [tick, v(1 + 2 * Math.sin(angle), -9 * Math.sin(angle), -5 * Math.sin(angle))])),
  scale: 0.47,
};
// Depth switches at the outside edges so the return can dip behind the live lettering.
const footerRoute = [
  [-1.41, 0.28, -0.77], [-1.05, 0.46, -0.94], [-0.57, 0.47, -0.99],
  [-0.24, 0.56, -0.99], [0.21, 0.69, -0.92], [0.82, 0.68, -0.84],
  [1.30, 0.63, -0.58], [1.64, 0.49, -0.24], [1.74, 0.29, 0.12],
  [1.58, 0.08, 0.48], [1.19, -0.01, 0.80], [0.86, -0.17, 0.92],
  [0.55, -0.46, 0.77], [-0.02, -0.65, 0.48], [-0.71, -0.64, 0.29],
  [-1.32, -0.53, 0.17], [-1.65, -0.35, 0.05], [-1.76, -0.14, -0.20],
  [-1.65, 0.08, -0.50],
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
  const dx = (after.x - before.x) * footerFrames / 132;
  const dy = (after.y - before.y) * footerFrames / 132;
  const rotation = v(3 + 75 * dy, 155 * dx, -85 * dx);
  return { tick: frame * footerFrameTicks, position, rotation, scale: 0.47 + 0.18 * position.z };
});
const footerPose = {
  position: keyed("footer.orbit", footerOrbit.map(({ tick, position }) => [tick, position])),
  rotation: keyed("footer.bank", footerOrbit.map(({ tick, rotation }) => [tick, rotation])),
  scale: keyed("footer.approach", footerOrbit.map(({ tick, scale }) => [tick, scale])),
};
writeFileSync(join(output, "footer-depth.json"), JSON.stringify(footerOrbit.slice(0, footerFrames).map(({ position }) => position.z > 0)));

// The live layout supplies the launch point. These curves carry it into the orbit's tangent.
const footerArrivalTracks = [
  keyed("footer.arrival.sweep", [[0, 1, { x1: .37, y1: .08, x2: .56, y2: 1 }], [232, 0]]),
  keyed("footer.arrival.drop", [[0, 1, { x1: .29, y1: .35, x2: .62, y2: 1 }], [232, 0]]),
  keyed("footer.arrival.lift", [[0, 0, glide], [96, 18, { x1: .38, y1: 0, x2: .56, y2: 1 }], [232, 0]]),
  keyed("footer.arrival.opacity", [[0, 0, glide], [64, 1]]),
];
writeFileSync(join(output, "footer-arrival.json"), JSON.stringify(Array.from({ length: 30 }, (_, frame) =>
  footerArrivalTracks.map(track => Number(valueAt(track, frame * footerFrameTicks).toFixed(4))))));

// The short, open arc wraps the lower coat, leaving the face and complete silhouette visible.
const lightArc = Array.from({ length: 26 }, (_, index) => {
  const angle = -1.25 + 3.0 * index / 25;
  return v(.95 * Math.sin(angle), -.26 + .105 * Math.sin(2.5 * angle) + .06 * Math.cos(angle), .9 * Math.cos(angle));
});

// Evaluate a tall curved softbox in reflected world space. Only the fur grain is local.
const shimmer = `fn surface(s: Surface3D) -> Material3D {
  var material = s.material;
  let reflection = reflect(-normalize(s.view), normalize(s.normal));
  let height = reflection.y;
  let longitude = atan2(reflection.x, reflection.z);
  let source = 0.84 + s.params.travel * sin(s.params.phase);
  let curve = source + 0.22 * height * height + 0.16 * sin(4.7 * height);
  let offset = longitude - curve;
  let distance = abs(atan2(sin(offset), cos(offset)));
  let band = (1.0 - smoothstep(0.04, 0.43, distance))
    * (1.0 - smoothstep(0.59, 0.99, abs(height + 0.06)));
  let broken = 0.72 + 0.28 * smoothstep(0.23, 0.67, value_noise3(s.local * 15.0));
  let flecks = smoothstep(0.73, 0.88, value_noise3(s.local * 34.0));
  let facing = smoothstep(0.21, 0.52, dot(s.normal, s.view));
  let light = band * broken * facing;
  material.color = mix(material.color, s.params.tint.rgb, light * 0.17);
  material.emissive += s.params.tint.rgb * light * (0.37 + 0.72 * flecks);
  return material;
}`;

const p = { coat: "#a4bc7d", tip: "#f3f9da", root: "#748952", key: "#fff5eb", rim: "#e6f7da", eye: "#282525", light: "#e6f8b9", halo: "#d3ef89", shine: "#f7ffe4" };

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
      { shape: "ellipsoid", radius: v(0.8, 0.763, 0.745), position: v(0, 0, 0) },
    ] }, material: { ...fluff, roughness: 0.71, sheen: 0.45, sheenColor: p.tip,
      pattern: { type: "noise", color: p.tip, scale: 60, bump: 0.072 },
      sparkle: { amount: 17, size: 0.013, density: 0.2 },
      fuzz: { ...fluff.fuzz, rootColor: p.root, comb: v(0.42, -0.58, 0.1), length: 0.192, density: 96, shells: 36, thickness: 0.87, clump: 0.71, clumpSize: 0.045, tousle: 0.42, lengthVariation: 0.44, softTips: 0.4, selfShadow: 0.64 } } },
    { id: "eye", parentId: "body-pivot", geometry: { type: "sphere", radius: 0.102 }, transform: { position: v(-0.21, 0.06, 0.769), scale: v(0.8, 1.14, 0.86) }, material: eyes },
    { id: "wink", parentId: "body-pivot", geometry: { type: "tube", radius: 0.031, points: [v(0.108, 0.039, 0.808), v(0.166, 0.090, 0.817), v(0.229, 0.094, 0.802), v(0.303, 0.043, 0.767)] }, material: eyes },
  ],
};

const gojoPose = {
  rotation: keyed("gojo.turn", Array.from({ length: 25 }, (_, frame) => {
    const angle = frame * Math.PI / 12;
    return [gojoDuration * frame / 24, v(1, 9 * Math.sin(angle), -2 * Math.sin(angle))];
  })),
};

for (const clip of ["light", "idle-light", "footer-light", "gojo"]) {
  const idle = clip.startsWith("idle-");
  const footer = clip.startsWith("footer-");
  const gojo = clip === "gojo";
  const looping = idle || footer || gojo;
  const size = idle ? idleSize : tile;
  const { width, height } = footer ? footerSize : { width: size, height: size };
  const length = footer ? footerDuration : idle ? idleDuration : gojo ? gojoDuration : duration;
  const spin = looping ? length : duration - frameTicks;
  const angle = footer ? 145 : 0;
  const lightObjects: Scene3DOptions["objects"] = gojo ? [] : [
    { id: "light-pivot", parentId: "body-pivot", geometry: { type: "group" }, transform: {
      rotation: keyed("light.rotation", Array.from({ length: 5 }, (_, turn) => [spin * turn / 4, v(0, angle + 90 * turn, 0)])) } },
    { id: "light-halo", parentId: "light-pivot", geometry: { type: "tube", radius: [.014, .056], points: lightArc },
      castShadow: false, material: { color: p.halo, unlit: true, transparent: true, opacity: .23, softEdge: .8 } },
    { id: "light-streak", parentId: "light-pivot", geometry: { type: "tube", radius: [.006, .035], points: lightArc },
      castShadow: false, material: { color: p.light, unlit: true } },
  ];
  const [body, coat, ...features] = sceneOptions.objects;
  const sheenPhase = keyed("coat.sheen", [[0, 0], [spin, 2 * Math.PI]]);
  const scene = scene3d("mascot", {
    ...sceneOptions, x: width / 2, y: height / 2, width: idle ? tile : width, height: idle ? tile : height, outTick: length,
    camera: footer ? { position: v(0, 0, 5.5), target: v(0, 0, 0), fov: 30 } : sceneOptions.camera,
    objects: [{ ...body, transform: footer ? footerPose : idle ? idlePose : gojo ? gojoPose : pose },
      { ...coat, material: { ...coat.material, shader: { code: shimmer, params: { tint: p.shine, phase: sheenPhase, travel: gojo ? 0.95 : 1.96 } } } },
      ...features, ...lightObjects],
  });
  const document: AnimationDocument = withComputedRevision({
    version: ANIMATION_DOCUMENT_VERSION, id: `mascot-${clip}`, name: `Blob (${clip})`,
    canvas: { width, height, pixelAspectRatio: 1, backgroundColor: { r: 0, g: 0, b: 0, a: 0 } },
    timing: { ticksPerSecond: 240, frameRate: { numerator: idle || gojo ? 20 : 30, denominator: 1 }, durationTicks: length, displayStartTick: 0 },
    assets: {}, rootCompositionId: "main", components: {},
    compositions: { main: { id: "main", name: "Main", width, height, durationTicks: length, nodes: { mascot: scene }, rootNodeIds: ["mascot"] } },
    markers: looping ? [] : [marker("over-headline", flightTick(20)), marker("bank", flightTick(42)), marker("touchdown", touchdown)],
    design: { tokens: { looping } }, capabilities: { required: [], optional: [], unsupportedPolicy: "warn" },
  });
  assertValidAnimationDocument(document);
  writeFileSync(join(output, `${clip}.json`), JSON.stringify(document));
}

// CSS headline-relative positions keep the Clayzo flight aligned at every viewport size.
const arcs = [
  [[-0.44, 0.10], [-0.14, -0.43], [0.60, -0.42], [0.88, 0.20]],
  [[0.88, 0.20], [1.18, 0.86], [0.84, 1.42], [0.50, 1.46]],
];
const path = Array.from({ length: frames }, (_, index) => {
  const time = Math.min(index * 81 / ((frames - 1) * 73), 1);
  const t = time * time * (3 - 2 * time);
  const arc = t < 0.47 ? arcs[0] : arcs[1];
  const u = t < 0.47 ? t / 0.47 : (t - 0.47) / 0.53;
  const s = 1 - u;
  const coordinate = (axis: number) => s ** 3 * arc[0][axis] + 3 * s ** 2 * u * arc[1][axis] + 3 * s * u ** 2 * arc[2][axis] + u ** 3 * arc[3][axis];
  const land = Math.max(0, (t - 0.59) / 0.41);
  return [coordinate(0), coordinate(1), land * land * (3 - 2 * land)].map(value => Number(value.toFixed(4)));
});

// Use Clayzo's sampled tracks to cue the live photo panes without embedding another player.
const windowTrack = (id: string, keys: readonly Key<number>[]) =>
  keyed(`windows.${id}`, keys.map(([frame, value, ease]) => [frame * frameTicks, value, ease]));
const sweep = { x1: 0.35, y1: 0.06, x2: 0.57, y2: 1 };
const openWindow = { x1: 0.42, y1: 0, x2: 0.56, y2: 1 };
const tracks = [
  windowTrack("approach", [[33, 0, sweep], [58, 1]]),
  windowTrack("gallery-x", [[33, -0.23], [45, 0.02], [55, 0.24], [62, 0.34], [68, 0.42], [77, 0.58], [83, 0.69],
    [96, 0.81], [105, 0.91], [113, 1.02, { x1: 0.32, y1: 0.18, x2: 0.66, y2: 0.98 }], [118, 1.13, settle], [134, 1.15]]),
  windowTrack("gallery-y", [[33, 0.42], [55, 0.19], [62, 0.17], [70, 0.075, { x1: 0.33, y1: 0.22, x2: 0.68, y2: 1 }],
    [79, -0.205, sweep], [95, 0.20], [103, 0.25], [114, 0.45], [122, 0.69, settle], [135, 0.92]]),
  windowTrack("landing", [[118, 0, sweep], [144, 1]]),
  windowTrack("foreground", [[0, 0, "hold"], [78, 1, "hold"], [118, 0]]),
  windowTrack("portrait", [[51, 0, openWindow], [101, 1]]),
  windowTrack("lotus", [[76, 0, openWindow], [120, 1]]),
  windowTrack("matcha", [[91, 0, openWindow], [139, 1]]),
  // Bank between shared marks so the variants still clear the photo edges.
  windowTrack("bank-x", [[0, 0], [24, 0, glide], [40, -.075, glide], [52, .05, settle], [65, 0],
    [84, 0, glide], [94, -.045, glide], [107, .032, settle], [118, 0]]),
  windowTrack("bank-y", [[0, 0], [25, 0, glide], [40, -.145, glide], [52, .035, settle], [65, 0],
    [84, 0, glide], [94, .075, glide], [106, -.052, settle], [118, 0]]),
  windowTrack("bank-depth", [[0, 0], [18, 0, glide], [30, .65, glide], [47, -.85, settle], [68, 0],
    [83, 0, glide], [96, .8, glide], [109, -.3, settle], [118, 0]]),
];
const windows = Array.from({ length: frames }, (_, frame) => tracks.map(track =>
  Number(valueAt(track, frame * frameTicks).toFixed(4))));
writeFileSync(join(output, "path.json"), JSON.stringify({ frames: path, windows }) + "\n");
