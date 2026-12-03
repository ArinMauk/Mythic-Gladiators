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
  
  const posAttr = skinnedMesh.geometry.attributes.position;
  let minZ = Infinity, maxZ = -Infinity;
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  
  console.log(`Model Bounding Box:`);
  console.log(`  X: [${minX.toFixed(3)}, ${maxX.toFixed(3)}]`);
  console.log(`  Y: [${minY.toFixed(3)}, ${maxY.toFixed(3)}]`);
  console.log(`  Z: [${minZ.toFixed(3)}, ${maxZ.toFixed(3)}]`);

  // Check Head / Nose orientation: Node [9] "Head", Node [6] "LeftHand", Node [11] "RightHand"
  const leftHand = scene.getObjectByName("LeftHand");
  const rightHand = scene.getObjectByName("RightHand");
  const leftFoot = scene.getObjectByName("LeftFoot");
  const rightFoot = scene.getObjectByName("RightFoot");
  
  scene.updateMatrixWorld(true);
  const leftFootPos = new THREE.Vector3();
  const rightFootPos = new THREE.Vector3();
  leftFoot.getWorldPosition(leftFootPos);
  rightFoot.getWorldPosition(rightFootPos);
  
  console.log(`Left Foot World Pos: [${leftFootPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
  console.log(`Right Foot World Pos: [${rightFootPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
});
