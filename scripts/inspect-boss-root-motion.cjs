const fs = require('fs');
const path = require('path');
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');

const glbPath = path.join(__dirname, '../public/assets/characters/enemies/bosses/infernal-gladiator.glb');
const buf = fs.readFileSync(glbPath);
const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

const loader = new GLTFLoader();
loader.parse(arrayBuffer, '', (gltf) => {
  ['Run', 'Smash', 'Cast', 'Idle', 'Death', 'Hit'].forEach(clipName => {
    const clip = gltf.animations.find(a => a.name === clipName);
    if (!clip) return;
    const rootPosTrack = clip.tracks.find(t => t.name === 'Root.position');
    const hipsPosTrack = clip.tracks.find(t => t.name === 'Hips.position');
    console.log(`\n=== Clip "${clipName}" ===`);
    if (rootPosTrack) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (let i = 0; i < rootPosTrack.values.length; i += 3) {
        const x = rootPosTrack.values[i]; const y = rootPosTrack.values[i+1]; const z = rootPosTrack.values[i+2];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
      console.log(`  Root.position: X=[${minX.toFixed(3)}, ${maxX.toFixed(3)}], Y=[${minY.toFixed(3)}, ${maxY.toFixed(3)}], Z=[${minZ.toFixed(3)}, ${maxZ.toFixed(3)}]`);
    }
    if (hipsPosTrack) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (let i = 0; i < hipsPosTrack.values.length; i += 3) {
        const x = hipsPosTrack.values[i]; const y = hipsPosTrack.values[i+1]; const z = hipsPosTrack.values[i+2];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
      console.log(`  Hips.position: X=[${minX.toFixed(3)}, ${maxX.toFixed(3)}], Y=[${minY.toFixed(3)}, ${maxY.toFixed(3)}], Z=[${minZ.toFixed(3)}, ${maxZ.toFixed(3)}]`);
    }
  });
});
