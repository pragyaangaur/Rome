import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// The local grid matches tools/build_data.py: metres east (x) and south (z) of Piazza Venezia.
const LAT0 = 41.8960, LON0 = 12.4823;
const MY = 111320, MX = 111320 * Math.cos(LAT0 * Math.PI / 180);
const toXZ = (lat, lon) => [(lon - LON0) * MX, -(lat - LAT0) * MY];
const HALF = 2600;

const LANDMARKS = [
  { id: 'colosseum', name: 'Colosseum', lat: 41.8902, lon: 12.4922, text: 'Opened in 80 CE, it held about 50,000 people. Today it holds about 20,000 tourists a day and a lot of cats.' },
  { id: 'forum', name: 'Roman Forum', lat: 41.8925, lon: 12.4853, text: 'The centre of public life in ancient Rome. Most of what you see now are columns, foundations and very patient archaeologists.' },
  { id: 'vittoriano', name: 'Vittoriano', lat: 41.8946, lon: 12.4831, text: 'The white marble monument to Victor Emmanuel II, finished in 1935. Romans call it the typewriter or the wedding cake.' },
  { id: 'pantheon', name: 'Pantheon', lat: 41.8986, lon: 12.4769, text: 'Its dome is 43.3 metres wide and is still the largest unreinforced concrete dome in the world, almost 1,900 years later. When it rains, the rain comes in through the oculus.' },
  { id: 'trevi', name: 'Trevi Fountain', lat: 41.9009, lon: 12.4833, text: 'Throw a coin over your left shoulder and you will come back to Rome. The city collects about 1.5 million euros of coins a year and gives them to charity.', coin: true },
  { id: 'spanish', name: 'Spanish Steps', lat: 41.9059, lon: 12.4823, text: 'One hundred and thirty-five steps from Piazza di Spagna up to Trinità dei Monti. Sitting on them can cost you a fine.' },
  { id: 'navona', name: 'Piazza Navona', lat: 41.8992, lon: 12.4731, text: 'The piazza keeps the shape of the Stadium of Domitian, which stood here in the first century.' },
  { id: 'campo', name: "Campo de' Fiori", lat: 41.8956, lon: 12.4722, text: 'A market every morning and a crowd every night. The hooded statue is Giordano Bruno, burned here in 1600.' },
  { id: 'castel', name: "Castel Sant'Angelo", lat: 41.9031, lon: 12.4663, text: "Hadrian's tomb, then a fortress, then a prison, and now a museum. A covered passage still runs from here to the Vatican." },
  { id: 'stpeters', name: "St Peter's Basilica", lat: 41.9022, lon: 12.4539, text: "The dome by Michelangelo rises 136 metres. The Vatican around it is a separate country, so you just crossed a border.", },
  { id: 'sistine', name: 'Sistine Chapel', lat: 41.9029, lon: 12.4545, text: 'Where the cardinals vote for a new pope. Black smoke means no decision yet. White smoke means habemus papam.', smoke: true },
  { id: 'circo', name: 'Circus Maximus', lat: 41.8861, lon: 12.4851, text: 'A chariot track for up to 150,000 people. Today it is a long grassy field used for concerts and jogging.' },
  { id: 'trastevere', name: 'Trastevere', lat: 41.8894, lon: 12.4700, text: 'The old neighbourhood across the Tiber, with narrow lanes, ivy and late dinners.' },
  { id: 'termini', name: 'Termini', lat: 41.9010, lon: 12.5016, text: 'The main railway station of Rome and one of the largest in Europe.' },
  { id: 'borghese', name: 'Villa Borghese', lat: 41.9128, lon: 12.4852, text: 'A huge park of stone pines, fountains and museums at the north edge of the old city.' },
];

// Small helpers
const $ = (id) => document.getElementById(id);
function toast(msg, ms = 2600) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); }
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('romeinaday:' + k)) ?? d; } catch { return d; } }, set(k, v) { localStorage.setItem('romeinaday:' + k, JSON.stringify(v)); } };

// Renderer, scene and camera
const renderer = new THREE.WebGLRenderer({ antialias: true });
const MOBILE = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e8e4da');

// A fixed isometric view, like an illustrated map: pan and zoom only.
const VIEW = innerWidth < 700 ? 1300 : 900;
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20000, 20000);
const ISO = new THREE.Vector3(1, 1.15, 1.25).normalize().multiplyScalar(6000);
camera.position.copy(ISO);
const controls = new MapControls(camera, renderer.domElement);
controls.target.set(-150, 0, -50);
camera.position.add(controls.target);
controls.enableRotate = false;
controls.enableDamping = true;
controls.minZoom = .35;
controls.maxZoom = 14;
controls.zoomToCursor = true;
controls.screenSpacePanning = true;

const hemi = new THREE.HemisphereLight('#fff6e8', '#8c7a60', 1.2);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d6', 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(MOBILE ? 2048 : 4096, MOBILE ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -2800, right: 2800, top: 2800, bottom: -2800, near: 10, far: 9000 });
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);

// Diorama base: the city sits on a block like a museum model.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), new THREE.MeshStandardMaterial({ color: '#d8cdb6', roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function shapeFrom(flat) {
  const s = new THREE.Shape();
  s.moveTo(flat[0], -flat[1]);
  for (let i = 2; i < flat.length; i += 2) s.lineTo(flat[i], -flat[i + 1]);
  return s;
}

function flatLayer(polys, color, y, mat = {}) {
  const geos = [];
  for (const p of polys) {
    if (p.length < 6) continue;
    const g = new THREE.ShapeGeometry(shapeFrom(p));
    g.rotateX(-Math.PI / 2);
    geos.push(g);
  }
  const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ color, roughness: .9, ...mat }));
  m.position.y = y;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

let cityMat;
// Warm Roman palette: ochre, terracotta, cream and faded pink.
const WALLS = ['#e4c48f', '#d9a86a', '#cf8a5c', '#ead7b0', '#dcb09a', '#f1e3c4', '#c98e63', '#e7c39a', '#c47a55', '#e9d2a6'];
const ROOFS = ['#ad7560', '#a26a55', '#b98468', '#986b58', '#c09074', '#9b968e', '#cbc2b2'];

function buildBuildings(list) {
  const geos = [];
  const col = new THREE.Color();
  list.forEach(([h, church, flat], i) => {
    if (flat.length < 6) return;
    // Missing heights get a plausible centro storico height from a hash of the index.
    // Churches carry their dome height in OSM, so the body is capped and the domes are added separately.
    const height = h > 0 ? (church ? Math.min(h, 45) : h) : church ? 24 : 12 + hash(i) * 10;
    const g = new THREE.ExtrudeGeometry(shapeFrom(flat), { depth: height, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    col.set(church ? '#efe5d2' : WALLS[Math.floor(hash(i + 7) * WALLS.length)]);
    col.offsetHSL(0, 0, (hash(i + 3) - .5) * .06);
    // Large footprints are usually flat roofed palazzi or modern blocks, so they get grey roofs more often.
    const roof = new THREE.Color(church ? '#8d969c' : ROOFS[Math.floor(hash(i + 11) * (flat.length > 60 ? ROOFS.length : 5))]).offsetHSL(0, 0, (hash(i + 13) - .5) * .08);
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3);
    const pos = g.attributes.position.array, nor = g.attributes.normal.array;
    for (let v = 0; v < n; v++) {
      const y = pos[v * 3 + 1];
      const top = nor[v * 3 + 1] > .5;
      // Walls darken towards the street as a cheap stand-in for ambient occlusion.
      const ao = top ? 1 : .72 + .28 * Math.min(1, y / 10);
      const k = top ? roof : col;
      c[v * 3] = k.r * ao; c[v * 3 + 1] = k.g * ao; c[v * 3 + 2] = k.b * ao;
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    geos.push(g);
  });
  const merged = mergeGeometries(geos);
  cityMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
  cityMat.userData.night = { value: 0 };
  cityMat.onBeforeCompile = (sh) => {
    sh.uniforms.night = cityMat.userData.night;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normal;');
    // Windows: a grid of dark panes on every wall, one row per floor. At night some of them light up.
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float night;\nfloat h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float win = 0.; float lit = 0.;
      if (abs(vWN.y) < .5 && vWP.y > 3.) {
        float u = abs(vWN.x) > abs(vWN.z) ? vWP.z : vWP.x;
        vec2 cell = vec2(u / 3.2, (vWP.y - 1.) / 3.4);
        vec2 f = fract(cell);
        win = step(.3, f.x) * step(f.x, .72) * step(.28, f.y) * step(f.y, .78);
        lit = win * step(.55, h21(floor(cell) + floor(vWP.xz / 40.)));
        diffuseColor.rgb *= 1. - win * .45;
      }`)
      .replace('#include <emissivevertex_fragment>', '#include <emissivevertex_fragment>')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .7, .35) * lit * night * 3.;');
  };
  const mesh = new THREE.Mesh(merged, cityMat);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  // Thin dark outlines give the drawn look of an illustrated map.
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(merged, 40), new THREE.LineBasicMaterial({ color: '#3a2a20', transparent: true, opacity: .12 }));
  scene.add(edges);
}

function ribbon(lines, y, color, widthOf) {
  const pos = [], idx = [];
  for (const L of lines) {
    const w = widthOf(L) / 2, p = L.pts ?? L;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3];
      let dx = bx - ax, dz = bz - az; const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len * w, nz = dx / len * w, b = pos.length / 3;
      pos.push(ax + nx, y, az + nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz);
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

function pointInPoly(x, z, p) {
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// Umbrella pines: the stone pines that make the Roman skyline.
function buildPines(parks) {
  const spots = [];
  parks.forEach((p, k) => {
    let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
    for (let i = 0; i < p.length; i += 2) { minx = Math.min(minx, p[i]); maxx = Math.max(maxx, p[i]); minz = Math.min(minz, p[i + 1]); maxz = Math.max(maxz, p[i + 1]); }
    const area = (maxx - minx) * (maxz - minz);
    const tries = Math.min(400, area / 500);
    for (let t = 0; t < tries; t++) {
      const x = minx + hash(k * 1000 + t) * (maxx - minx), z = minz + hash(k * 1000 + t + .5) * (maxz - minz);
      if (Math.abs(x) < HALF - 10 && Math.abs(z) < HALF - 10 && pointInPoly(x, z, p)) spots.push([x, z]);
    }
  });
  const trunkG = new THREE.CylinderGeometry(.6, .9, 12, 5); trunkG.translate(0, 6, 0);
  const crownG = new THREE.SphereGeometry(7, 8, 5); crownG.scale(1, .45, 1); crownG.translate(0, 13, 0);
  const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: '#6b4a32' }), spots.length);
  const crowns = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: '#5e8f3c', roughness: .9 }), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Color();
  spots.forEach(([x, z], i) => {
    const k = .7 + hash(i * 3.3) * .6;
    m.compose(v.set(x, 0, z), q, s.set(k, k, k));
    trunks.setMatrixAt(i, m); crowns.setMatrixAt(i, m);
    crowns.setColorAt(i, c.set('#5e8f3c').offsetHSL(0, 0, (hash(i) - .5) * .08));
  });
  crowns.castShadow = true;
  scene.add(trunks, crowns);
}

const floodlit = [];
// Landmarks get a few hand made touches that OSM footprints cannot show.
function buildDomes() {
  const marble = new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: .6, emissive: '#ffd9a0', emissiveIntensity: 0 });
  floodlit.push(marble);
  const lead = new THREE.MeshStandardMaterial({ color: '#8b97a0', roughness: .5, metalness: .2 });
  const dome = (lat, lon, r, y, mat, drum = 0) => {
    const [x, z] = toXZ(lat, lon);
    const g = new THREE.Group();
    if (drum) { const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, drum, 32), marble); d.position.y = y + drum / 2; d.castShadow = true; g.add(d); }
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    s.position.y = y + drum; s.scale.y = 1.15; s.castShadow = true; g.add(s);
    g.position.set(x, 0, z);
    scene.add(g);
    return g;
  };
  dome(41.90215, 12.45395, 21, 70, lead, 28); // St Peter's, top near 136 m
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 18, 12), marble);
  const [sx, sz] = toXZ(41.90215, 12.45395); lantern.position.set(sx, 132, sz); scene.add(lantern);
  dome(41.89861, 12.47687, 22, 22, new THREE.MeshStandardMaterial({ color: '#b7b2a6' })); // Pantheon
  // The Colosseum as an elliptical ring, so it reads at any zoom.
  const [cx, cz] = toXZ(41.89021, 12.49223);
  const ring = new THREE.Shape(); ring.absellipse(0, 0, 94, 78, 0, Math.PI * 2);
  const hole = new THREE.Path(); hole.absellipse(0, 0, 58, 43, 0, Math.PI * 2, true); ring.holes.push(hole);
  const stone = new THREE.MeshStandardMaterial({ color: '#d8c3a0', roughness: .9, emissive: '#ffb45c', emissiveIntensity: 0 });
  floodlit.push(stone);
  // Four tiers: three rings of 80 arches and a top band with small windows.
  stone.onBeforeCompile = (sh) => {
    sh.uniforms.ctr = { value: new THREE.Vector2(cx, cz) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform vec2 ctr;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (abs(vWN.y) < .5) {
        vec2 d = vWP.xz - ctr; float a = atan(d.y, d.x) / 6.2832 * 80.;
        float tier = vWP.y / 11.; float ft = fract(tier); float fa = fract(a);
        float arch = tier < 3. ? step(.22, fa) * step(fa, .78) * step(.12, ft) * step(ft, .55 + .3 * sqrt(max(0., 1. - pow((fa - .5) / .28, 2.)))) : step(.4, fa) * step(fa, .6) * step(.35, ft) * step(ft, .65);
        diffuseColor.rgb *= 1. - arch * .55;
        diffuseColor.rgb *= 1. - step(.94, ft) * .15;
      }`);
  };
  const col = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 48, bevelEnabled: false, curveSegments: 80 }), stone);
  col.rotation.x = -Math.PI / 2; col.rotation.z = -0.27; col.position.set(cx, 0, cz); col.castShadow = col.receiveShadow = true;
  scene.add(col);
  const arena = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ color: '#c8a878' }));
  arena.scale.set(58, 43, 1); arena.rotation.x = -Math.PI / 2; arena.rotation.z = -0.27; arena.position.set(cx, 1, cz); scene.add(arena);
}

// Movers: things that run along polylines.
class Mover {
  constructor(pts, speed, offset) { this.p = pts; this.len = []; let L = 0; for (let i = 0; i + 3 < pts.length; i += 2) { L += Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]); this.len.push(L); } this.L = L; this.s = offset * L; this.v = speed; }
  step(dt, out) {
    this.s += this.v * dt;
    if (this.s > this.L || this.s < 0) { this.v = -this.v; this.s = Math.max(0, Math.min(this.L, this.s)); }
    let i = 0; while (i < this.len.length - 1 && this.len[i] < this.s) i++;
    const s0 = i ? this.len[i - 1] : 0, f = (this.s - s0) / ((this.len[i] - s0) || 1), p = this.p;
    const ax = p[i * 2], az = p[i * 2 + 1], bx = p[i * 2 + 2], bz = p[i * 2 + 3];
    out.x = ax + (bx - ax) * f; out.z = az + (bz - az) * f; out.a = Math.atan2(bx - ax, bz - az) + (this.v < 0 ? Math.PI : 0);
  }
}
const lineLen = (p) => { let L = 0; for (let i = 0; i + 3 < p.length; i += 2) L += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return L; };

const movers = [];
function buildTraffic(data) {
  const trams = data.trams.filter((p) => lineLen(p) > 200);
  const tramMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 3.4, 22).translate(0, 1.7, 0), new THREE.MeshStandardMaterial({ color: '#2e7d5b' }), trams.length);
  tramMesh.castShadow = true;
  const roads = data.roads.filter(([w, main, p]) => main && w >= 8 && lineLen(p) > 180);
  const nCars = Math.min(700, roads.length);
  const carMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 1.5, 4.2).translate(0, .75, 0), new THREE.MeshStandardMaterial({ roughness: .4 }), nCars);
  const CARS = ['#d63b2f', '#f2f2f0', '#2b2b2b', '#3a6fb0', '#e8c547', '#8a8f94', '#f2f2f0'];
  const c = new THREE.Color();
  for (let i = 0; i < nCars; i++) carMesh.setColorAt(i, c.set(CARS[i % CARS.length]));
  // Rome's taxis are white, and the Fiat 500s come in every colour.
  movers.push({ mesh: tramMesh, list: trams.map((p, i) => new Mover(p, 7, hash(i))) });
  movers.push({ mesh: carMesh, list: Array.from({ length: nCars }, (_, i) => new Mover(roads[Math.floor(hash(i * 9.1) * roads.length)][2], 6 + hash(i) * 8, hash(i + 1))) });
  scene.add(tramMesh, carMesh);
}

// Gulls circle the city. Romans know they are the real rulers.
const gulls = new THREE.InstancedMesh(new THREE.ConeGeometry(.9, 5, 3).rotateX(Math.PI / 2).scale(3, .3, 1), new THREE.MeshStandardMaterial({ color: '#ffffff' }), 40);
scene.add(gulls);

// Coin toss and conclave smoke
const coins = [];
const smoke = [];
const smokeG = new THREE.SphereGeometry(4, 8, 6);
function throwCoin() {
  const n = store.get('coins', 0) + 1; store.set('coins', n);
  const [x, z] = toXZ(41.9009, 12.4833);
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, .4, 16), new THREE.MeshStandardMaterial({ color: '#d4a93a', metalness: .9, roughness: .2 }));
  coin.position.set(x + 30, 30, z + 40); scene.add(coin);
  coins.push({ m: coin, t: 0, x0: x + 30, z0: z + 40, x1: x, z1: z });
  toast(n === 1 ? 'One coin. You will return to Rome.' : n === 2 ? 'Two coins. You will fall in love in Rome.' : n === 3 ? 'Three coins. You will marry in Rome.' : `${n} coins. The charity thanks you.`);
  collect('trevi');
}
function conclave() {
  const white = Math.random() < .3;
  const [x, z] = toXZ(41.90295, 12.45445);
  for (let i = 0; i < 40; i++) {
    const m = new THREE.Mesh(smokeG, new THREE.MeshStandardMaterial({ color: white ? '#ffffff' : '#222222', transparent: true, opacity: .8 }));
    m.position.set(x, 40, z); scene.add(m);
    smoke.push({ m, t: -i * .12, dx: (Math.random() - .5) * 6 });
  }
  toast(white ? 'Fumata bianca. Habemus papam!' : 'Fumata nera. No pope yet.');
  if (white) collect('pope');
}

// Collection of things found
const FINDS = { trevi: 'Coin in the Trevi', pope: 'White smoke', spqr: 'SPQR mode', night: 'Rome by night', rain: 'Rain in the Pantheon', all: 'Every landmark' };
function renderCollection() { const got = store.get('found', {}); $('collection').innerHTML = Object.entries(FINDS).map(([k, v]) => `<span class="${got[k] ? 'got' : ''}">${got[k] ? v : '???'}</span>`).join(''); }
function collect(k) { const got = store.get('found', {}); if (got[k]) return; got[k] = 1; store.set('found', got); renderCollection(); setTimeout(() => toast('Added to your collection: ' + FINDS[k]), 2800); }

// Landmark labels
const pins = LANDMARKS.map((L) => {
  const [x, z] = toXZ(L.lat, L.lon);
  const el = document.createElement('div'); el.className = 'pin'; el.textContent = L.name;
  el.onclick = () => openCard(L);
  $('labels').append(el);
  const b = document.createElement('button'); b.textContent = L.name; b.onclick = () => { openCard(L); $('menu').classList.add('hidden'); }; $('golist').append(b);
  return { L, el, v: new THREE.Vector3(x, L.id === 'stpeters' ? 150 : 60, z) };
});

let fly = null;
function openCard(L) {
  $('cardtitle').textContent = L.name; $('cardtext').textContent = L.text;
  const ex = $('cardextra'); ex.innerHTML = '';
  if (L.coin) { const b = document.createElement('button'); b.className = 'act'; b.textContent = 'Throw a coin'; b.onclick = throwCoin; ex.append(b); }
  if (L.smoke) { const b = document.createElement('button'); b.className = 'act'; b.textContent = 'Watch the chimney'; b.onclick = conclave; ex.append(b); }
  if (L.id === 'pantheon' && weather.rain) collect('rain');
  $('card').classList.remove('hidden');
  const seen = store.get('seen', {}); seen[L.id] = 1; store.set('seen', seen);
  if (Object.keys(seen).length >= LANDMARKS.length) collect('all');
  const [x, z] = toXZ(L.lat, L.lon);
  const to = new THREE.Vector3(x, 0, z);
  const off = camera.position.clone().sub(controls.target);
  fly = { t: 0, t0: controls.target.clone(), p0: camera.position.clone(), t1: to, p1: to.clone().add(off), z0: camera.zoom, z1: L.id === 'borghese' ? 2.2 : 4.5 };
}
$('cardclose').onclick = () => $('card').classList.add('hidden');
let showNames = true;
function applyNames() { $('labels').style.display = showNames ? '' : 'none'; $('namesbtn').textContent = showNames ? 'Hide names' : 'Show names'; }
$('namesbtn').onclick = () => { showNames = !showNames; applyNames(); };
applyNames();
$('menubtn').onclick = () => $('menu').classList.toggle('hidden');

// Live time and sun. Rome is UTC+1 in winter and UTC+2 in summer.
function romeNow() { return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Rome' })); }
// ?hour=13 shows the city at that Rome hour, which is handy for screenshots.
const HOUR = new URLSearchParams(location.search).get('hour');
function sunPosition(d) {
  const now = new Date();
  if (HOUR !== null) { const off = romeNow().getHours() - now.getHours(); now.setHours(+HOUR - off, 0, 0); }
  const start = Date.UTC(now.getUTCFullYear(), 0, 0);
  const day = (now - start) / 864e5;
  const decl = -23.44 * Math.cos(2 * Math.PI / 365 * (day + 10)) * Math.PI / 180;
  const utcH = now.getUTCHours() + now.getUTCMinutes() / 60;
  const ha = ((utcH + LON0 / 15) - 12) * 15 * Math.PI / 180;
  const lat = LAT0 * Math.PI / 180;
  const el = Math.asin(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha));
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat));
  return { el, az };
}

const weather = { rain: false, text: '' };
const rainDrops = new THREE.InstancedMesh(new THREE.BoxGeometry(.3, 14, .3), new THREE.MeshBasicMaterial({ color: '#9fb3c8', transparent: true, opacity: .5 }), 2500);
rainDrops.visible = false; scene.add(rainDrops);
async function loadWeather() {
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LAT0}&longitude=${LON0}&current=temperature_2m,weather_code,cloud_cover`);
    const j = await r.json(); const c = j.current; const code = c.weather_code;
    const sky = code === 0 ? 'clear' : code < 4 ? 'partly cloudy' : code < 50 ? 'foggy' : code < 70 ? 'raining' : code < 80 ? 'snowing' : code < 90 ? 'showers' : 'thunderstorms';
    weather.rain = (code >= 51 && code < 70) || (code >= 80);
    weather.cloud = c.cloud_cover / 100;
    $('weather').textContent = `${Math.round(c.temperature_2m)}°C and ${sky}`;
    rainDrops.visible = weather.rain;
  } catch { $('weather').textContent = ''; }
}

// Night lights: windows glow when the sun is down.
let nightAmt = 0, spqr = false, forceNight = false;
function updateLight() {
  const { el, az } = sunPosition();
  const d = 6000;
  const elev = forceNight ? -0.3 : el;
  sun.position.set(-Math.sin(az) * Math.cos(Math.max(elev, .15)) * d, Math.sin(Math.max(elev, .15)) * d, Math.cos(az) * Math.cos(Math.max(elev, .15)) * d);
  const day = THREE.MathUtils.smoothstep(elev, -0.12, 0.12);
  nightAmt = 1 - day;
  const golden = THREE.MathUtils.smoothstep(elev, .0, .35);
  // At night the sun becomes a cool, dim moon so the lit windows carry the picture.
  sun.intensity = 2.4 * day * (1 - (weather.cloud ?? 0) * .5) + .9 * nightAmt;
  sun.color.set('#ffb86b').lerp(new THREE.Color('#fff1d6'), golden).lerp(new THREE.Color('#8fa6d8'), nightAmt);
  hemi.intensity = 1.1 + .45 * day;
  hemi.color.set('#fff6e8').lerp(new THREE.Color('#7f8fbf'), nightAmt); hemi.groundColor.set('#8c7a60').lerp(new THREE.Color('#4a4050'), nightAmt);
  for (const m of floodlit) m.emissiveIntensity = nightAmt * .22;
  cityMat && (cityMat.userData.night.value = nightAmt);
  scene.background.copy(new THREE.Color('#1d2333').lerp(new THREE.Color('#dfe4e6'), day));
  const t = romeNow();
  $('clock').textContent = `${t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} in Rome`;
  if (nightAmt > .5) collect('night');
}

// Street lamps appear at night as small glowing points along main roads.
let lamps;
function buildLamps(data) {
  const pts = [];
  data.roads.forEach(([w, main, p], i) => { if (!main) return; for (let k = 0; k + 1 < p.length; k += 6) if (hash(i + k) < .5) pts.push(p[k], 4, p[k + 1]); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  lamps = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffcf7a', size: 3.5, sizeAttenuation: false, transparent: true, opacity: 0 }));
  scene.add(lamps);
}

// Tilt shift: blur the top and bottom of the frame so the city looks like a miniature.
const TiltShift = {
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2() }, amount: { value: 1 }, sepia: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float amount; uniform float sepia; varying vec2 vUv;
  void main(){
    float b = 0.;
    vec4 acc = vec4(0.); float tot = 0.;
    for (int i = -4; i <= 4; i++) for (int j = -4; j <= 4; j++) { float w = exp(-float(i*i+j*j)/8.); acc += texture2D(tDiffuse, vUv + vec2(i,j) * b / res) * w; tot += w; }
    vec4 c = acc / tot;
    float l = dot(c.rgb, vec3(.299,.587,.114));
    c.rgb = mix(c.rgb, mix(vec3(l), c.rgb, 1.18), 1.);
    vec3 sp = vec3(l) * vec3(1.15, .98, .75);
    c.rgb = mix(c.rgb, sp, sepia);
    gl_FragColor = c;
  }`,
};
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const tilt = new ShaderPass(TiltShift);
composer.addPass(tilt);
composer.addPass(new OutputPass());
function resize() {
  const a = innerWidth / innerHeight;
  Object.assign(camera, { left: -VIEW * a, right: VIEW * a, top: VIEW, bottom: -VIEW }); camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  tilt.uniforms.res.value.set(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio());
}
addEventListener('resize', resize);

// Typing SPQR turns the city to old paper. Typing N toggles night.
let typed = '';
addEventListener('keydown', (e) => {
  typed = (typed + e.key.toLowerCase()).slice(-4);
  if (typed === 'spqr') { spqr = !spqr; toast(spqr ? 'Senatus Populusque Romanus' : 'Back to the present'); collect('spqr'); }
  if (e.key === 'n' && !e.metaKey && !e.ctrlKey) { forceNight = !forceNight; }
});

// Main loop
const tmp = { x: 0, z: 0, a: 0 }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
const clock = new THREE.Clock();
let lastLight = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), .1), t = clock.elapsedTime;
  if (fly) {
    fly.t = Math.min(1, fly.t + dt / 1.6); const e = 1 - Math.pow(1 - fly.t, 3);
    controls.target.lerpVectors(fly.t0, fly.t1, e); camera.position.lerpVectors(fly.p0, fly.p1, e); camera.zoom = fly.z0 + (fly.z1 - fly.z0) * e; camera.updateProjectionMatrix();
    if (fly.t >= 1) fly = null;
  }
  controls.update();
  for (const g of movers) {
    g.list.forEach((m, i) => { m.step(dt, tmp); Q.setFromAxisAngle(UP, tmp.a); M.compose(V.set(tmp.x, 0, tmp.z), Q, S); g.mesh.setMatrixAt(i, M); });
    g.mesh.instanceMatrix.needsUpdate = true;
  }
  for (let i = 0; i < 40; i++) {
    const r = 300 + hash(i) * 1500, w = .05 + hash(i + 2) * .06, a = t * w + hash(i + 4) * 6.28;
    const cx = (hash(i + 5) - .5) * 3000, cz = (hash(i + 6) - .5) * 3000;
    Q.setFromAxisAngle(UP, a + Math.PI); M.compose(V.set(cx + Math.cos(a) * r * .3, 140 + hash(i + 8) * 120 + Math.sin(t * 3 + i) * 3, cz + Math.sin(a) * r * .3), Q, S);
    gulls.setMatrixAt(i, M);
  }
  gulls.instanceMatrix.needsUpdate = true;
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i]; c.t += dt; const f = Math.min(1, c.t / 1.2);
    c.m.position.set(c.x0 + (c.x1 - c.x0) * f, 30 + 60 * f - 88 * f * f, c.z0 + (c.z1 - c.z0) * f); c.m.rotation.x += dt * 12;
    if (f >= 1) { scene.remove(c.m); coins.splice(i, 1); }
  }
  for (let i = smoke.length - 1; i >= 0; i--) {
    const s = smoke[i]; s.t += dt; if (s.t < 0) continue;
    s.m.position.y = 40 + s.t * 14; s.m.position.x += s.dx * dt; s.m.scale.setScalar(1 + s.t * .8); s.m.material.opacity = Math.max(0, .8 - s.t * .12);
    if (s.t > 7) { scene.remove(s.m); smoke.splice(i, 1); }
  }
  if (rainDrops.visible) {
    for (let i = 0; i < 2500; i++) { const y = ((hash(i) * 600 - t * 220) % 600 + 600) % 600; M.makeTranslation(controls.target.x + (hash(i + 1) - .5) * 1600, y, controls.target.z + (hash(i + 2) - .5) * 1600); rainDrops.setMatrixAt(i, M); }
    rainDrops.instanceMatrix.needsUpdate = true;
  }
  if (t - lastLight > 5 || lastLight === 0) { updateLight(); lastLight = t || .01; }
  if (lamps) lamps.material.opacity = nightAmt;
  tilt.uniforms.sepia.value += ((spqr ? .85 : 0) - tilt.uniforms.sepia.value) * .05;
  for (const p of pins) {
    V.copy(p.v).project(camera);
    const vis = V.z < 1 && Math.abs(V.x) < 1.05 && Math.abs(V.y) < 1.05;
    p.el.style.display = vis ? '' : 'none';
    if (vis) { p.el.style.left = (V.x * .5 + .5) * innerWidth + 'px'; p.el.style.top = (-V.y * .5 + .5) * innerHeight + 'px'; }
  }
  composer.render();
  requestAnimationFrame(frame);
}

async function init() {
  resize();
  renderCollection();
  const msgs = ['Laying the first stone...', 'Asking the gulls for directions...', 'Pouring concrete for the Pantheon...', 'Parking the Vespas...'];
  let mi = 0; const iv = setInterval(() => { $('loadmsg').textContent = msgs[++mi % msgs.length]; }, 900);
  const data = await (await fetch('data/rome.json')).json();
  await new Promise((r) => setTimeout(r, 30));
  flatLayer(data.parks, '#7fa451', .3);
  flatLayer(data.water, '#3f7486', .5, { roughness: .15, metalness: .3 });
  ribbon(data.roads.filter(([w]) => w < 5).map(([w, main, pts]) => ({ w, pts })), .7, '#e2d7c0', (L) => L.w);
  ribbon(data.roads.filter(([w]) => w >= 5).map(([w, main, pts]) => ({ w, pts })), .8, '#6f6c68', (L) => L.w);
  ribbon(data.trams, 1.0, '#7a6a58', () => 1.6);
  ribbon(data.rails, 1.0, '#6b5d50', () => 3);
  buildBuildings(data.buildings);
  buildPines(data.parks);
  buildDomes();
  buildTraffic(data);
  buildLamps(data);
  loadWeather(); setInterval(loadWeather, 10 * 60 * 1000);
  clearInterval(iv);
  $('loading').style.opacity = 0; setTimeout(() => $('loading').remove(), 1000);
  frame();
  setTimeout(() => toast(MOBILE ? 'Drag to move, pinch to zoom. Tap a name to visit.' : 'Drag to move, scroll to zoom. Click a name to visit.', 5000), 1200);
}
init();

// A small hook for making the README pictures and share images from the console.
window.rome = {
  view(lat, lon, zoom) { const [x, z] = toXZ(lat, lon); const off = camera.position.clone().sub(controls.target); controls.target.set(x, 0, z); camera.position.copy(controls.target).add(off); camera.zoom = zoom; camera.updateProjectionMatrix(); controls.update(); },
  names(on) { showNames = on; applyNames(); },
  shot(w, h) {
    const pr = renderer.getPixelRatio(), W = innerWidth, H = innerHeight;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); composer.setPixelRatio(1); composer.setSize(w, h);
    const a = w / h; Object.assign(camera, { left: -VIEW * a, right: VIEW * a, top: VIEW, bottom: -VIEW }); camera.updateProjectionMatrix();
    tilt.uniforms.res.value.set(w, h);
    composer.render();
    const url = renderer.domElement.toDataURL('image/png');
    renderer.setPixelRatio(pr); composer.setPixelRatio(pr); resize();
    return url;
  },
};
