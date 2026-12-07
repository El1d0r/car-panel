// The user's Nissan Tsuru in 3D: drag to turn it; the wheels roll by the distance the GPS says we covered.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from './vendor/three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from './vendor/three/examples/jsm/environments/RoomEnvironment.js';

const box = document.getElementById('car');
const canvas = document.createElement('canvas');
canvas.id = 'car3d';
canvas.setAttribute('aria-label', 'Tu carro en 3D. Arrastra para girarlo');
box.append(canvas);

const WHEEL_R = 0.3; // metres, from the model (195/50R15)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; // metallic paint needs something to reflect
scene.add(new THREE.HemisphereLight(0xe9dcff, 0x1a1024, 1.6));
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0xa855f7, 2.5); rim.position.set(-5, 2, -4); scene.add(rim); // purple edge light
const camera = new THREE.PerspectiveCamera(28, 2, 0.1, 100);
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true;
controls.minPolarAngle = 0.5; controls.maxPolarAngle = 1.5; // above the road, never under it

let radius = 0;
/** Distance that fits the whole car in the narrower of the two view angles, keeping the angle the user turned it to. */
function fit() {
  if (!radius) return;
  const v = THREE.MathUtils.degToRad(camera.fov) / 2, h = Math.atan(Math.tan(v) * camera.aspect);
  camera.position.setLength(radius / Math.sin(Math.min(v, h)) * 1.02);
}
const wheels = []; // [node, sign so every wheel rolls forward]
let dirty = true, ready = false;
controls.addEventListener('change', () => { dirty = true; });

new GLTFLoader().load('tsuru.glb', (g) => {
  const car = g.scene;
  const b = new THREE.Box3().setFromObject(car), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  car.position.sub(c);
  car.traverse((o) => {
    // Blender's glass shader doesn't export: tinted see-through glass and headlight covers instead of white
    if (o.material && /Vidrio|Mica/.test(o.material.name)) {
      o.material = new THREE.MeshPhysicalMaterial({ color: o.material.name.startsWith('Vidrio') ? 0x10141a : 0xe8eef5,
        transparent: true, opacity: o.material.name.startsWith('Vidrio') ? 0.75 : 0.25, roughness: 0.05, clearcoat: 1 });
    }
    if (/^Rueda_..$/.test(o.name)) wheels.push([o, Math.sign(new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion).z) || 1]);
  });
  scene.add(car);
  // a front three-quarter view that fits the whole car
  radius = s.length() / 2;
  camera.position.set(0.75, 0.32, 0.9);
  fit();
  controls.target.set(0, -s.y * 0.08, 0); controls.update();
  ready = true; dirty = true;
  document.body.classList.add('car3d');
}, undefined, () => {}); // no WebGL or no file: the drawn silhouette stays

new ResizeObserver(() => {
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fit(); dirty = true;
}).observe(box);

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const v = window.carSpeed || 0; // m/s from the GPS
  if (ready && v > 0) {
    const turn = -v * dt / WHEEL_R; // radians rolled = distance / radius
    for (const [w, sign] of wheels) w.rotateZ(turn * sign);
    dirty = true;
  }
  if (controls.update()) dirty = true;
  if (dirty && ready) { renderer.render(scene, camera); dirty = false; } // idle when parked and untouched: saves battery
});
