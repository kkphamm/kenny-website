import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  ANIMATION_DOCUMENT_VERSION, assertValidAnimationDocument, base, constant, fill,
  hex, keyed, parseSvgPath, stroke, withComputedRevision, type AnimationDocument,
  type BaseOptions, type SceneNode,
} from "@clayzo/animation/authoring";

const width = 192;
const height = 154;
const duration = 144;
const output = process.argv[2] ?? ".";
mkdirSync(output, { recursive: true });

const nodes: Record<string, SceneNode> = {};
const roots: string[] = [];
const point = (x: number, y: number, z = 0) => ({ x, y, z });

function path(id: string, data: string, color: string, weight = 0, root = true) {
  nodes[id] = {
    ...base(id, { outTick: duration }), type: "path", path: constant(parseSvgPath(data).path),
    style: weight ? { stroke: stroke(hex(color), weight) } : { fill: fill(hex(color)) },
  };
  if (root) roots.push(id);
  return id;
}

function ellipse(id: string, x: number, y: number, w: number, h: number, color: string, opacity = 1, root = true) {
  nodes[id] = { ...base(id, { x, y, outTick: duration }), type: "ellipse",
    size: constant({ width: w, height: h }), style: { fill: fill(hex(color), opacity) } };
  if (root) roots.push(id);
  return id;
}

function group(id: string, placement: BaseOptions, children: string[]) {
  nodes[id] = { ...base(id, placement), type: "group", children };
  roots.push(id);
}

ellipse("shadow", 97, 141, 124, 13, "#183738", .17);
path("foot", "M68 121 Q96 134 125 121 L119 138 Q96 148 73 138Z", "#233f4d");
path("shell", "M26 86 Q96 101 166 86 C162 120 139 138 96 139 C55 138 31 120 26 86Z", "#34586b");
path("glaze", "M164 88 C158 117 138 135 108 137 C124 129 131 118 135 99Z", "#527990");
path("facet", "M27 89 L45 96 C47 119 65 130 89 138 C55 136 30 116 27 89Z", "#284859");
ellipse("inner-cream", 96, 86, 140, 48, "#f4e4c4");
ellipse("inner-glaze", 96, 85, 132, 42, "#315568");
path("inner-light", "M30 84 C31 75 47 68 72 65 L63 91 L47 98 C36 94 30 90 30 84Z", "#6b95a6");
path("tea", "M33 90 C45 81 70 77 96 77 C124 77 148 81 159 90 C149 100 126 109 96 109 C64 109 43 101 33 90Z", "#55752f");
path("tea-light", "M38 91 C59 79 82 80 101 83 C128 87 145 82 153 90 C144 101 123 106 95 107 C68 107 50 99 38 91Z", "#87a54c");

// The tip strokes briskly side to side, with a shallow fore-and-aft zigzag.
const poses = Array.from({ length: 19 }, (_, index) => {
  const theta = index * 4 * Math.PI / 18;
  return { tick: index * 8, x: -10 * Math.cos(theta), y: 2.2 * Math.sin(2 * theta) + 1.1 * Math.sin(theta),
    angle: 10 * Math.cos(theta) + 2 * Math.sin(theta) };
});

const foam = [
  path("foam-loop", "M-14 0 C-9 -6 8 -8 20 -3 M-20 4 C-11 8 10 9 22 5", "#bed47e", 1.1, false),
  path("ripple", "M-18 -2 Q-9 -5 -2 -4 M13 1 Q21 0 25 2", "#e2e8ad", .8, false),
  ...[[-17, 5, 3],[-11, 2, 2.5],[-5, 7, 1.7],[9, 5, 2.2],[16, -4, 2.4],[22, 2, 1.8],[27, -1, 1.4],[-23, 0, 2]].map(
    ([x, y, size], i) => ellipse(`bubble-${i}`, x, y, size, size, "#cedd8b", .85, false)),
];
group("foam", { outTick: duration,
  position: keyed("foam.position", poses.map(({ tick, x, y }) => [tick, point(96 + x * .64, 96 + y * .5)])),
}, foam);

const whisk = [
  path("handle", "M-6 -80 Q0 -84 6 -80 L7 -48 Q0 -45 -7 -48Z", "#c49355", 0, false),
  path("handle-light", "M-5 -80 Q-2 -82 0 -81 L0 -48 L-5 -49Z", "#efd29c", 0, false),
  path("end-grain", "M-6 -80 Q0 -84 6 -80 Q0 -77 -6 -80Z", "#e7bc86", 0, false),
  path("tines", "M-7 -48 C-8 -33 -17 -23 -16 -9 C-15 -1 -10 3 0 4 C10 3 15 -1 16 -9 C17 -23 8 -33 7 -48Z", "#dcc182", 0, false),
  ...Array.from({ length: 11 }, (_, index) => {
    const fan = index - 5;
    return path(`tine-${index}`, `M${fan * 1.05} -46 C${fan * 1.35} -33 ${fan * 3.55} -19 ${fan * 2.8} -8 Q${fan * 2.35} 0 ${fan * 1.68} 2`, index % 2 ? "#9a793c" : "#627542", .86, false);
  }),
  path("binding", "M-7 -49 Q0 -47 7 -49 L7 -45 Q0 -43 -7 -45Z", "#365148", 0, false),
  path("binding-light", "M-6 -48 Q0 -46 6 -48", "#8a9571", .65, false),
];
group("whisk", { outTick: duration,
  position: keyed("whisk.position", poses.map(({ tick, x, y }) => [tick, point(96 + x, 94 + y)])),
  rotation: keyed("whisk.tilt", poses.map(({ tick, angle }) => [tick, point(0, 0, angle)])),
}, whisk);

path("near-rim", "M27 87 C32 100 61 111 96 111 C131 111 161 101 165 87", "#faedcf", 2.8);
path("near-glaze", "M53 116 C72 128 111 132 137 118", "#648b9c", 1.3);

const document: AnimationDocument = withComputedRevision({
  version: ANIMATION_DOCUMENT_VERSION, id: "matcha-whisk", name: "Whisking matcha",
  canvas: { width, height, pixelAspectRatio: 1, backgroundColor: { r: 0, g: 0, b: 0, a: 0 } },
  timing: { ticksPerSecond: 240, frameRate: { numerator: 30, denominator: 1 }, durationTicks: duration, displayStartTick: 0 },
  assets: {}, rootCompositionId: "main", components: {},
  compositions: { main: { id: "main", name: "Main", width, height, durationTicks: duration, nodes, rootNodeIds: roots } },
  markers: [], design: { tokens: { looping: true } }, capabilities: { required: [], optional: [], unsupportedPolicy: "warn" },
});
assertValidAnimationDocument(document);
writeFileSync(join(output, "whisk.json"), JSON.stringify(document));
