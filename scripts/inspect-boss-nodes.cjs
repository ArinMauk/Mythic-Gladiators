const fs = require('fs');
const path = require('path');
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');

const glbPath = path.join(__dirname, '../public/assets/characters/enemies/bosses/infernal-gladiator.glb');
const buf = fs.readFileSync(glbPath);
const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

const loader = new GLTFLoader();
loader.parse(arrayBuffer, '', (gltf) => {
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  console.log("=== NODES & MESHES ===");
  scene.traverse(node => {
    const wp = new THREE.Vector3();
    node.getWorldPosition(wp);
    console.log(`Node "${node.name}" (${node.type}): WorldPos=[${wp.x.toFixed(2)}, ${wp.y.toFixed(2)}, ${wp.z.toFixed(2)}]`);
    if (node.isMesh) {
      const bbox = new THREE.Box3().setFromObject(node);
      console.log(`   Mesh bbox min=[${bbox.min.x.toFixed(2)}, ${bbox.min.y.toFixed(2)}, ${bbox.min.z.toFixed(2)}], max=[${bbox.max.x.toFixed(2)}, ${bbox.max.y.toFixed(2)}, ${bbox.max.z.toFixed(2)}]`);
    }
  });
});
