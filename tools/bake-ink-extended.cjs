// Extended asset recipes using Ink Studio's full sculpting & procedural toolkit.
// Adds bamboo, pine, maple, lotus, reed, log, cairn, brush, crate, cliff, beacon, stele.
const fs = require('node:fs');
const path = require('node:path');
const upstream = process.argv[2];
if (!upstream) throw Error('Usage: node tools/bake-ink-extended.cjs <ink-studio checkout>');
const { makeBuilder, makeSculpt, KIT: K } = require(path.resolve(upstream, 'index.js')).load();
const out = path.resolve(__dirname, '../assets');
fs.mkdirSync(out, { recursive: true });

// Extended Song palette:
// 0-4: greens, 5-7: wood/earth, 8-11: slate/stone, 12-14: jade/bamboo greens,
// 15-16: ochre/gold, 17-18: deep pine greens,
// 19-21: lotus rose/ivory, 22-25: autumn amber/vermilion, 26-28: beacon flame/ember
const palette = [
  0x151e16, 0x283b24, 0x526b35, 0x85934e, 0xb3b271,
  0x403725, 0x736046, 0xa7936c, 0x3a443c, 0x697365,
  0x959782, 0xc4b797, 0x2b4938, 0x466e4a, 0x5a8a3f,
  0x8b7b4e, 0xc9ab6b, 0x1f3328, 0x344a2f,
  0xb95c68, 0xe39fa4, 0xf2e4da,
  0x782c1e, 0xb34b28, 0xd47d3b, 0xe3b15c,
  0xd44519, 0xf28b29, 0xffd572
];

const recipes = {
  // Bamboo grove: tall jointed culms + delicate leaf sprays
  bamboo(S) {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.22, z = (i % 2) * 0.14;
      for (let j = 0; j < 8; j++) {
        S.ball([x, 0.25 + j * 0.35, z], [0.045, 0.19, 0.045], { r: [12, 13, 2] }, { res: 0.04 });
        if (j > 0) S.ball([x, 0.08 + j * 0.35, z], [0.055, 0.025, 0.055], { r: [5, 6] }, { res: 0.035 });
      }
      for (let j = 4; j < 8; j++) {
        const ly = 0.25 + j * 0.35;
        for (let k = 0; k < 3; k++) {
          const angle = (k / 3 + i * 0.37) * Math.PI * 2;
          const lx = x + Math.cos(angle) * 0.3;
          const lz = z + Math.sin(angle) * 0.3;
          S.ball([lx, ly + 0.05, lz], [0.18, 0.025, 0.08], { r: [1, 2, 3, 14] }, { res: 0.045 });
        }
      }
    }
  },

  // Pine tree: dark evergreen Song mountain pine
  pine(S) {
    S.tree(0, 0, 0, {
      h: 3.2, r: 0.14, spread: 0.9, nb: 7,
      lean: [0.04, 0.02], res: 0.09,
      bark: { r: [5, 6, 7] },
      leaf: { r: [17, 12, 2, 13] },
      leaves: 2200, ls: 0.45
    });
  },

  // Autumn maple / amber tree for Song hillside colour accents
  maple(S) {
    S.tree(0, 0, 0, {
      h: 2.3, r: 0.12, spread: 1.5, nb: 6,
      lean: [-0.08, 0.05], res: 0.10,
      bark: { r: [5, 6, 7] },
      leaf: { r: [22, 23, 24, 25] },
      leaves: 1700, ls: 0.62
    });
  },

  // Lotus pad with pink & ivory blossom
  lotus(S) {
    // Main jade lily pad + smaller companion pad
    S.ball([0, 0.02, 0], [0.45, 0.022, 0.45], { r: [17, 12, 13] }, { res: 0.04 });
    S.ball([0.42, 0.015, 0.28], [0.24, 0.018, 0.24], { r: [17, 12, 2] }, { res: 0.04 });
    // Stem
    S.ball([0, 0.09, 0], [0.024, 0.09, 0.024], { r: [12, 2] }, { res: 0.03 });
    // Outer rose petals & inner ivory petals
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      S.ball([Math.cos(a) * 0.10, 0.17, Math.sin(a) * 0.10],
        [0.06, 0.11, 0.035], { r: [19, 20, 21] }, { res: 0.032 });
    }
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5 + 0.3;
      S.ball([Math.cos(a) * 0.05, 0.21, Math.sin(a) * 0.05],
        [0.04, 0.09, 0.025], { r: [20, 21] }, { res: 0.03 });
    }
    // Golden stamen core
    S.ball([0, 0.23, 0], [0.04, 0.03, 0.04], { r: [16, 25] }, { res: 0.025 });
  },

  // River reeds - tall swaying bank reeds
  reed(S) {
    for (let i = 0; i < 12; i++) {
      const x = (i % 4 - 1.5) * 0.16;
      const z = (Math.floor(i / 4) - 1) * 0.14;
      const h = 0.8 + (i % 3) * 0.3;
      S.ball([x, h * 0.5, z], [0.016, h * 0.5, 0.016], { r: [3, 4, 15] }, { res: 0.032 });
      S.ball([x, h + 0.1, z], [0.04, 0.12, 0.04], { r: [6, 7, 15] }, { res: 0.032 });
    }
  },

  // Fallen log / mossy driftwood
  log(S) {
    S.ball([0, 0.14, 0], [0.95, 0.14, 0.14], { r: [5, 6, 7] }, { res: 0.065 });
    for (let i = 0; i < 6; i++) {
      const x = -0.7 + i * 0.28;
      S.ball([x, 0.19, 0.08], [0.06, 0.03, 0.08], { r: [5, 6] }, { res: 0.045 });
    }
    S.ball([0.3, 0.26, 0.05], [0.04, 0.12, 0.04], { r: [5, 6, 7] }, { res: 0.045 });
    S.ball([-0.3, 0.22, 0.10], [0.14, 0.03, 0.10], { r: [1, 2, 12] }, { res: 0.04 });
    S.ball([0.5, 0.20, -0.08], [0.10, 0.025, 0.08], { r: [12, 13] }, { res: 0.04 });
  },

  // Rock cairn / stacked marker stones
  cairn(S) {
    S.rock([0, 0.18, 0], [0.35, 0.22, 0.30], { r: [8, 9, 10, 11] }, { res: 0.055 });
    S.rock([0, 0.42, 0.02], [0.22, 0.16, 0.20], { r: [8, 9, 10] }, { res: 0.05 });
    S.rock([0.02, 0.60, 0], [0.14, 0.11, 0.13], { r: [9, 10, 11] }, { res: 0.045 });
    S.rock([0, 0.73, 0.01], [0.08, 0.07, 0.08], { r: [10, 11] }, { res: 0.04 });
  },

  // Stratified Song mountain cliff/boulder using K.grow.rock
  cliff(S) {
    K.grow.rock(S, [0, 0.48, 0], 1.1, { r: [8, 9, 10] }, {
      facets: 9,
      chip: 0.42,
      worn: 0.08,
      squash: [1.45, 0.82, 1.12],
      flat: 0.55,
      beds: { n: 3, depth: 0.035, tilt: [0.18, -0.09], groove: 0.24 },
      seed: 23,
      res: 0.085
    });
    K.grow.rock(S, [0.85, 0.24, 0.35], 0.52, { r: [8, 9, 10] }, {
      facets: 7,
      chip: 0.36,
      worn: 0.1,
      squash: [1.2, 0.78, 0.95],
      flat: 0.55,
      seed: 31,
      res: 0.075
    });
    // Moss patches on upper ledges
    S.ball([-0.22, 0.82, 0.08], [0.46, 0.09, 0.35], { r: [1, 2, 13] }, { res: 0.07 });
    S.ball([0.78, 0.44, 0.32], [0.22, 0.06, 0.18], { r: [1, 2, 12] }, { res: 0.06 });
  },

  // Song stone bridgehead stele / boundary marker sculpted with join
  stele(S) {
    const stoneMat = { r: [8, 9, 10, 11] };
    // Base pedestal
    S.box([0, 0.12, 0], [0.36, 0.12, 0.26], stoneMat, { res: 0.05 });
    // Upright tablet + arched cap
    const tablet = S.box([0, 0.72, 0], [0.24, 0.52, 0.11], stoneMat, { hold: true });
    const cap = S.ball([0, 1.24, 0], [0.28, 0.13, 0.15], stoneMat, { hold: true });
    S.join('union', tablet, cap, { res: 0.048, k: 0.03 });
    // Moss accent near base
    S.ball([0.2, 0.20, 0.12], [0.12, 0.06, 0.09], { r: [1, 2, 12] }, { res: 0.045 });
  },

  // Song frontier watch-beacon / stone brazier with glowing embers
  beacon(S) {
    const stoneMat = { r: [8, 9, 10, 11] };
    const held = { hold: true };
    const body = S.lathe([0, 0, 0], 1.35, t => 0.48 - 0.16 * t + 0.06 * Math.sin(t * 9), stoneMat, held);
    const bowl = S.ball([0, 1.38, 0], [0.46, 0.22, 0.46], stoneMat, held);
    const dish = S.join('union', body, bowl, { res: 0.065, k: 0.04, hold: true });
    const hollow = S.ball([0, 1.56, 0], [0.32, 0.20, 0.32], stoneMat, held);
    S.join('cut', dish, hollow, { res: 0.065 });
    // Glowing ember pile inside the brazier
    S.ball([0, 1.44, 0], [0.26, 0.11, 0.26], { r: [26, 27, 28], em: true }, { res: 0.05 });
  },

  // Wild brush
  brush(S) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const r = 0.25 + (i % 3) * 0.1;
      S.ball([Math.cos(a) * r * 0.6, 0.3 + (i % 2) * 0.15, Math.sin(a) * r * 0.6],
        [0.22, 0.18, 0.20], { r: [1, 2, 3, 14] }, { res: 0.06 });
    }
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      S.ball([Math.cos(a) * 0.08, 0.12, Math.sin(a) * 0.08],
        [0.025, 0.14, 0.025], { r: [5, 6] }, { res: 0.035 });
    }
  },

  // Military supply crates
  crate(S) {
    S.box([0, 0.18, 0], [0.28, 0.18, 0.22], { r: [5, 6, 7] }, { res: 0.045 });
    S.box([0, 0.37, 0], [0.30, 0.02, 0.24], { r: [6, 7] }, { res: 0.04 });
    S.box([0, 0.12, 0.225], [0.26, 0.025, 0.01], { r: [8, 9] }, { res: 0.035 });
    S.box([0, 0.24, 0.225], [0.26, 0.025, 0.01], { r: [8, 9] }, { res: 0.035 });
  }
};

const manifest = {
  upstream: 'siliconjungle/shapeshift-labs-ink-studio',
  revision: '6e3d319ca8f7ddd90959fb5875eab384d961f0dc',
  stride: 16,
  assets: {}
};

for (const [name, recipe] of Object.entries(recipes)) {
  const B = makeBuilder(3141 + Object.keys(manifest.assets).length, palette);
  const S = K.sculpt(makeSculpt(B));
  S.res = 0.08;
  S.shLen = 5;
  S.sun = [-0.5, 0.8, 0.3];
  S.amb = 0.16;
  S.sky = 0.25;
  S.sunK = 0.66;
  recipe(S);
  S.bake();
  const world = B.finish({});
  fs.writeFileSync(path.join(out, `ink-${name}.bin`),
    Buffer.from(world.data.buffer, world.data.byteOffset, world.data.byteLength));
  manifest.assets[name] = { file: `ink-${name}.bin`, count: world.count };
  console.log(name, world.count, 'splats');
}

// Keep original 6 assets intact in manifest and merge new ones
const existingPath = path.join(out, 'ink-manifest.json');
let existing = {};
try { existing = JSON.parse(fs.readFileSync(existingPath, 'utf8')); } catch {}
const baseKeys = ['oak', 'willow', 'shrub', 'stone', 'grain', 'hay'];
const baseAssets = {};
for (const k of baseKeys) if (existing.assets?.[k]) baseAssets[k] = existing.assets[k];
const merged = {
  upstream: manifest.upstream,
  revision: manifest.revision,
  stride: 16,
  assets: { ...baseAssets, ...manifest.assets }
};
fs.writeFileSync(existingPath, JSON.stringify(merged, null, 2) + '\n');
console.log('\nMerged manifest with', Object.keys(merged.assets).length, 'total assets');
