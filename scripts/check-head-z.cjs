const fs = require('fs');
const path = require('path');
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');

const glbPath = path.join(__dirname, '../public/assets/characters/mage/male.glb');
const buf = fs.readFileSync(glbPath);
const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

const loader = new GLTFLoader();
loader.parse(arrayBuffer, '', (gltf) => {
  const scene = gltf.scene;
  let skinnedMesh = null;
  scene.traverse(c => { if (c.isSkinnedMesh) skinnedMesh = c; });
  
  // Find vertices near the top (Y > 2.0)
  const posAttr = skinnedMesh.geometry.attributes.position;
  let headMinZ = Infinity, headMaxZ = -Infinity;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    if (y > 2.0) {
      if (z < headMinZ) headMinZ = z;
      if (z > headMaxZ) headMaxZ = z;
    }
  }
  console.log(`Head vertices Z range: [${headMinZ.toFixed(3)}, ${headMaxZ.toFixed(3)}]`);
  
  // Check nose / face (highest Z or lowest Z?)
  // Let's check hands position
  const leftHand = scene.getObjectByName("LeftHand");
  const pos = new THREE.Vector3();
  leftHand.getWorldPosition(pos);
  console.log(`LeftHand World Pos Z: ${pos.z.toFixed(3)}`);
});
