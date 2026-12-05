const fs = require('fs');
const path = require('path');
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');

const glbPath = path.join(__dirname, '../public/assets/characters/enemies/bosses/infernal-gladiator.glb');
if (!fs.existsSync(glbPath)) {
  console.error("Boss GLB not found at", glbPath);
  process.exit(1);
}

const buf = fs.readFileSync(glbPath);
const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

const loader = new GLTFLoader();
loader.parse(arrayBuffer, '', (gltf) => {
  console.log("=== INFERNAL GLADIATOR GLB INSPECTION ===");
  console.log("Animations count:", gltf.animations.length);
  gltf.animations.forEach((anim, i) => {
    console.log(`[${i}] "${anim.name}": duration=${anim.duration.toFixed(2)}s, tracks=${anim.tracks.length}`);
    anim.tracks.forEach(track => {
      if (track.name.endsWith('.position')) {
        console.log(`    track position: ${track.name}, values count=${track.values.length}`);
      }
    });
  });

  const scene = gltf.scene;
  let skinnedMesh = null;
  scene.traverse(c => {
    if (c.isSkinnedMesh) skinnedMesh = c;
  });

  if (skinnedMesh) {
    const posAttr = skinnedMesh.geometry.attributes.position;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i); const y = posAttr.getY(i); const z = posAttr.getZ(i);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    console.log("\nSkinnedMesh Bounding Box:");
    console.log(`  X: [${minX.toFixed(2)}, ${maxX.toFixed(2)}] (width: ${(maxX - minX).toFixed(2)})`);
    console.log(`  Y: [${minY.toFixed(2)}, ${maxY.toFixed(2)}] (height: ${(maxY - minY).toFixed(2)})`);
    console.log(`  Z: [${minZ.toFixed(2)}, ${maxZ.toFixed(2)}] (depth: ${(maxZ - minZ).toFixed(2)})`);
  } else {
    console.log("No SkinnedMesh found, checking scene bbox...");
    const bbox = new THREE.Box3().setFromObject(scene);
    console.log("Scene bbox:", bbox.min, bbox.max);
  }
});
