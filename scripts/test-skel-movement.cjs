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
  // Scenario 1: Using regular gltf.scene.clone(true) as currently done in CharacterModelRenderer
  console.log("=== SCENARIO 1: gltf.scene.clone(true) ===");
  const rootGroup1 = new THREE.Group();
  rootGroup1.position.set(0, 0, 15); // Player starting position
  
  const cloned1 = gltf.scene.clone(true);
  rootGroup1.add(cloned1);
  
  const mixer1 = new THREE.AnimationMixer(rootGroup1);
  const runClip = gltf.animations.find(a => a.name === 'Run');
  const action1 = mixer1.clipAction(runClip);
  action1.play();
  
  rootGroup1.updateMatrixWorld(true);
  mixer1.update(0.1);
  rootGroup1.updateMatrixWorld(true);
  
  let skinnedMesh1 = null;
  cloned1.traverse(c => { if (c.isSkinnedMesh) skinnedMesh1 = c; });
  
  const bone1 = skinnedMesh1.skeleton.bones[0]; // "Root" bone
  const boneWorldPos1 = new THREE.Vector3();
  bone1.getWorldPosition(boneWorldPos1);
  console.log("Player at (0, 0, 15): Bone world position =", boneWorldPos1.toArray());
  
  // Now move player forward (Press W): player moves to (0, 0, 10)
  rootGroup1.position.set(0, 0, 10);
  rootGroup1.updateMatrixWorld(true);
  mixer1.update(0.1);
  rootGroup1.updateMatrixWorld(true);
  
  bone1.getWorldPosition(boneWorldPos1);
  console.log("Player moved to (0, 0, 10): Bone world position =", boneWorldPos1.toArray());
  
  // Scenario 2: Using SkeletonUtils.clone(gltf.scene)
  console.log("\n=== SCENARIO 2: SkeletonUtils.clone(gltf.scene) ===");
  const rootGroup2 = new THREE.Group();
  rootGroup2.position.set(0, 0, 15);
  
  const cloned2 = SkeletonUtils.clone(gltf.scene);
  rootGroup2.add(cloned2);
  
  const mixer2 = new THREE.AnimationMixer(rootGroup2);
  const action2 = mixer2.clipAction(runClip);
  action2.play();
  
  rootGroup2.updateMatrixWorld(true);
  mixer2.update(0.1);
  rootGroup2.updateMatrixWorld(true);
  
  let skinnedMesh2 = null;
  cloned2.traverse(c => { if (c.isSkinnedMesh) skinnedMesh2 = c; });
  
  const bone2 = skinnedMesh2.skeleton.bones[0];
  const boneWorldPos2 = new THREE.Vector3();
  bone2.getWorldPosition(boneWorldPos2);
  console.log("Player at (0, 0, 15): Bone world position =", boneWorldPos2.toArray());
  
  // Now move player forward (Press W): player moves to (0, 0, 10)
  rootGroup2.position.set(0, 0, 10);
  rootGroup2.updateMatrixWorld(true);
  mixer2.update(0.1);
  rootGroup2.updateMatrixWorld(true);
  
  bone2.getWorldPosition(boneWorldPos2);
  console.log("Player moved to (0, 0, 10): Bone world position =", boneWorldPos2.toArray());
});
