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
  console.log("=== GLTF Loaded Successfully ===");
  const scene = gltf.scene;
  const animations = gltf.animations;
  console.log("Scene children:", scene.children.map(c => c.name));
  console.log("Animations count:", animations.length);

  // Method 1: scene.clone(true)
  const regularClone = scene.clone(true);
  let skinnedMesh1 = null;
  regularClone.traverse(child => {
    if (child.isSkinnedMesh) skinnedMesh1 = child;
  });

  // Method 2: SkeletonUtils.clone(scene)
  const skeletonClone = SkeletonUtils.clone(scene);
  let skinnedMesh2 = null;
  skeletonClone.traverse(child => {
    if (child.isSkinnedMesh) skinnedMesh2 = child;
  });

  console.log("\n--- Method 1 (scene.clone(true)) ---");
  if (skinnedMesh1) {
    const bone0 = skinnedMesh1.skeleton.bones[0];
    console.log("SkinnedMesh skeleton bones[0] parent name:", bone0.parent ? bone0.parent.name : "null");
    // Check if bone0 is in regularClone
    let foundInRegularClone = false;
    regularClone.traverse(c => { if (c === bone0) foundInRegularClone = true; });
    console.log("Is bone0 inside regularClone?", foundInRegularClone);

    let foundInOriginalScene = false;
    scene.traverse(c => { if (c === bone0) foundInOriginalScene = true; });
    console.log("Is bone0 inside original scene?", foundInOriginalScene);
  }

  console.log("\n--- Method 2 (SkeletonUtils.clone(scene)) ---");
  if (skinnedMesh2) {
    const bone0 = skinnedMesh2.skeleton.bones[0];
    let foundInSkeletonClone = false;
    skeletonClone.traverse(c => { if (c === bone0) foundInSkeletonClone = true; });
    console.log("Is bone0 inside skeletonClone?", foundInSkeletonClone);

    let foundInOriginalScene = false;
    scene.traverse(c => { if (c === bone0) foundInOriginalScene = true; });
    console.log("Is bone0 inside original scene?", foundInOriginalScene);
  }

  // Now test AnimationMixer!
  console.log("\n--- Testing AnimationMixer on Method 1 (regularClone) ---");
  const mixer1 = new THREE.AnimationMixer(regularClone);
  const runClip = animations.find(a => a.name === 'Run');
  const action1 = mixer1.clipAction(runClip);
  action1.play();
  mixer1.update(0.1);

  // Compute bounding box of skinnedMesh1 after update
  skinnedMesh1.computeBoundingBox();
  console.log("SkinnedMesh1 geometry bbox:", skinnedMesh1.geometry.boundingBox);

  console.log("\n--- Testing AnimationMixer on Method 2 (skeletonClone) ---");
  const mixer2 = new THREE.AnimationMixer(skeletonClone);
  const action2 = mixer2.clipAction(runClip);
  action2.play();
  mixer2.update(0.1);
  skinnedMesh2.computeBoundingBox();
  console.log("SkinnedMesh2 geometry bbox:", skinnedMesh2.geometry.boundingBox);
});
