const fs = require('fs');
const path = require('path');
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');
const SkeletonUtils = require('three/examples/jsm/utils/SkeletonUtils.js');

const glbPath = path.join(__dirname, '../public/assets/characters/mage/male.glb');
const buf = fs.readFileSync(glbPath);
const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

const loader = new GLTFLoader();
loader.parse(arrayBuffer, '', (gltf) => {
  console.log("=== VERIFYING SKELETONUTILS.CLONE BEHAVIOR ===");
  
  const outerGroup = new THREE.Group();
  outerGroup.position.set(0, 0, 15); // Starting position
  
  const clonedScene = SkeletonUtils.clone(gltf.scene);
  outerGroup.add(clonedScene);
  
  let skinnedMesh = null;
  clonedScene.traverse(c => { if (c.isSkinnedMesh) skinnedMesh = c; });
  
  const mixer = new THREE.AnimationMixer(clonedScene);
  const runClip = gltf.animations.find(a => a.name === 'Run');
  const action = mixer.clipAction(runClip);
  action.play();
  
  // Update at start pos (0, 0, 15)
  outerGroup.updateMatrixWorld(true);
  mixer.update(0.1);
  outerGroup.updateMatrixWorld(true);
  
  const rootBone = skinnedMesh.skeleton.bones[0];
  const hipsBone = skinnedMesh.skeleton.bones[1];
  
  const rootWorldPos = new THREE.Vector3();
  const hipsWorldPos = new THREE.Vector3();
  rootBone.getWorldPosition(rootWorldPos);
  hipsBone.getWorldPosition(hipsWorldPos);
  
  console.log(`Initial Position (0, 0, 15):`);
  console.log(`  Root bone world pos: [${rootWorldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
  console.log(`  Hips bone world pos: [${hipsWorldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
  
  // Simulate Pressing W: Move to (0, 0, 10)
  outerGroup.position.set(0, 0, 10);
  outerGroup.updateMatrixWorld(true);
  mixer.update(0.1);
  outerGroup.updateMatrixWorld(true);
  
  rootBone.getWorldPosition(rootWorldPos);
  hipsBone.getWorldPosition(hipsWorldPos);
  
  console.log(`After Pressing W (moved to 0, 0, 10):`);
  console.log(`  Root bone world pos: [${rootWorldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
  console.log(`  Hips bone world pos: [${hipsWorldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
  
  // Simulate Pressing A: Move to (-5, 0, 10)
  outerGroup.position.set(-5, 0, 10);
  outerGroup.updateMatrixWorld(true);
  mixer.update(0.1);
  outerGroup.updateMatrixWorld(true);
  
  rootBone.getWorldPosition(rootWorldPos);
  hipsBone.getWorldPosition(hipsWorldPos);
  
  console.log(`After Pressing A (moved to -5, 0, 10):`);
  console.log(`  Root bone world pos: [${rootWorldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
  console.log(`  Hips bone world pos: [${hipsWorldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);

  // Simulate Pressing D: Move to (+5, 0, 10)
  outerGroup.position.set(5, 0, 10);
  outerGroup.updateMatrixWorld(true);
  mixer.update(0.1);
  outerGroup.updateMatrixWorld(true);
  
  rootBone.getWorldPosition(rootWorldPos);
  hipsBone.getWorldPosition(hipsWorldPos);
  
  console.log(`After Pressing D (moved to +5, 0, 10):`);
  console.log(`  Root bone world pos: [${rootWorldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
  console.log(`  Hips bone world pos: [${hipsWorldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);

  // Simulate Pressing S: Move to (0, 0, 20)
  outerGroup.position.set(0, 0, 20);
  outerGroup.updateMatrixWorld(true);
  mixer.update(0.1);
  outerGroup.updateMatrixWorld(true);
  
  rootBone.getWorldPosition(rootWorldPos);
  hipsBone.getWorldPosition(hipsWorldPos);
  
  console.log(`After Pressing S (moved to 0, 0, 20):`);
  console.log(`  Root bone world pos: [${rootWorldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
  console.log(`  Hips bone world pos: [${hipsWorldPos.toArray().map(n=>n.toFixed(3)).join(', ')}]`);
});
