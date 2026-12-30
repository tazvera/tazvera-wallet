/* The 3D man. Model and movements: Microsoft Rocketbox, MIT (../3d/LICENSE-ROCKETBOX.md). */
import * as THREE from "../3d/three.module.min.js";
import { GLTFLoader } from "../3d/GLTFLoader.js";
import { MeshoptDecoder } from "../3d/meshopt_decoder.module.js";
import { namaste } from "../3d/namaste.js";
const stage = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ alpha: true, powerPreference: "low-power" });
renderer.setPixelRatio(1);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.05, 20);
const sun = new THREE.DirectionalLight(0xfff1e0, 1.8);
sun.position.set(1, 2, 3);
scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x445544, 2));
function size() {
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  camera.aspect = stage.clientWidth / stage.clientHeight;
  camera.updateProjectionMatrix();
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const [person, moves] = await Promise.all([loader.loadAsync("/dukaan/3d/person.glb"), loader.loadAsync("/dukaan/3d/moves.glb")]);
const man = person.scene, faces = [], acts = {};
scene.add(man);
man.traverse(function (o) { if (o.isMesh) { o.frustumCulled = false; if (o.morphTargetDictionary) faces.push(o); } });
const mixer = new THREE.AnimationMixer(man);
moves.animations.forEach(function (c) { acts[c.name] = mixer.clipAction(c); });
let now = null;
function play(n) { const a = acts[n]; if (!a || a === now) return; a.reset().fadeIn(0.4).play(); if (now) now.fadeOut(0.4); now = a; }
play("idle_breathe");
mixer.update(0.5);
man.updateMatrixWorld(true);
let head;
man.traverse(function (o) { if (!head && o.isBone && /head/i.test(o.name)) head = o; });
const h = head.getWorldPosition(new THREE.Vector3());
camera.position.set(h.x, h.y - 0.2, h.z + 2.3);
camera.lookAt(h.x, h.y - 0.25, h.z);
stage.appendChild(renderer.domElement);
size();
window.addEventListener("resize", size);
function set(n, v) { faces.forEach(function (m) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = v; }); }
const greet = namaste(man), clock = new THREE.Clock();
let t = 0, last = 0, open = 0;
renderer.setAnimationLoop(function (ms) {
  if (document.hidden || ms - last < 41) return;
  last = ms;
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  open += ((window.speaking ? Math.abs(Math.sin(t * 10) * Math.sin(t * 4.3)) : 0) - open) * 0.5;
  play(window.speaking && t % 6 < 3.5 ? "talk" : "idle_breathe");
  mixer.update(dt);
  if (t < 4) greet(Math.max(0, Math.min(1, t / 0.8, (4 - t) / 0.8)));
  set("AK_25_JawOpen", open * 0.25);
  set("AA_VI_10_aa", open * 0.6);
  const blink = t % 3.5 < 0.14 ? 1 : 0;
  set("AK_09_EyeBlinkLeft", blink);
  set("AK_10_EyeBlinkRight", blink);
  renderer.render(scene, camera);
});
