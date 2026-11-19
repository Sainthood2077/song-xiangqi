// Original asset recipes. Pass a checkout of the pinned MIT Ink Studio revision.
const fs = require('node:fs');
const path = require('node:path');
const upstream = process.argv[2];
if (!upstream) throw Error('Usage: node tools/bake-ink.cjs <ink-studio checkout>');
const {makeBuilder, makeSculpt} = require(path.resolve(upstream, 'index.js')).load();
const out = path.resolve(__dirname, '../assets');
fs.mkdirSync(out, {recursive:true});
const palette = [0x151e16,0x283b24,0x526b35,0x85934e,0xb3b271,0x403725,0x736046,0xa7936c,0x3a443c,0x697365,0x959782,0xc4b797];
const recipes = {
  oak(S) { S.tree(0,0,0,{h:2.1,r:.13,spread:1.6,nb:6,lean:[.12,-.06],res:.10,bark:{r:[5,6,7]},leaf:{r:[1,2,3,4]},leaves:1600,ls:.6}); },
  willow(S) { S.tree(0,0,0,{h:2.6,r:.12,spread:1.3,nb:5,lean:[.21,.02],res:.10,bark:{r:[5,6,7]},leaf:{r:[1,2,3,4]},leaves:1800,ls:.7}); },
  shrub(S) { S.rock([0,.27,0],[.6,.37,.53],{r:[1,2,3,4]},{res:.08}); },
  stone(S) { S.rock([0,.25,0],[.65,.48,.5],{r:[8,9,10,11]},{res:.065});S.rock([.40,.12,.20],[.31,.25,.36],{r:[8,9,10]},{res:.07}); },
  grain(S) { for(let i=0;i<6;i++)S.ball([(i%3-.9)*.28,.16+Math.floor(i/3)*.23,(i%2)*.13],[.22,.17,.28],{r:[6,7,11]},{res:.04}); },
  hay(S) { S.lathe([0,0,0],.9,t=>.59*(1-t*.9),{r:[6,7,11]},{res:.065,bump:[.035,16]}); }
};
const manifest = {upstream:'siliconjungle/shapeshift-labs-ink-studio',revision:'6e3d319ca8f7ddd90959fb5875eab384d961f0dc',stride:16,assets:{}};
for(const [name,recipe] of Object.entries(recipes)) {
  const B=makeBuilder(2077+Object.keys(manifest.assets).length,palette), S=makeSculpt(B);
  S.res=.09; S.shLen=5; S.sun=[-.5,.8,.3]; S.amb=.16; S.sky=.25; S.sunK=.66;
  recipe(S); S.bake(); const world=B.finish({});
  fs.writeFileSync(path.join(out,`ink-${name}.bin`),Buffer.from(world.data.buffer,world.data.byteOffset,world.data.byteLength));
  manifest.assets[name]={file:`ink-${name}.bin`,count:world.count};
  console.log(name,world.count);
}
fs.writeFileSync(path.join(out,'ink-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
