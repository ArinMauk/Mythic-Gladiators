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
  scene.updateMatrixWorld(true);

  console.log("=== Node Hierarchy & World Positions in gltf.scene ===");
  scene.traverse(node => {
    const worldPos = new THREE.Vector3();
    const worldScale = new THREE.Vector3();
    const worldQuat = new THREE.Quaternion();
    node.getWorldPosition(worldPos);
    node.getWorldScale(worldScale);
    node.getWorldQuaternion(worldQuat);
    
    console.log(`Node: "${node.name}" (${node.type})`);
    console.log(`  local pos: [${node.position.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
    console.log(`  world pos: [${worldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
    console.log(`  local rot: [${node.rotation.toArray().slice(0,3).map(n=>n.toFixed(3)).join(', ')}]`);
    console.log(`  local scale: [${node.scale.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
    if (node.isSkinnedMesh) {
      console.log(`  SkinnedMesh bindMatrix:`, node.bindMatrix.elements.map(n=>n.toFixed(2)));
      console.log(`  SkinnedMesh bindMode:`, node.bindMode);
      console.log(`  Bone count:`, node.skeleton.bones.length);
    }
  });
});
