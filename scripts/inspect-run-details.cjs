const fs = require('fs');
const path = require('path');

const glbPath = path.join(__dirname, '../public/assets/characters/mage/male.glb');
const buf = fs.readFileSync(glbPath);
const jsonChunkLength = buf.readUInt32LE(12);
const jsonStr = buf.toString('utf8', 20, 20 + jsonChunkLength);
const gltf = JSON.parse(jsonStr);

const binHeaderOffset = 20 + jsonChunkLength;
const binLength = buf.readUInt32LE(binHeaderOffset);
const binBuffer = buf.subarray(binHeaderOffset + 8, binHeaderOffset + 8 + binLength);

function readAccessor(accessorIndex) {
  const accessor = gltf.accessors[accessorIndex];
  const bufferView = gltf.bufferViews[accessor.bufferView];
  const byteOffset = (bufferView.byteOffset || 0) + (accessor.byteOffset || 0);
  const count = accessor.count;
  const type = accessor.type;
  
  const floats = [];
  const compCount = type === 'SCALAR' ? 1 : type === 'VEC3' ? 3 : type === 'VEC4' ? 4 : 1;
  for (let i = 0; i < count * compCount; i++) {
    floats.push(binBuffer.readFloatLE(byteOffset + i * 4));
  }
  return { accessor, floats, compCount, count };
}

const runAnim = gltf.animations.find(a => a.name === 'Run');
console.log("=== RUN ANIMATION CHANNELS ===");
runAnim.channels.forEach((ch, idx) => {
  const node = gltf.nodes[ch.target.node];
  const sampler = runAnim.samplers[ch.sampler];
  const timeData = readAccessor(sampler.input);
  const valData = readAccessor(sampler.output);
  
  if (ch.target.path === 'rotation') {
    // Check if rotation has crazy values
    let hasNan = false;
    for (let f of valData.floats) {
      if (isNaN(f) || !isFinite(f)) hasNan = true;
    }
    console.log(`Channel ${idx}: Node "${node.name}" (node ${ch.target.node}) -> rotation: samples=${valData.count}, hasNaN=${hasNan}, first=[${valData.floats.slice(0,4).map(x=>x.toFixed(3)).join(', ')}]`);
  } else if (ch.target.path === 'scale') {
    console.log(`Channel ${idx}: Node "${node.name}" (node ${ch.target.node}) -> scale: samples=${valData.count}, first=[${valData.floats.slice(0,3).map(x=>x.toFixed(3)).join(', ')}]`);
  } else if (ch.target.path === 'translation') {
    console.log(`Channel ${idx}: Node "${node.name}" (node ${ch.target.node}) -> translation: samples=${valData.count}, first=[${valData.floats.slice(0,3).map(x=>x.toFixed(3)).join(', ')}]`);
  }
});
