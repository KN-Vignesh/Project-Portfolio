import { mkdir, writeFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

class NodeFileReader {
  result = null;
  onloadend = null;
  onerror = null;

  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((result) => {
      this.result = result;
      this.onloadend?.();
    }).catch((error) => this.onerror?.(error));
  }
}
globalThis.FileReader = NodeFileReader;

const materials = {
  wood: new THREE.MeshStandardMaterial({ color: 0x58402f, roughness: 0.78 }),
  woodEdge: new THREE.MeshStandardMaterial({ color: 0x2d211b, roughness: 0.8 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x33302c, roughness: 0.5, metalness: 0.55 }),
  brass: new THREE.MeshStandardMaterial({ color: 0x8c7654, roughness: 0.5, metalness: 0.6 }),
  screen: new THREE.MeshStandardMaterial({ color: 0x101915, roughness: 0.24 }),
  casing: new THREE.MeshStandardMaterial({ color: 0x272925, roughness: 0.75 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xbeb3a0, roughness: 0.8 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xcbbda5, roughness: 1 }),
  leather: new THREE.MeshStandardMaterial({ color: 0x282320, roughness: 0.9 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x141413, roughness: 0.85 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x8d9990, roughness: 0.18, metalness: 0.25 }),
};

const room = new THREE.Group();
room.name = 'Workstation';
const box = (name, size, position, material, parent = room) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.name = name;
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
};
const cylinder = (name, radius, height, position, material, parent = room) => {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 16), material);
  mesh.name = name;
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
};
const rod = (name, from, to, radius, material) => {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const mesh = cylinder(name, radius, a.distanceTo(b), [0, 0, 0], material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return mesh;
};

box('desktop', [2.05, 0.065, 0.94], [0, 0.79, 0], materials.wood);
box('desktop_front_edge', [2.07, 0.035, 0.025], [0, 0.77, 0.48], materials.woodEdge);
for (const x of [-0.91, 0.91]) {
  for (const z of [-0.36, 0.36]) {
    box('desk_leg', [0.055, 0.76, 0.055], [x, 0.38, z], materials.metal);
  }
  box('side_brace', [0.045, 0.045, 0.73], [x, 0.13, 0], materials.metal);
}
box('rear_brace', [1.8, 0.04, 0.04], [0, 0.22, -0.36], materials.metal);
box('drawer_cabinet', [0.48, 0.34, 0.68], [0.67, 0.59, 0.02], materials.woodEdge);
for (const y of [0.52, 0.67]) {
  box('drawer_front', [0.43, 0.13, 0.018], [0.67, y, 0.37], materials.wood);
  box('drawer_pull', [0.11, 0.012, 0.018], [0.67, y, 0.386], materials.brass);
}

box('monitor_base', [0.48, 0.035, 0.27], [-0.08, 0.84, -0.2], materials.metal);
box('monitor_frame', [0.58, 0.48, 0.28], [-0.08, 1.1, -0.24], materials.casing);
box('monitor_bezel', [0.52, 0.41, 0.012], [-0.08, 1.12, -0.095], materials.dark);
box('monitor_screen', [0.48, 0.36, 0.003], [-0.08, 1.12, -0.087], materials.screen);
box('monitor_indicator', [0.012, 0.006, 0.003], [0.15, 0.89, -0.094], materials.ivory);

box('keyboard_base', [0.64, 0.028, 0.22], [-0.08, 0.84, 0.13], materials.casing);
const keyGeometry = new THREE.BoxGeometry(0.035, 0.01, 0.027);
for (let row = 0; row < 4; row++) {
  for (let col = 0; col < 13; col++) {
    const key = new THREE.Mesh(keyGeometry, materials.ivory);
    key.position.set(-0.355 + col * 0.045, 0.86, 0.06 + row * 0.043);
    room.add(key);
  }
}
const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 10), materials.casing);
mouse.name = 'mouse';
mouse.position.set(0.4, 0.85, 0.12);
mouse.scale.set(0.65, 0.34, 1);
room.add(mouse);

cylinder('lamp_foot', 0.105, 0.025, [-0.74, 0.84, -0.18], materials.metal);
rod('lamp_lower_arm', [-0.74, 0.85, -0.18], [-0.76, 1.17, -0.18], 0.014, materials.metal);
rod('lamp_upper_arm', [-0.76, 1.17, -0.18], [-0.61, 1.38, -0.17], 0.014, materials.metal);
cylinder('lamp_joint', 0.035, 0.04, [-0.76, 1.17, -0.18], materials.brass).rotation.x = Math.PI / 2;
const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.15, 0.15, 24, 1, true), materials.metal);
shade.name = 'lamp_shade';
shade.position.set(-0.58, 1.37, -0.17);
shade.rotation.z = -0.25;
room.add(shade);
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 10), materials.ivory);
bulb.name = 'lamp_bulb';
bulb.position.set(-0.56, 1.3, -0.17);
room.add(bulb);

const notebook = box('notebook_cover', [0.31, 0.035, 0.39], [0.57, 0.84, 0.08], materials.leather);
notebook.rotation.y = -0.2;
const pages = box('notebook_pages', [0.295, 0.022, 0.37], [0.57, 0.842, 0.08], materials.paper);
pages.rotation.y = -0.2;
for (let i = 0; i < 3; i++) {
  const sheet = box('paper', [0.23, 0.003, 0.29], [0.61 + i * 0.009, 0.814 + i * 0.004, -0.2], materials.paper);
  sheet.rotation.y = 0.08 * i - 0.16;
}
cylinder('cup', 0.055, 0.1, [0.79, 0.87, -0.28], materials.ivory);
const handle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 8, 16, Math.PI), materials.ivory);
handle.position.set(0.842, 0.88, -0.28);
handle.rotation.z = -Math.PI / 2;
room.add(handle);
rod('pencil', [0.34, 0.825, 0.29], [0.58, 0.825, 0.25], 0.005, materials.brass);

box('chair_seat', [0.52, 0.09, 0.47], [-0.08, 0.47, 0.91], materials.leather);
box('chair_back', [0.52, 0.55, 0.085], [-0.08, 0.86, 1.13], materials.leather);
rod('chair_stem', [-0.08, 0.14, 0.91], [-0.08, 0.43, 0.91], 0.025, materials.metal);
for (let i = 0; i < 5; i++) {
  const angle = i * Math.PI * 2 / 5;
  rod('chair_base', [-0.08, 0.13, 0.91], [-0.08 + Math.cos(angle) * 0.3, 0.06, 0.91 + Math.sin(angle) * 0.3], 0.018, materials.metal);
}

const exporter = new GLTFExporter();
const output = await exporter.parseAsync(room, { binary: true });
await mkdir('public/models/garage', { recursive: true });
await writeFile('public/models/garage/workstation.glb', Buffer.from(output));
console.log(`Created workstation.glb (${output.byteLength} bytes)`);
