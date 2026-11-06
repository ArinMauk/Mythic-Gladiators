const fs = require('fs');
const path = require('path');

const glbPath = path.join(__dirname, '../public/assets/characters/mage/male.glb');
const buf = fs.readFileSync(glbPath);
const jsonChunkLength = buf.readUInt32LE(12);
const jsonStr = buf.toString('utf8', 20, 20 + jsonChunkLength);
const gltf = JSON.parse(jsonStr);

// Binary buffer starts after JSON chunk
const binHeaderOffset = 20 + jsonChunkLength;
const binLength = buf.readUInt32LE(binHeaderOffset);
const binType = buf.readUInt32LE(binHeaderOffset + 4);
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

(gltf.animations || []).forEach((anim, i) => {
  console.log(`\n=================== ANIMATION [${i}] "${anim.name}" ===================`);
  (anim.channels || []).forEach((ch) => {
    const targetNode = gltf.nodes[ch.target.node];
    const nodeName = targetNode.name;
    const path = ch.target.path;

    if (path === 'translation') {
      const sampler = anim.samplers[ch.sampler];
      const timeData = readAccessor(sampler.input);
      const valData = readAccessor(sampler.output);
      
      console.log(`\nChannel target: "${nodeName}" (node ${ch.target.node}) -> translation (samples: ${valData.count}, duration: ${timeData.floats[timeData.floats.length - 1]}s)`);
      
      const firstVec = [valData.floats[0], valData.floats[1], valData.floats[2]];
      const midIdx = Math.floor(valData.count / 2) * 3;
      const midVec = [valData.floats[midIdx], valData.floats[midIdx+1], valData.floats[midIdx+2]];
      const lastIdx = (valData.count - 1) * 3;
      const lastVec = [valData.floats[lastIdx], valData.floats[lastIdx+1], valData.floats[lastIdx+2]];
      
      console.log(`  First frame: [${firstVec.map(n => n.toFixed(3)).join(', ')}]`);
      console.log(`  Mid frame:   [${midVec.map(n => n.toFixed(3)).join(', ')}]`);
      console.log(`  Last frame:  [${lastVec.map(n => n.toFixed(3)).join(', ')}]`);
      
      // Calculate min and max for X, Y, Z
      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;
      for (let j = 0; j < valData.count; j++) {
        const x = valData.floats[j * 3];
        const y = valData.floats[j * 3 + 1];
        const z = valData.floats[j * 3 + 2];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
      console.log(`  Ranges: X=[${minX.toFixed(3)}, ${maxX.toFixed(3)}] (delta: ${(maxX-minX).toFixed(3)})`);
      console.log(`          Y=[${minY.toFixed(3)}, ${maxY.toFixed(3)}] (delta: ${(maxY-minY).toFixed(3)})`);
      console.log(`          Z=[${minZ.toFixed(3)}, ${maxZ.toFixed(3)}] (delta: ${(maxZ-minZ).toFixed(3)})`);
    }
  });
});
