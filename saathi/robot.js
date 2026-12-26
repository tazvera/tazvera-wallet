/* The 3D man. Model and movements: Microsoft Rocketbox, MIT (3d/LICENSE-ROCKETBOX.md). */
import * as THREE from "./3d/three.module.min.js";
import { GLTFLoader } from "./3d/GLTFLoader.js";
import { MeshoptDecoder } from "./3d/meshopt_decoder.module.js";
import { namaste } from "./3d/namaste.js";

const stage = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ alpha: true, powerPreference: "low-power" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.05, 20);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445544, 2));
const sun = new THREE.DirectionalLight(0xfff1e0, 1.8);
sun.position.set(1, 2, 3);
scene.add(sun);
function size() {
  if (!stage.clientWidth) return;
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  camera.aspect = stage.clientWidth / stage.clientHeight;
  camera.updateProjectionMatrix();
}
new ResizeObserver(size).observe(stage);

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const [person, moves] = await Promise.all([
  loader.loadAsync("/saathi/3d/person.glb"), loader.loadAsync("/saathi/3d/moves.glb")
]).catch(function (e) { stage.textContent = "रोबोट लोड नहीं हुआ।"; throw e; });
const man = person.scene, faces = [], actions = {};
scene.add(man);
man.traverse(function (o) {
  if (!o.isMesh) return;
  o.frustumCulled = false;
  if (o.morphTargetDictionary) faces.push(o);
});
const mixer = new THREE.AnimationMixer(man);
moves.animations.forEach(function (c) { actions[c.name] = mixer.clipAction(c); });
let playing = null;
function play(name) {
  const a = actions[name];
  if (!a || a === playing) return;
  a.reset().fadeIn(0.4).play();
  if (playing) playing.fadeOut(0.4);
  playing = a;
}
play("idle_breathe");
mixer.update(0.5);
man.updateMatrixWorld(true);
let head;
man.traverse(function (o) { if (!head && o.isBone && /head/i.test(o.name)) head = o; });
const h = head.getWorldPosition(new THREE.Vector3());
camera.position.set(h.x, h.y - 0.13, h.z + 2.15);
camera.lookAt(h.x, h.y - 0.18, h.z);
stage.textContent = "";
stage.appendChild(renderer.domElement);
size();

function set(name, value) {
  faces.forEach(function (m) {
    const i = m.morphTargetDictionary[name];
    if (i !== undefined) m.morphTargetInfluences[i] = value;
  });
}
const greet = namaste(man), clock = new THREE.Clock();
let t = 0, greeting = 0, mouth = 0, quiet = 1, last = 0, speaking = 0, waving = 0;
renderer.setAnimationLoop(function (now) {
  if (stage.hidden || document.hidden || now - last < 41) return;
  last = now;
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  mouth += (window.saathiLevel() - mouth) * 0.5;
  quiet = mouth > 0.03 ? 0 : quiet + dt;
  /* movements that fit the moment */
  if (window.saathiCue === "namaste") greeting = 0;
  if (window.saathiCue === "wave") waving = 3;
  window.saathiCue = "";
  waving -= dt;
  speaking = quiet < 0.6 ? speaking + dt : 0;
  const greetingNow = greeting < 4;
  if (waving > 0) play("wave");
  else if (greetingNow) play("idle_breathe");
  else if (speaking > 0) play(speaking % 6 < 3.5 ? "talk" : "idle_breathe"); /* hands rest between phrases */
  else if (document.querySelector(".bot.wait")) play("listen");
  else play(t % 20 > 14 ? "idle_look_around" : "idle_breathe");
  mixer.update(dt);
  greeting += dt;
  if (greeting < 4) greet(Math.max(0, Math.min(1, greeting / 0.8, (4 - greeting) / 0.8)));
  set("AK_25_JawOpen", mouth * 0.25);
  set("AA_VI_10_aa", mouth * 0.6);
  const blink = t % 3.5 < 0.14 ? 1 : 0;
  set("AK_09_EyeBlinkLeft", blink);
  set("AK_10_EyeBlinkRight", blink);
  renderer.render(scene, camera);
});
