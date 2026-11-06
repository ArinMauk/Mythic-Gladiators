const fs = require('fs');
const path = require('path');

const glbPath = path.join(__dirname, '../public/assets/characters/mage/male.glb');
const buf = fs.readFileSync(glbPath);
const jsonChunkLength = buf.readUInt32LE(12);
const jsonStr = buf.toString('utf8', 20, 20 + jsonChunkLength);
const gltf = JSON.parse(jsonStr);

console.log("=== Meshes ===");
(gltf.meshes || []).forEach((m, idx) => {
  console.log(`Mesh [${idx}] "${m.name}": primitives count = ${m.primitives.length}`);
  m.primitives.forEach((p, pIdx) => {
    console.log(`  Primitive [${pIdx}]: mode=${p.mode}, material=${p.material}`);
    console.log(`    attributes:`, p.attributes);
  });
});

console.log("\n=== Skins ===");
(gltf.skins || []).forEach((s, idx) => {
  console.log(`Skin [${idx}] "${s.name}": skeleton=${s.skeleton}, joints count=${s.joints.length}`);
  console.log(`  Joint names:`, s.joints.map(j => gltf.nodes[j]?.name));
});

console.log("\n=== Scenes ===");
(gltf.scenes || []).forEach((sc, idx) => {
  console.log(`Scene [${idx}] "${sc.name}": nodes =`, sc.nodes);
});
