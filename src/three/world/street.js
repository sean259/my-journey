import * as T from 'three';
import { MAROON, GOLD, rnd, mat, mesh, box, canvasTex, roundedBox, label, glowTexture, skyDome, materials, tree, palm, plant, windowPane, house, seatedPerson, walker, windy, mergeStatic } from './helpers.js';

/* ==========================================================
   THE STREET — walk from home (x≈0) to CIT-U's door (x = DOOR_X)
   Sean walks along z = 0.3; building fronts are at z ≈ -3.
   ========================================================== */
export const DOOR_X = 220, PATH_Z = 0.3;            // CIT-U sits far down the road: the commute should feel like a trip
export function buildStreet() {
  const m = materials();
  const scene = new T.Scene();
  const sky = skyDome(260); scene.add(sky);
  scene.fog = new T.Fog('#f2b48e', 40, 170);

  const hemi = new T.HemisphereLight('#ffd9b8', '#6a5a48', 0.55); scene.add(hemi);
  const sun = new T.DirectionalLight('#ffd2a1', 1.1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 16, bottom: -10, near: 1, far: 90 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const sunDisc = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  sunDisc.scale.set(70, 70, 1); scene.add(sunDisc);

  // ground: lots, sidewalk, curb, road
  mesh(scene, new T.PlaneGeometry(600, 300), mat('#8a9a6a', 1), 40, -0.02, -140, { r: [-Math.PI / 2, 0, 0], cast: false });
  const swTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#d3ccc0'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 3, h); g.fillRect(0, h / 2, w, 2); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.06})`; g.fillRect(rnd() * w, rnd() * h, 3, 3); } }, [120, 1]);
  box(scene, 320, 0.14, 3.6, mat('#ffffff', 0.95, 0, { map: swTex }), 120, 0.07, -0.05, { cast: false });
  box(scene, 320, 0.18, 0.22, m.concreteDark, 120, 0.09, 1.86, { cast: false });
  const roadTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#45484f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } g.fillStyle = '#e9e6dc'; g.fillRect(0, h * 0.62, w * 0.55, 8); }, [80, 1]);
  mesh(scene, new T.PlaneGeometry(320, 12), mat('#ffffff', 0.85, 0, { map: roadTex }), 120, 0.005, 8, { r: [-Math.PI / 2, 0, 0], cast: false });
  // forecourt tiles in front of buildings
  box(scene, 320, 0.06, 2.2, m.concrete, 120, 0.03, -3, { cast: false });

  // distant hills + city
  for (const [z, col, amp] of [[-150, '#9fb3d6', 26], [-110, '#8ea7c9', 16]]) {
    const geo = new T.PlaneGeometry(760, 60, 180, 1); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 6 + amp * (0.55 + 0.45 * Math.sin(p.getX(i) / 37) * Math.sin(p.getX(i) / 13 + 1)));
    geo.computeVertexNormals();
    mesh(scene, geo, mat(col, 1), 130, 0, z, { cast: false, receive: false });
  }
  const cityTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let y = 14; y < h - 10; y += 26) for (let x = 12; x < w - 14; x += 30) { g.fillStyle = rnd() > 0.82 ? '#ffe3a0' : `rgba(70,100,140,${0.35 + rnd() * 0.35})`; g.fillRect(x, y, 18, 15); } });
  const cityM = ['#c4d0e2', '#b3c2da', '#d9cdc6'].map((c) => mat(c, 0.6, 0.1, { map: cityTex }));
  for (let x = -60; x < 340;) {
    const w = 4 + rnd() * 8, h = 7 + rnd() * rnd() * 26;
    box(scene, w, h, 6, cityM[Math.floor(rnd() * 3)], x, h / 2, -70 - rnd() * 18, { cast: false });
    x += w + 2 + rnd() * 6;
  }
  // back rows of houses (depth)
  const walls = [m.wallA, m.wallB, m.wallC, m.wallD, m.wallE];
  for (let x = -20; x < 300;) { const w = 6 + rnd() * 4; house(scene, x, -16 - rnd() * 4, w, 6, 3 + Math.round(rnd()) * 3, walls[Math.floor(rnd() * 5)], { roofMat: rnd() > 0.5 ? m.roof : m.roofGrey }); x += w + 2.5 + rnd() * 7; }

  const sway = [];
  // HOME — two-storey house, fence & gate
  const home = house(scene, -2.5, -7, 9, 7, 6, m.wallB, { door: -1.5, aircon: true, roofH: 2.2, balcony: -1 });
  const plate = label('LORICO', { w: 512, h: 160, bg: '#fffaf0', fg: '#5b4a35', font: '800 84px "Bricolage Grotesque Variable"', border: '#8a7a62' });
  mesh(home, new T.PlaneGeometry(0.6, 0.19), mat('#fff', 0.8, 0, { map: plate }), -0.3, 2.0, 3.53, { cast: false });
  box(scene, 4, 1.5, 0.2, m.wallA, -5.5, 0.75, -2.6); box(scene, 3.5, 1.5, 0.2, m.wallA, 2.9, 0.75, -2.6);
  const gateL = new T.Group(); gateL.position.set(-3.3, 0, -2.6); scene.add(gateL);
  const gateR = new T.Group(); gateR.position.set(0.9, 0, -2.6); scene.add(gateR);
  for (let i = 0; i < 7; i++) { box(gateL, 0.04, 1.6, 0.04, m.black, 0.15 + i * 0.3, 0.8, 0); box(gateR, 0.04, 1.6, 0.04, m.black, -0.15 - i * 0.3, 0.8, 0); }
  for (const y of [1.55, 0.15]) { box(gateL, 2.1, 0.06, 0.06, m.black, 1.05, y, 0); box(gateR, 2.1, 0.06, 0.06, m.black, -1.05, y, 0); }
  gateL.rotation.y = -0.95; gateR.rotation.y = 0.95;
  plant(scene, -6.5, -2.2, 1.4); plant(scene, 4, -2.2, 1.2);

  // wooden sign
  const ama = label('AMA ITER  →', { w: 768, h: 192, bg: '#7a4c2a', fg: '#fff3d6', font: '800 92px "Bricolage Grotesque Variable"', radius: 14 });
  box(scene, 0.12, 2.2, 0.12, m.wood, 6, 1.1, -1.6);
  mesh(scene, new T.BoxGeometry(2.2, 0.55, 0.08), [m.wood, m.wood, m.wood, m.wood, mat('#fff', 0.8, 0, { map: ama }), m.wood], 6.2, 1.9, -1.55);

  // green road signs (Philippine style) at each school milestone
  function roadSign(x, name, sub) {
    const H = 360, FONT = '700 124px "Figtree Variable"', SUB = '600 66px "Figtree Variable"';
    const g = document.createElement('canvas').getContext('2d');
    g.font = FONT; const w1 = g.measureText(name).width;
    g.font = SUB; const w2 = g.measureText(sub).width;
    const W = Math.ceil((Math.max(w1, w2) + 150) / 0.86);       // plate grows to fit the full school name
    const tex = label(name, { w: W, h: H, bg: '#178452', fg: '#ffffff', font: FONT, border: '#ffffff', radius: 28, sub, subFont: SUB, subFg: '#d5f0e1' });
    const sh = 1.2, sw = sh * W / H;
    for (const dx of [-sw / 2 + 0.4, sw / 2 - 0.4]) mesh(scene, new T.CylinderGeometry(0.06, 0.06, 4.8, 10), m.pole, x + dx, 2.4, -1.6);
    mesh(scene, new T.BoxGeometry(sw, sh, 0.08), [m.sign, m.sign, m.sign, m.sign, mat('#fff', 0.5, 0, { map: tex }), m.sign], x, 4.35, -1.55);
  }
  roadSign(30, "St. Scholastica's Academy", '2015 – 2019 · ELEMENTARY');
  roadSign(78, 'Divino Amore Academy', '2020 – 2022 · JUNIOR HIGH');
  roadSign(126, 'Asian College of Technology', '2022 – 2023 · SENIOR HIGH');
  roadSign(174, 'Cebu Institute of Technology – University', '2023 – PRESENT · COLLEGE  →');

  // the neighbourhood along the whole route (generated so the trip has something to pass)

  const busy = [[21, 39], [69, 87], [117, 135], [50, 60], [144, 158], [DOOR_X - 18, DOOR_X + 20]];      // store, jeepney lot, campus
  const free = (x0, x1) => !busy.some(([a, b]) => x1 > a && x0 < b);
  let lastTree = 0;
  for (let x = 8; x < DOOR_X - 18;) {
    const w = 5 + rnd() * 1.8;
    if (free(x - 0.5, x + w + 0.5)) {
      house(scene, x + w / 2, -7 - rnd() * 0.6, w, 6, rnd() > 0.45 ? 6 : 3, walls[Math.floor(rnd() * 5)], { door: (rnd() - 0.5) * (w - 2.5), aircon: rnd() > 0.6, balcony: rnd() > 0.45 ? (rnd() > 0.5 ? 1 : -1) : 0, roofMat: rnd() > 0.35 ? m.roof : m.roofGrey });
      box(scene, w - 1.2, 1.3, 0.18, rnd() > 0.5 ? m.wallA : m.wallE, x + w / 2 - 0.6, 0.65, -2.6);
      if (rnd() > 0.55) plant(scene, x + w - 0.4, -2.2, 1 + rnd() * 0.4);
    }
    x += w + 1.2 + rnd() * 2.5;
    if (x - lastTree > 11 && free(x - 2, x + 2)) {
      sway.push(rnd() > 0.5 ? tree(scene, x, -4.2, 0.95 + rnd() * 0.25) : palm(scene, x, -3.4, 6.5 + rnd() * 1.5, (rnd() - 0.5) * 1.6));
      lastTree = x; x += 2.5;
    }
  }
  sway.push(tree(scene, DOOR_X + 16, -4.5, 1.2)); sway.push(palm(scene, DOOR_X + 22, -3.5, 7.8, 0.6));

  // the three schools he went to before CIT-U (stylised façades, not replicas)
  function school(x, wall, trim, style) {
    const g = new T.Group(); g.position.set(x, 0, -9.5); scene.add(g);
    const wm = mat(wall, 0.9, 0, { map: m.stucco }), tm = mat(trim, 0.7);
    box(g, 16, 7, 6, wm, 0, 3.5, 0); box(g, 16.1, 0.8, 6.1, tm, 0, 0.4, 0); box(g, 16.4, 0.35, 6.4, tm, 0, 7.1, 0);
    if (style === 'modern') {
      const curtain = canvasTex(1024, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#bfe3f7'); gr.addColorStop(0.5, '#5e9cc4'); gr.addColorStop(1, '#2b5877'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.3)'; for (const q of [120, 520, 830]) { c.beginPath(); c.moveTo(q, 0); c.lineTo(q + 90, 0); c.lineTo(q - 90, h); c.lineTo(q - 180, h); c.fill(); } c.fillStyle = '#eef3f6'; for (let i = 0; i <= 16; i++) c.fillRect(i * 64 - 3, 0, 6, h); for (let i = 0; i <= 4; i++) c.fillRect(0, i * 128 - 4, w, 8); });
      mesh(g, new T.PlaneGeometry(13, 5), mat('#fff', 0.1, 0.2, { map: curtain, envMapIntensity: 1.6 }), 0, 4.1, 3.02, { cast: false });
      for (const dx of [-7.2, 7.2]) box(g, 1.2, 8.6, 0.8, tm, dx, 4.3, 3);
      box(g, 6, 0.25, 2.2, tm, 0, 2.7, 4);
    } else {
      const arch = canvasTex(256, 384, (c, w, h) => { c.fillStyle = wall; c.fillRect(0, 0, w, h); const a = (r, y, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(w / 2 - r, h - 10); c.lineTo(w / 2 - r, y); c.arc(w / 2, y, r, Math.PI, 0); c.lineTo(w / 2 + r, h - 10); c.fill(); }; a(104, 118, '#fffaf0'); a(84, 118, '#41637d'); c.fillStyle = 'rgba(190,226,247,.55)'; c.beginPath(); c.moveTo(60, 120); c.lineTo(130, 40); c.lineTo(130, 370); c.lineTo(60, 370); c.fill(); c.fillStyle = '#fffaf0'; c.fillRect(w / 2 - 5, 34, 10, h - 44); c.fillRect(44, 190, 168, 9); });
      const am = mat('#fff', 0.6, 0, { map: arch });
      for (const y of [2.1, 5.3]) for (const dx of [-6.6, -4.6, 4.6, 6.6]) mesh(g, new T.PlaneGeometry(1.4, 2.1), am, dx, y, 3.03, { cast: false });
      box(g, 6, 8.4, 6.8, wm, 0, 4.2, 0);
      const gable = new T.Shape(); gable.moveTo(-3.4, 0); gable.lineTo(0, 2.4); gable.lineTo(3.4, 0); gable.lineTo(-3.4, 0);
      mesh(g, new T.ExtrudeGeometry(gable, { depth: 7.4, bevelEnabled: false }), [wm, m.roof], 0, 8.4, -3.7);
      mesh(g, new T.CylinderGeometry(0.8, 0.8, 0.06, 32), m.gold, 0, 7.5, 3.43, { r: [Math.PI / 2, 0, 0], cast: false });
      mesh(g, new T.CylinderGeometry(0.66, 0.66, 0.08, 32), m.glass, 0, 7.5, 3.43, { r: [Math.PI / 2, 0, 0], cast: false });
      for (const dx of [-1.3, 1.3]) mesh(g, new T.PlaneGeometry(1.4, 2.1), am, dx, 5.3, 3.43, { cast: false });
      box(g, 0.14, 1.5, 0.14, m.white, 0, 11.4, 3.5); box(g, 0.8, 0.14, 0.14, m.white, 0, 11.6, 3.5);
    }
    box(g, 2.4, 2.5, 0.2, m.woodDark, 0, 1.25, style === 'modern' ? 3.05 : 3.42);
    for (const dx of [-5.6, 5.6]) { box(g, 7, 1.1, 0.22, wm, dx * 1.05, 0.55, 6.9); box(g, 7.1, 0.12, 0.3, tm, dx * 1.05, 1.14, 6.9); }
    for (const dx of [-2.1, 2.1]) { box(g, 0.5, 2.4, 0.5, wm, dx, 1.2, 6.9); box(g, 0.64, 0.16, 0.64, tm, dx, 2.44, 6.9); }
    for (const dx of [-6.8, -3.6, 3.6, 6.8]) plant(g, dx, 5.6, 1.7);
  }
  school(30, '#f6ead2', '#2f5d9e', 'chapel'); school(78, '#f3d3a4', '#8a1c2b', 'chapel'); school(126, '#e9eef2', '#1f6f78', 'modern');
  for (const [x, dz] of [[20.2, 0], [40, 1], [68, 1], [88, 0], [116.2, 0], [136, 1]]) sway.push(dz ? palm(scene, x, -3.6, 7.4, 0.8) : tree(scene, x, -4.6, 1.15));

  // SARI-SARI store
  const store = new T.Group(); store.position.set(55, 0, -4); scene.add(store);
  box(store, 6, 3.2, 3.4, m.wallC, 0, 1.6, 0);
  const roof = box(store, 6.8, 0.08, 4.2, m.roofGrey, 0, 3.35, 0.3); roof.rotation.x = 0.1;
  const signTex = label('SARI-SARI STORE', { w: 1400, h: 260, bg: '#c0392b', fg: '#ffffff', font: '800 150px "Bricolage Grotesque Variable"', radius: 20 });
  mesh(store, new T.PlaneGeometry(4.6, 0.85), mat('#fff', 0.6, 0, { map: signTex }), 0, 3.95, 1.9, { cast: false });
  const goods = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#3b2b22'; g.fillRect(0, 0, w, h); const cs = ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#e67e22', '#9b59b6', '#ecf0f1']; for (let r = 0; r < 4; r++) for (let c = 0; c < 16; c++) { g.fillStyle = cs[(c + r * 3) % 7]; g.fillRect(14 + c * 63, 20 + r * 122, 48, 96); } g.fillStyle = '#6d6d6d'; for (let i = 0; i <= 16; i++) g.fillRect(i * 64, 0, 6, h); });
  mesh(store, new T.PlaneGeometry(3.8, 1.6), mat('#fff', 0.7, 0, { map: goods }), -0.6, 1.75, 1.71, { cast: false });
  box(store, 4, 0.12, 0.4, m.wood, -0.6, 0.9, 1.85);
  box(store, 1.0, 2.3, 0.06, m.wood, 2.2, 1.15, 1.72);
  box(store, 1.8, 0.07, 0.4, m.wood, 1.6, 0.45, 2.3); for (const dx of [0.85, 2.35]) box(store, 0.07, 0.45, 0.35, m.woodDark, dx, 0.22, 2.3);

  // power poles + sagging wires along the curb
  const poleXs = []; for (let x = 8; x < DOOR_X + 30; x += 19) poleXs.push(x);
  for (const x of poleXs) {
    mesh(scene, new T.CylinderGeometry(0.11, 0.15, 9, 12), m.concreteDark, x, 4.5, 1.55);
    box(scene, 1.8, 0.12, 0.12, m.metal, x, 8.3, 1.55);
    mesh(scene, new T.CylinderGeometry(0.22, 0.22, 0.7, 14), m.steel, x, 6.6, 1.25);
  }
  const wireGeo = (x0, x1, y, z) => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new T.Vector3(x0 + (x1 - x0) * t, y - Math.sin(Math.PI * t) * 0.8, z)); } return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.016, 4, false); };
  for (let i = 0; i < poleXs.length - 1; i++) for (const dz of [-0.6, 0, 0.6]) mesh(scene, wireGeo(poleXs[i], poleXs[i + 1], 8.35, 1.55 + dz * 0.2), m.wire, 0, 0, 0, { receive: false });

  // fiesta bunting between the poles
  {
    const pos = [], col = [], nor = [], uv = [], cs = ['#e8604c', '#f4c542', '#2f8f83', '#3f7fc4', '#ffffff', '#e58fb0'].map((c) => new T.Color(c));
    for (let i = 0; i < poleXs.length - 1; i++) {
      if (i % 3 === 2) continue;
      const x0 = poleXs[i], x1 = poleXs[i + 1], n = 34, z = 1.45, yAt = (t) => 6.1 - Math.sin(Math.PI * t) * 0.85;
      mesh(scene, new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => new T.Vector3(x0 + (x1 - x0) * k / 8, yAt(k / 8), z))), 20, 0.012, 4, false), m.white, 0, 0, 0, { cast: false });
      for (let k = 0; k < n; k++) {
        const x = x0 + (x1 - x0) * (k + 0.5) / n, y = yAt((k + 0.5) / n), c = cs[(k + i) % 6];
        pos.push(x - 0.17, y, z, x + 0.17, y, z, x, y - 0.42, z); for (let q = 0; q < 3; q++) { col.push(c.r, c.g, c.b); nor.push(0, 0.4, 0.92); uv.push(0, 0); }
      }
    }
    const geo = new T.BufferGeometry();
    for (const [name, a, n] of [['position', pos, 3], ['color', col, 3], ['normal', nor, 3], ['uv', uv, 2]]) geo.setAttribute(name, new T.Float32BufferAttribute(a, n));
    mesh(scene, geo, windy(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8 }), 0.06), 0, 0, 0, { receive: false });
  }

  // neighbours out for a morning walk
  const people = [[15, '#e8604c'], [24, '#3f7fc4', '#f4c542'], [36, '#ffffff'], [58, '#2f8f83'], [66, '#e58fb0', '#e8604c'], [82, '#f4c542'], [98, '#ffffff'], [112, '#3f7fc4'], [128, '#e8604c', '#2f8f83'], [150, '#2f8f83'], [168, '#ffffff'], [184, '#e58fb0', '#3f7fc4'], [198, '#f4c542']]
    .map(([x, shirt, umbrella], i) => ({ ...walker(scene, -0.9 + (i % 3) * 0.35, { shirt, umbrella, pants: ['#2f3a55', '#5b4a3a', '#303236'][i % 3], skin: ['#c98d6a', '#b97a55', '#d4a07a'][i % 3] }), x, dir: i % 2 ? 1 : -1, v: 0.95 + rnd() * 0.3 }));

  // leaves drifting on the breeze (kept around the camera by story/stages/street.js)
  const leafN = 70, lp0 = new Float32Array(leafN * 3); for (let i = 0; i < leafN; i++) { lp0[i * 3] = rnd() * 44; lp0[i * 3 + 1] = rnd() * 8; lp0[i * 3 + 2] = -3 + rnd() * 12; }
  const leafGeo = new T.BufferGeometry(); leafGeo.setAttribute('position', new T.BufferAttribute(lp0, 3));
  const leaves = new T.Points(leafGeo, new T.PointsMaterial({ size: 0.13, transparent: true, depthWrite: false, alphaTest: 0.1, map: canvasTex(64, 64, (g) => { g.fillStyle = '#f0c95a'; g.translate(32, 32); g.rotate(0.7); g.beginPath(); g.ellipse(0, 0, 27, 11, 0, 0, 7); g.fill(); }) }));
  leaves.frustumCulled = false; scene.add(leaves);

  // JEEPNEYS — the one Sean rides, plus one parked in a lot
  // bench tops are at y 1.27, the floor at 0.84 → seat height 0.43
  const passenger = (parent, x, z, face, shirt, hair = '#1d140e', skin = '#c98d6a', hands = 'lap') =>
    seatedPerson(parent, x, 1.27, z, { face, shirt, pants: '#2b2f3f', hair, skin, seatH: 0.43, hands, tilt: 0.05 });
  function makeJeep(o = {}) {
    const jeep = new T.Group();
    const body = new T.Group(); jeep.add(body);
    const silver = mat('#eceef1', 0.3, 0.35), chrome = mat('#f4f7fa', 0.12, 0.75), paint = mat(o.paint || MAROON, 0.4, 0.25);
    const dark = mat('#26262b', 0.8), seatM = mat(o.seat || '#6a2a22', 0.55);
    // hand-painted side panel: sunburst, swooshes, stars and a motto
    const c1 = o.paint || MAROON, c2 = o.stripe1 || '#1d4f91';
    const sideArt = mat('#ffffff', 0.32, 0.2, { map: canvasTex(2048, 252, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#d9e0e6'); gr.addColorStop(0.55, '#aab6c0'); gr.addColorStop(1, '#f2f5f7'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const swoosh = (y, t, col, k) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y - 70 * k, w * 0.6, y + 90 * k, w, y - 40 * k); g.lineTo(w, y - 40 * k + t); g.bezierCurveTo(w * 0.6, y + 90 * k + t * 1.5, w * 0.3, y - 70 * k + t * 1.4, 0, y + t); g.fill(); };
      swoosh(150, 90, c1, 1); swoosh(134, 18, GOLD, 1); swoosh(112, 14, c2, 1); swoosh(60, 10, '#e8604c', 0.7);
      g.save(); g.beginPath(); g.rect(0, 0, 420, h); g.clip();
      for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? GOLD : '#e8604c'; g.beginPath(); g.moveTo(190, h); const a = Math.PI + i * Math.PI / 24; g.arc(190, h, 220, a, a + Math.PI / 24); g.fill(); }
      g.fillStyle = c1; g.beginPath(); g.arc(190, h, 92, 0, 7); g.fill(); g.restore();
      const star = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
      star(190, 208, 42, GOLD); for (const [x, y, r] of [[500, 52, 26], [1620, 50, 30], [1720, 66, 20], [1800, 48, 26]]) star(x, y, r, c2);
      g.font = '96px Bungee'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = c2; g.strokeText('AMA ITER', w * 0.54, 128); g.fillStyle = '#fff7df'; g.fillText('AMA ITER', w * 0.54, 128);
      for (let i = 0; i < 9; i++) { g.save(); g.translate(1890 + (i % 3) * 52, 130 + Math.floor(i / 3) * 44); g.rotate(Math.PI / 4); g.fillStyle = [GOLD, '#fff', '#3f7fc4'][i % 3]; g.fillRect(-13, -13, 26, 26); g.restore(); }
      g.fillStyle = GOLD; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9);
    }) });
    box(body, 5.7, 0.12, 2.0, dark, 0, 0.78, 0);
    for (const z of [-1, 1]) {
      box(body, 5.7, 0.72, 0.06, silver, 0, 1.2, z);
      mesh(body, new T.PlaneGeometry(5.7, 0.7), sideArt, 0, 1.2, z * 1.036, { r: [0, z > 0 ? 0 : Math.PI, 0], cast: false });
      for (let i = 0; i < 7; i++) box(body, 0.1, 0.66, 0.07, silver, -2.8 + i * 0.93, 1.88, z);
      box(body, 5.7, 0.06, 0.09, chrome, 0, 1.57, z);
    }
    box(body, 6.0, 0.1, 2.16, paint, 0, 2.25, 0);
    box(body, 6.05, 0.04, 2.2, chrome, 0, 2.19, 0);
    for (const z of [-0.75, 0.75]) box(body, 0.06, 0.72, 0.5, silver, -2.85, 1.2, z);
    for (const z of [-0.45, 0.45]) mesh(body, new T.CylinderGeometry(0.025, 0.025, 1.3, 8), chrome, -2.88, 1.55, z);
    box(body, 0.45, 0.06, 1.0, chrome, -3.05, 0.5, 0);
    box(body, 0.06, 0.72, 2.0, silver, 2.85, 1.2, 0);
    const ws = box(body, 0.05, 0.62, 1.9, mat('#bfe0f7', 0.05, 0.3, { transparent: true, opacity: 0.3 }), 2.95, 1.88, 0, { cast: false, receive: false }); ws.rotation.z = -0.12;
    mesh(body, roundedBox(1.75, 0.95, 1.92, 0.1), silver, 3.75, 1.2, 0);
    box(body, 0.08, 0.55, 1.3, chrome, 4.63, 1.1, 0);
    for (let i = 0; i < 6; i++) box(body, 0.09, 0.03, 1.2, dark, 4.66, 0.92 + i * 0.07, 0, { cast: false });
    for (const z of [-0.72, 0.72]) mesh(body, new T.SphereGeometry(0.12, 16, 12), new T.MeshBasicMaterial({ color: '#fff4c2' }), 4.6, 1.42, z, { cast: false });
    for (const z of [-0.42, 0.42]) { mesh(body, new T.SphereGeometry(0.07, 14, 10), chrome, 4.25, 1.72, z, { s: [1.6, 1, 0.6] }); mesh(body, new T.CylinderGeometry(0.012, 0.012, 0.5, 6), chrome, 4.0, 1.9, z, { r: [0, 0, 1.2] }); }
    box(body, 0.14, 0.18, 2.2, chrome, 4.75, 0.72, 0); box(body, 0.14, 0.14, 2.1, chrome, -3.22, 0.66, 0);
    for (const z of [-0.68, 0.68]) { box(body, 4.6, 0.1, 0.42, seatM, -0.4, 1.22, z); box(body, 4.6, 0.36, 0.06, seatM, -0.4, 1.46, z > 0 ? 0.93 : -0.93); }
    const route = label(o.route || 'BULACAO · CIT-U · COLON', { w: 1400, h: 180, bg: GOLD, fg: '#1b1b2f', font: '104px Bungee', border: '#c0392b', radius: 16 });
    for (const z of [1.06, -1.06]) mesh(body, new T.PlaneGeometry(3.6, 0.46), mat('#fff', 0.5, 0, { map: route }), 0.3, 2.56, z, { cast: false, r: [0, z > 0 ? 0 : Math.PI, 0] });
    box(body, 3.6, 0.46, 0.06, mat(GOLD), 0.3, 2.56, 1.02); box(body, 3.6, 0.46, 0.06, mat(GOLD), 0.3, 2.56, -1.02);
    // hood art, fenders, mirrors, roof rack with cargo, tassels, tail lights
    for (const z of [-1, 1]) {
      box(body, 1.5, 0.16, 0.03, mat(c1, 0.4, 0.2), 3.72, 1.36, z * 0.965); box(body, 1.5, 0.05, 0.035, m.gold, 3.72, 1.22, z * 0.965); box(body, 1.5, 0.07, 0.03, mat(c2, 0.4, 0.2), 3.72, 1.1, z * 0.965);
      for (const wx of [-1.8, 3.4]) mesh(body, new T.TorusGeometry(0.52, 0.08, 10, 24, Math.PI), mat(c1, 0.35, 0.3), wx, 0.46, z * 1.02, { s: [1, 1, 2] });
      box(body, 0.04, 0.3, 0.2, chrome, 2.98, 1.95, z * 1.24); box(body, 0.03, 0.03, 0.3, chrome, 2.95, 1.8, z * 1.1);
      box(body, 0.05, 0.16, 0.16, new T.MeshBasicMaterial({ color: '#ff4a36' }), -2.89, 1.3, z * 0.86, { cast: false });
      box(body, 4.6, 0.04, 0.04, chrome, -0.3, 2.5, z * 0.86);
      for (let i = 0; i < 6; i++) box(body, 0.03, 0.24, 0.03, chrome, -2.55 + i * 0.9, 2.4, z * 0.86);
      const tas = ['#e8604c', '#f4c542', '#2f8f83', '#3f7fc4', '#ffffff'].map((c) => mat(c, 0.8));
      for (let i = 0; i < 29; i++) mesh(body, new T.ConeGeometry(0.045, 0.15, 5), tas[i % 5], -2.8 + i * 0.2, 2.1, z * 1.09, { r: [Math.PI, 0, 0], cast: false });
    }
    mesh(body, roundedBox(0.8, 0.4, 0.6, 0.1), mat('#c9b48a', 0.95), -2, 2.52, 0.1); mesh(body, roundedBox(0.6, 0.34, 0.5, 0.05), mat('#3f7fc4', 0.6), -2.0, 2.48, -0.55);
    mesh(body, new T.CylinderGeometry(0.3, 0.3, 0.2, 20), dark, 2.35, 2.4, 0); mesh(body, new T.CylinderGeometry(0.14, 0.14, 0.21, 16), chrome, 2.35, 2.4, 0);
    const front = label('CIT-U', { w: 700, h: 180, bg: c1, fg: '#ffe08a', font: '120px Bungee', border: GOLD, radius: 16 });
    mesh(body, new T.PlaneGeometry(1.5, 0.38), mat('#fff', 0.5, 0, { map: front }), 3.03, 2.42, 0, { r: [0, Math.PI / 2, 0], cast: false });
    mesh(body, new T.BoxGeometry(0.06, 0.42, 1.56), m.gold, 2.98, 2.42, 0);
    for (const z of [-0.72, 0.72]) mesh(body, new T.TorusGeometry(0.13, 0.03, 8, 24), chrome, 4.63, 1.42, z, { r: [0, Math.PI / 2, 0] });
    const wheels = [];
    for (const wx of [-1.8, 3.4]) for (const z of [-1.02, 1.02]) {
      const wg = new T.Group(); wg.position.set(wx, 0.42, z); jeep.add(wg);
      mesh(wg, new T.CylinderGeometry(0.42, 0.42, 0.28, 28), mat('#161618', 0.85), 0, 0, 0, { r: [Math.PI / 2, 0, 0] });
      mesh(wg, new T.CylinderGeometry(0.24, 0.24, 0.29, 24), chrome, 0, 0, 0, { r: [Math.PI / 2, 0, 0] });
      for (let n = 0; n < 5; n++) box(wg, 0.05, 0.36, 0.3, mat('#3a3a40', 0.5, 0.5), 0, 0, 0, { r: [0, 0, n * Math.PI / 5] });
      wheels.push(wg);
      box(body, 1.1, 0.08, 0.32, dark, wx, 0.92, z * 0.98);
    }
    if (o.passengers !== false) {
      passenger(body, 0.3, -0.62, -Math.PI / 2, '#e9a23b');
      passenger(body, 1.45, -0.62, -Math.PI / 2, '#5b8bd9', '#2a1a10', '#b97a55');
      passenger(body, -0.2, 0.62, Math.PI / 2, '#d9d4c8');
      passenger(body, 2.25, -0.42, 0, '#3a6b4a', '#111', '#a86b48', 'wheel');   // driver
      box(body, 0.42, 0.1, 0.46, seatM, 2.3, 1.22, -0.42);   // driver's seat
      const wheel = mesh(body, new T.TorusGeometry(0.16, 0.018, 8, 24), dark, 2.68, 1.74, -0.42);   // steering wheel, top tipped toward the driver
      wheel.rotation.order = 'ZYX'; wheel.rotation.set(0, Math.PI / 2, 0.45);
      mesh(body, new T.CylinderGeometry(0.02, 0.02, 0.4, 8), dark, 2.77, 1.56, -0.42, { r: [0, 0, 0.45] });   // column
    }
    mergeStatic(body, [], 1e6); wheels.forEach((w) => mergeStatic(w, [], 1e6));
    return { group: jeep, body, wheels };
  }
  const jeep = makeJeep(); jeep.group.position.set(-40, 0, 4.2); scene.add(jeep.group);
  const parked = makeJeep({ paint: '#1d4f91', stripe1: '#8a1c2b', route: 'MANDAUE · CARBON', passengers: false });
  parked.group.position.set(151, 0, -5.2); scene.add(parked.group);
  const puffs = []; const pTex = glowTexture('rgba(220,220,220,.8)', 'rgba(220,220,220,0)');
  for (let i = 0; i < 5; i++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: pTex, transparent: true, depthWrite: false })); sp.position.set(-40, 0.5, 5); scene.add(sp); puffs.push(sp); }
  box(scene, 9, 0.05, 4.4, m.concrete, 151, 0.025, -5, { cast: false });

  // CIT-U
  const cit = new T.Group(); cit.position.set(DOOR_X, 0, -3.3); scene.add(cit);
  const citWall = mat('#fbf3e2', 0.85, 0, { map: m.stucco });
  // the façade is built around a real opening (2.2 m wide, 2.65 m tall) with a lit hall behind it
  for (const s of [-1, 1]) { box(cit, 11.9, 11, 9, citWall, s * 7.05, 5.5, -4.5); box(cit, 12, 1.3, 9.2, m.maroon, s * 7.15, 0.65, -4.5); }
  box(cit, 2.2, 8.35, 9, citWall, 0, 6.825, -4.5);
  box(cit, 2.2, 0.14, 4, m.concrete, 0, 0.07, -2, { cast: false });
  box(cit, 26.6, 0.7, 9.4, m.maroon, 0, 11.2, -4.5); box(cit, 26.6, 0.12, 9.42, m.gold, 0, 10.82, -4.5);
  const citSign = label('CEBU INSTITUTE OF TECHNOLOGY – UNIVERSITY', { w: 2048, h: 180, bg: MAROON, fg: '#ffe08a', font: '800 104px "Bricolage Grotesque Variable"', radius: 10 });
  mesh(cit, new T.PlaneGeometry(17, 1.5), mat('#fff', 0.6, 0, { map: citSign }), 0, 9.6, 0.02, { cast: false });
  for (const y of [3.1, 6.3]) for (let k = -5; k <= 5; k++) { const x = k * 2.3; if (Math.abs(x) < 4.6) continue; windowPane(cit, x, y, 0.02, 1.5, 1.6); }
  // portico + columns + emblem
  box(cit, 9, 0.45, 3.2, m.maroon, 0, 5.0, 1.4); box(cit, 9.05, 0.08, 3.25, m.gold, 0, 4.76, 1.4);
  for (const x of [-4, -2.4, 2.4, 4]) mesh(cit, new T.CylinderGeometry(0.24, 0.27, 4.8, 20), mat('#e8e2d6', 0.5), x, 2.4, 2.75);
  const emblem = canvasTex(512, 512, (g) => { g.fillStyle = '#d4a226'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.fillStyle = MAROON; g.beginPath(); g.arc(256, 256, 205, 0, 7); g.fill(); g.fillStyle = '#ffe08a'; g.font = '800 120px "Bricolage Grotesque Variable"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CIT-U', 256, 262); });
  mesh(cit, new T.CircleGeometry(0.75, 40), mat('#fff', 0.4, 0.2, { map: emblem }), 0, 4.0, 0.05, { cast: false });
  // doorway: warm interior + two glass doors on hinges
  for (const s of [-1, 1]) box(cit, 0.14, 2.8, 0.24, m.dark, s * 1.17, 1.4, 0.02);
  box(cit, 2.48, 0.14, 0.24, m.dark, 0, 2.72, 0.02);
  const interior = mesh(cit, new T.PlaneGeometry(2.2, 2.6), new T.MeshBasicMaterial({ color: '#ffe3a3', toneMapped: false }), 0, 1.4, -3.6, { cast: false });
  const doorMat = new T.MeshStandardMaterial({ color: '#cfe6ff', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.55 });
  const hingeL = new T.Group(); hingeL.position.set(-1.1, 0, 0.12); cit.add(hingeL);
  const hingeR = new T.Group(); hingeR.position.set(1.1, 0, 0.12); cit.add(hingeR);
  box(hingeL, 1.1, 2.55, 0.04, doorMat, 0.55, 1.33, 0, { cast: false }); box(hingeL, 0.04, 0.7, 0.06, m.steel, 0.95, 1.2, 0.05);
  box(hingeR, 1.1, 2.55, 0.04, doorMat, -0.55, 1.33, 0, { cast: false }); box(hingeR, 0.04, 0.7, 0.06, m.steel, -0.95, 1.2, 0.05);
  for (const [hg, sx] of [[hingeL, 0.55], [hingeR, -0.55]]) { box(hg, 1.1, 0.06, 0.06, m.dark, sx, 2.6, 0); box(hg, 1.1, 0.06, 0.06, m.dark, sx, 0.06, 0); }
  const doorLight = new T.PointLight('#ffd98a', 0, 9, 2); doorLight.position.set(0, 1.6, 0.8); cit.add(doorLight);
  const spillTex = glowTexture('rgba(255,230,160,.9)', 'rgba(255,220,140,0)');
  const spill = mesh(cit, new T.PlaneGeometry(5, 4), new T.MeshBasicMaterial({ map: spillTex, transparent: true, opacity: 0, depthWrite: false }), 0, 0.08, 2.2, { r: [-Math.PI / 2, 0, 0], cast: false });
  for (const [x, w] of [[0, 3.2], [0, 3.8]]) box(cit, w, 0.12, 0.5, m.concrete, x, w === 3.2 ? 0.18 : 0.06, w === 3.2 ? 0.45 : 0.85);
  for (const x of [-5.5, 5.5]) plant(cit, x, 1.2, 1.6);
  // flag
  mesh(cit, new T.CylinderGeometry(0.05, 0.06, 13, 10), m.steel, -15, 6.5, 2);
  const flagGeo = new T.PlaneGeometry(2.4, 1.4, 24, 8);
  const flagTex = canvasTex(256, 128, (g) => { g.fillStyle = MAROON; g.fillRect(0, 0, 256, 64); g.fillStyle = GOLD; g.fillRect(0, 64, 256, 64); });
  const flag = mesh(cit, flagGeo, mat('#fff', 0.8, 0, { map: flagTex, side: T.DoubleSide }), -13.8, 12.2, 2);

  // birds (the sky shader draws the clouds)
  const birds = [];
  const birdM = new T.MeshBasicMaterial({ color: '#2b2d42', side: T.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const b = new T.Group(); scene.add(b);
    const wing = new T.PlaneGeometry(0.5, 0.12);
    const l = new T.Mesh(wing, birdM), r = new T.Mesh(wing, birdM); l.position.x = -0.25; r.position.x = 0.25;
    const lp = new T.Group(), rp = new T.Group(); lp.add(l); rp.add(r); b.add(lp, rp);
    birds.push({ g: b, lp, rp, off: rnd() * 100, y: 14 + rnd() * 8, z: -20 - rnd() * 20 });
  }

  mergeStatic(scene, [sky, jeep.group, parked.group, home.userData.door, hingeL, hingeR, flag, interior, ...sway, ...birds.map((b) => b.g), ...people.map((p) => p.g)]);
  return { scene, sky, people, leaves, sun, sunDisc, hemi, fog: scene.fog, hingeL, hingeR, doorLight, spill, interior, sway, flag, flagGeo, jeep, parked, puffs, birds, homeDoor: home.userData.door, DOOR_X, PATH_Z, DOOR_Z: -3.3, LANE_Z: 4.2 };
}
