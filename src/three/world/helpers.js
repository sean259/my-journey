/* ==========================================================
   WORLD HELPERS — geometry/material/texture shortcuts and shared
   props (trees, palms, plants, windows, houses) used by every scene.
   Units are metres.
   ========================================================== */
import * as T from 'three';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const MAROON = '#8a1c2b', GOLD = '#f4c542';

let seed = 7;
// seeded so the world is identical on every load (shared by every builder, so build order matters)
export const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

/* ---------------- helpers ---------------- */
export const mat = (color, roughness = 0.8, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export function mesh(parent, geo, m, x = 0, y = 0, z = 0, o = {}) {
  const me = new T.Mesh(geo, m);
  me.position.set(x, y, z);
  if (o.r) me.rotation.set(...o.r);
  if (o.s) me.scale.set(...o.s);
  me.castShadow = o.cast !== false;
  me.receiveShadow = o.receive !== false;
  parent.add(me);
  return me;
}
export const box = (p, w, h, d, m, x, y, z, o) => mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z, o);
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export function roundedBox(w, h, d, r) {
  const s = new T.Shape(), x = -w / 2 + r, y = -h / 2 + r, iw = w - 2 * r, ih = h - 2 * r, c = Math.min(iw, ih) * 0.2;
  s.moveTo(x + c, y); s.lineTo(x + iw - c, y); s.quadraticCurveTo(x + iw, y, x + iw, y + c);
  s.lineTo(x + iw, y + ih - c); s.quadraticCurveTo(x + iw, y + ih, x + iw - c, y + ih);
  s.lineTo(x + c, y + ih); s.quadraticCurveTo(x, y + ih, x, y + ih - c); s.lineTo(x, y + c); s.quadraticCurveTo(x, y, x + c, y);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, curveSegments: 8 });
  g.center();
  return g;
}
export function label(text, { w = 1024, h = 256, bg = '#fff', fg = '#000', font = '800 120px "Bricolage Grotesque Variable"', border, radius = 24, sub, subFont = '600 56px "Figtree Variable"', subFg } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg;
    g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, h, radius) : g.rect(0, 0, w, h); g.fill();
    if (border) { g.strokeStyle = border; g.lineWidth = 12; g.beginPath(); g.roundRect ? g.roundRect(14, 14, w - 28, h - 28, radius * 0.6) : g.rect(14, 14, w - 28, h - 28); g.stroke(); }
    const fit = (str, f0) => {                   // shrink the font until the text fits inside the plate
      let size = +(/(\d+)px/.exec(f0) || [0, 100])[1];
      g.font = f0;
      while (g.measureText(str).width > w * 0.86 && size > 10) { size -= 2; g.font = f0.replace(/\d+px/, size + 'px'); }
    };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = fg; fit(text, font);
    g.fillText(text, w / 2, sub ? h * 0.38 : h / 2);
    if (sub) { fit(sub, subFont); g.fillStyle = subFg || fg; g.fillText(sub, w / 2, h * 0.74); }
  });
}
export function wobble(geo, amt) {                       // organic lumps for foliage
  const p = geo.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1 + (Math.sin(v.x * 7.1 + v.y * 3.3) * 0.5 + Math.sin(v.z * 5.7 - v.y * 4.1) * 0.5) * amt;
    v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
export function glowTexture(inner = 'rgba(255,248,220,1)', outer = 'rgba(255,200,120,0)') {
  return canvasTex(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, inner); gr.addColorStop(0.25, 'rgba(255,226,150,.6)'); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
}
// gradient sky with a sun glow and drifting procedural clouds
export function skyDome(radius) {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new T.Color('#2d3368') }, mid: { value: new T.Color('#f2a07e') }, bottom: { value: new T.Color('#ffd9a6') },
      cloud: { value: new T.Color('#ffd9c0') }, sunCol: { value: new T.Color('#ffb27a') }, sunDir: { value: new T.Vector3(0.35, 0.15, -0.9) }, time: { value: 0 }
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform vec3 top, mid, bottom, cloud, sunCol, sunDir; uniform float time; varying vec3 vP;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * ns(p); p = p * 2.07 + 3.1; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vP); float h = d.y;
        vec3 c = h > 0.06 ? mix(mid, top, smoothstep(0.06, 0.55, h)) : mix(bottom, mid, smoothstep(-0.05, 0.06, h));
        float s = max(0.0, dot(d, normalize(sunDir)));
        c += sunCol * (pow(s, 8.0) * 0.16 + pow(s, 80.0) * 0.45);
        if (h > 0.0) {
          vec2 q = d.xz / (h + 0.16) * 1.5 + vec2(time * 0.012, 0.0);
          float n = fbm(q), lit = clamp((n - fbm(q + vec2(0.12, -0.1))) * 2.5 + 0.7, 0.35, 1.15);
          c = mix(c, cloud * lit, smoothstep(0.54, 0.78, n) * smoothstep(0.02, 0.2, h) * 0.9);
        }
        gl_FragColor = vec4(c, 1.0);
      }`
  });
  return new T.Mesh(new T.SphereGeometry(radius, 32, 16), m);
}

/* ---------------- wind + foliage ----------------
   Leaves are small textured cards whose normals point away from the crown's
   centre, so a tree shades like one soft volume. A shared clock moves them. */
export const wind = { value: 0 };
export function windy(m, amt = 0.05) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind; sh.uniforms.uAmt = { value: amt };
    sh.vertexShader = 'uniform float uWind, uAmt;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = position.x * 1.7 + position.y * 2.3 + position.z * 1.1; transformed += vec3(sin(uWind * 1.9 + ph), sin(uWind * 2.7 + ph * 1.3) * 0.6, cos(uWind * 1.6 + ph)) * uAmt; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;');
  };
  return m;
}
let _leaf = null;
function leafMaterial() {
  if (_leaf) return _leaf;
  const tex = canvasTex(256, 256, (g) => {
    for (let i = 0; i < 34; i++) {
      const a = rnd() * 7, r = 12 + rnd() * 84, len = 26 + rnd() * 20;
      g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(a + (rnd() - 0.5) * 1.6);
      const v = 185 + Math.floor(rnd() * 70); g.fillStyle = `rgb(${v},${v},${v - 18})`;
      g.beginPath(); g.moveTo(-len * 0.6, 0); g.quadraticCurveTo(0, -len * 0.42, len * 0.6, 0); g.quadraticCurveTo(0, len * 0.42, -len * 0.6, 0); g.fill();
      g.restore();
    }
  });
  _leaf = windy(new T.MeshStandardMaterial({ map: tex, alphaTest: 0.45, vertexColors: true, side: T.DoubleSide, roughness: 0.85 }), 0.03);
  return _leaf;
}
// blobs: [x, y, z, radius]; n cards per blob, each `size` metres wide
export function foliage(parent, blobs, n, size, dark = '#2c6231', light = '#94c455') {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const c0 = new T.Color(dark), c1 = new T.Color(light), c = new T.Color(), mid = new T.Vector3();
  let lo = Infinity, hi = -Infinity;
  for (const [x, y, z, r] of blobs) { mid.add(new T.Vector3(x, y, z)); lo = Math.min(lo, y - r); hi = Math.max(hi, y + r); }
  mid.divideScalar(blobs.length);
  const d = new T.Vector3(), p = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), nn = new T.Vector3();
  for (const [bx, by, bz, r] of blobs) for (let i = 0; i < n; i++) {
    const cy = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + rnd() * 0.5, q = Math.sqrt(1 - cy * cy);
    d.set(Math.cos(a) * q, cy, Math.sin(a) * q);
    p.set(bx, by, bz).addScaledVector(d, r * (0.82 + rnd() * 0.3));
    nn.copy(p).sub(mid).normalize().multiplyScalar(0.6).addScaledVector(d, 0.6); nn.y += 0.15; nn.normalize();
    u.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(d).normalize(); v.copy(d).addScaledVector(nn, rnd() * 0.6).normalize().cross(u).normalize();
    const s = size * (0.7 + rnd() * 0.6) / 2, k = pos.length / 3;
    c.copy(c0).lerp(c1, Math.min(1, Math.max(0, (p.y - lo) / (hi - lo) * 0.85 + (rnd() - 0.5) * 0.35)));
    for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(p.x + (u.x * e + v.x * f) * s, p.y + (u.y * e + v.y * f) * s, p.z + (u.z * e + v.z * f) * s);
      nor.push(nn.x, nn.y, nn.z); uv.push((e + 1) / 2, (f + 1) / 2); col.push(c.r, c.g, c.b);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const core = matOnce(dark, 1);                                          // dark heart so the crown isn't see-through
  for (const [x, y, z, r] of blobs) mesh(parent, new T.SphereGeometry(r * 0.7, 12, 8), core, x, y, z, { cast: false, receive: false });
  return mesh(parent, geo, leafMaterial(), 0, 0, 0, { receive: false });
}

/* ---------------- static batching ----------------
   Bakes every still mesh under `root` into one mesh per material (and per
   `cell` metres along x, so off-screen chunks are culled). Groups in `skip`
   keep moving on their own. */
export function mergeStatic(root, skip = [], cell = 40) {
  const no = new Set(skip), found = [];
  (function walk(o) { for (const c of o.children) { if (no.has(c)) continue; if (c.isMesh && !c.isInstancedMesh) found.push(c); walk(c); } })(root);
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(), M4 = new T.Matrix4(), v = new T.Vector3(), buckets = new Map();
  for (const o of found) {
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (o.children.length || mats.some((q) => q.transparent || q.isShaderMaterial || q.vertexColors)) continue;
    M4.multiplyMatrices(inv, o.matrixWorld); v.setFromMatrixPosition(M4);
    const flat = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const parts = mats.length > 1 ? flat.groups : [{ start: 0, count: flat.attributes.position.count, materialIndex: 0 }];
    for (const g of parts) {
      const geo = new T.BufferGeometry();
      for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2]]) geo.setAttribute(name, new T.BufferAttribute(flat.attributes[name].array.slice(g.start * n, (g.start + g.count) * n), n));
      geo.applyMatrix4(M4);
      const m = mats[g.materialIndex], key = `${m.uuid}|${o.castShadow}|${o.receiveShadow}|${Math.floor(v.x / cell)}`;
      if (!buckets.has(key)) buckets.set(key, { m, o, geos: [] });
      buckets.get(key).geos.push(geo);
    }
    o.removeFromParent();
  }
  for (const { m, o, geos } of buckets.values()) mesh(root, geos.length > 1 ? mergeBufferGeometries(geos) : geos[0], m, 0, 0, 0, { cast: o.castShadow, receive: o.receiveShadow });
}

/* ---------------- shared props ---------------- */
const M = {};
export function materials() {
  if (M.ready) return M;
  // painted concrete: fine speckle, rain streaks and a little grime near the ground
  const stucco = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '70,55,40' : '255,255,255'},${rnd() * 0.09})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
    for (let i = 0; i < 26; i++) { const x = rnd() * w, l = 60 + rnd() * 220, gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(80,65,50,.12)'); gr.addColorStop(1, 'rgba(80,65,50,0)'); g.fillStyle = gr; g.fillRect(x, 0, 2 + rnd() * 9, l); }
    const gr = g.createLinearGradient(0, h * 0.7, 0, h); gr.addColorStop(0, 'rgba(90,70,50,0)'); gr.addColorStop(1, 'rgba(90,70,50,.26)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const corrugated = canvasTex(64, 256, (g, w, h) => {
    for (let y = 0; y < h; y++) { const v = 200 + Math.round(Math.sin(y / h * Math.PI * 16) * 45); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 1); }
  }, [1, 0.6]);
  // window glass: sky reflection over half-drawn curtains
  const pane = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w * 0.4, h); gr.addColorStop(0, '#d5ecfb'); gr.addColorStop(0.45, '#7fa9c6'); gr.addColorStop(1, '#33506a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (const x0 of [0, w - 62]) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? 'rgba(255,246,230,.62)' : 'rgba(236,220,196,.62)'; g.fillRect(x0 + i * 10.4, 0, 10.4, h); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(70, 0); g.lineTo(120, 0); g.lineTo(50, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#f7f7f2'; g.fillRect(w / 2 - 5, 0, 10, h); g.fillRect(0, h * 0.34, w, 8);
  });
  Object.assign(M, {
    ready: true,
    concrete: mat('#cfc8bc', 0.95), concreteDark: mat('#a59e92', 0.95), wallA: mat('#f3e3c3', 0.9, 0, { map: stucco }), wallB: mat('#f4c46e', 0.9, 0, { map: stucco }),
    wallC: mat('#8fcfb6', 0.9, 0, { map: stucco }), wallD: mat('#ef9f86', 0.9, 0, { map: stucco }), wallE: mat('#8fbbe0', 0.9, 0, { map: stucco }), roof: mat('#c2452f', 0.6, 0.1, { map: corrugated }), roofGrey: mat('#a9b4ba', 0.45, 0.35, { map: corrugated }), dado: mat('#a8553f', 0.9, 0, { map: stucco }), stucco,
    glass: mat('#ffffff', 0.12, 0.1, { map: pane, envMapIntensity: 1.6 }), frame: mat('#f7f7f2', 0.6), wood: mat('#7a4c2a', 0.7), woodDark: mat('#4f301a', 0.8),
    trunk: mat('#6b4428', 0.95), leafA: mat('#3f7d3c', 0.9), leafB: mat('#5b9a48', 0.9), leafC: mat('#7fb85e', 0.9), frond: windy(new T.MeshStandardMaterial({ color: '#6fae4a', roughness: 0.8, side: T.DoubleSide, alphaTest: 0.4, map: canvasTex(512, 128, (g, w, h) => {
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
      for (let x = 6; x < w - 8; x += 13) for (const d of [-1, 1]) { const l = (h / 2 - 4) * Math.sin(Math.PI * Math.min(1, 0.18 + x / w * 0.82)) + 4; g.fillStyle = `hsl(80,20%,${80 + rnd() * 18}%)`; g.beginPath(); g.moveTo(x - 5, h / 2); g.lineTo(x + 28, h / 2 + d * l); g.lineTo(x + 6, h / 2); g.fill(); }
    }) }), 0.04),
    metal: mat('#5c6167', 0.5, 0.6), steel: mat('#9aa0a6', 0.35, 0.8), dark: mat('#1e1f24', 0.6), black: mat('#111', 0.5),
    maroon: mat(MAROON, 0.65), gold: mat(GOLD, 0.35, 0.5), white: mat('#ffffff', 0.6), pot: mat('#b5643c', 0.85), red: mat('#c0392b', 0.6),
    sign: mat('#178452', 0.5), pole: mat('#8d9399', 0.6, 0.4), wire: mat('#1d1e22', 0.8)
  });
  return M;
}

export function tree(parent, x, z, s = 1) {
  const m = materials();
  const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
  mesh(g, new T.CylinderGeometry(0.16 * s, 0.26 * s, 3.2 * s, 10), m.trunk, 0, 1.6 * s, 0);
  mesh(g, new T.CylinderGeometry(0.07 * s, 0.12 * s, 1.6 * s, 8), m.trunk, -0.5 * s, 3 * s, 0.1, { r: [0, 0, 0.7] });
  const crown = new T.Group(); crown.position.y = 3.4 * s; g.add(crown);
  const blobs = [];
  for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI * 2, k = i === 6 ? 0 : 1; blobs.push([Math.cos(a) * 1.25 * s * k, (i === 6 ? 1.5 : 0.3 + rnd() * 0.8) * s, Math.sin(a) * 1.05 * s * k, (0.85 + rnd() * 0.45) * s]); }
  const v = rnd();                                                        // some greener, some sun-bleached
  foliage(crown, blobs, 125, 0.8 * s, v > 0.5 ? '#3d7a38' : '#4c7d33', v > 0.5 ? '#9ccb58' : '#bccf58');
  return crown;
}

function leafGeometry(len, width) {
  const geo = new T.PlaneGeometry(len, width, 12, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + len / 2, y = p.getY(i);
    const t = x / len;
    p.setXYZ(i, x, -0.55 * t * t * len * 0.5, y * (1 - t * 0.35));
  }
  geo.computeVertexNormals();
  const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);   // lit from above on both sides
  return geo;
}
export function palm(parent, x, z, h = 7, lean = 0.6) {
  const m = materials();
  const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
  const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new T.Vector3(lean * t * t, h * t, 0)); }
  const curve = new T.CatmullRomCurve3(pts);
  mesh(g, new T.TubeGeometry(curve, 24, 0.17, 10, false), m.trunk);
  const top = pts[8];
  const crown = new T.Group(); crown.position.copy(top); g.add(crown);
  const leaf = leafGeometry(3.4, 1.15);
  for (let i = 0; i < 10; i++) {
    const f = mesh(crown, leaf, m.frond, 0, 0, 0, { r: [((i % 2) - 0.5) * 0.4, (i / 10) * Math.PI * 2, 0.35 + rnd() * 0.3] });
    f.castShadow = true;
  }
  for (let i = 0; i < 4; i++) mesh(crown, new T.SphereGeometry(0.15, 12, 10), m.trunk, Math.cos(i) * 0.18, -0.25, Math.sin(i) * 0.18);
  return crown;
}

export function plant(parent, x, z, s = 1, y0 = 0) {
  const m = materials();
  mesh(parent, new T.CylinderGeometry(0.22 * s, 0.16 * s, 0.4 * s, 16), m.pot, x, y0 + 0.2 * s, z);
  const g = new T.Group(); g.position.set(x, y0, z); parent.add(g);
  const blobs = []; for (let i = 0; i < 4; i++) blobs.push([(rnd() - 0.5) * 0.3 * s, (0.52 + rnd() * 0.28) * s, (rnd() - 0.5) * 0.3 * s, 0.2 * s]);
  foliage(g, blobs, 34, 0.2 * s);
}

export function windowPane(parent, x, y, z, w, h, opts = {}) {
  const m = materials();
  box(parent, w + 0.12, h + 0.12, 0.08, opts.frameMat || m.frame, x, y, z);
  box(parent, w, h, 0.1, m.glass, x, y, z + 0.01, { cast: false, receive: false });
  if (opts.bars) for (let i = 1; i < 5; i++) box(parent, 0.025, h, 0.03, m.black, x - w / 2 + (w / 5) * i, y, z + 0.08);
  box(parent, w + 0.24, 0.06, 0.18, m.concreteDark, x, y - h / 2 - 0.08, z + 0.06);
}

export function house(parent, x, z, w, d, h, wall, opts = {}) {
  const m = materials();
  const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
  box(g, w, h, d, wall, 0, h / 2, 0);
  const shape = new T.Shape(); shape.moveTo(-w / 2 - 0.4, 0); shape.lineTo(0, opts.roofH || 1.8); shape.lineTo(w / 2 + 0.4, 0); shape.lineTo(-w / 2 - 0.4, 0);
  const roof = mesh(g, new T.ExtrudeGeometry(shape, { depth: d + 0.6, bevelEnabled: false }), [wall, opts.roofMat || m.roof], 0, h, -d / 2 - 0.3);
  roof.castShadow = true;
  box(g, w + 0.04, 0.55, d + 0.04, m.dado, 0, 0.275, 0);
  box(g, w + 0.9, 0.14, 0.12, m.frame, 0, h, d / 2 + 0.32);                 // eaves board
  const floors = Math.max(1, Math.round(h / 3));
  if (floors > 1) box(g, w + 0.1, 0.16, d + 0.1, m.frame, 0, 3.05, 0);     // floor line
  if (floors > 1 && opts.balcony) {
    const bw = Math.min(3, w * 0.5), bx = opts.balcony * (w / 2 - bw / 2 - 0.3), bz = d / 2 + 0.55;
    box(g, bw, 0.12, 1.1, m.frame, bx, 3.1, bz);
    for (let i = 0; i <= 10; i++) box(g, 0.035, 0.75, 0.035, m.black, bx - bw / 2 + 0.05 + (bw - 0.1) * i / 10, 3.52, bz + 0.5);
    box(g, bw, 0.06, 0.07, m.black, bx, 3.92, bz + 0.5);
    ['#e8604c', '#ffffff', '#3f7fc4', '#f4c542', '#e9e3d6'].forEach((c, i) => mesh(g, geoOnce('cloth' + i % 2, () => new T.PlaneGeometry(0.36, 0.55 + (i % 2) * 0.18)), matOnce(c, 0.95), bx - bw / 2 + 0.4 + i * (bw - 0.8) / 4, 4.5, bz + 0.3).material.side = T.DoubleSide);
    box(g, bw, 0.015, 0.015, m.black, bx, 4.82, bz + 0.3);
  }
  for (let f = 0; f < floors; f++) {
    const y = 1.6 + f * 3;
    for (let k = 0; k < Math.floor(w / 2.4); k++) {
      const wx = -w / 2 + 1.4 + k * 2.4;
      if (f === 0 && opts.door && Math.abs(wx - opts.door) < 1.2) continue;
      windowPane(g, wx, y, d / 2 + 0.02, 1.2, 1.1, { bars: f === 0 });
    }
  }
  if (opts.door != null) {
    box(g, 1.2, 2.25, 0.02, mat('#1a120c', 0.9), opts.door, 1.12, d / 2 + 0.006, { cast: false });
    const hinge = new T.Group(); hinge.position.set(opts.door - 0.575, 0, d / 2 + 0.06); g.add(hinge);
    box(hinge, 1.15, 2.2, 0.08, m.wood, 0.575, 1.1, 0);
    mesh(hinge, new T.SphereGeometry(0.04, 10, 8), m.gold, 0.975, 1.05, 0.07);
    const aw = box(g, 1.9, 0.06, 1.0, m.roofGrey, opts.door, 2.62, d / 2 + 0.5); aw.rotation.x = 0.22;   // awning
    g.userData.door = hinge;
  }
  if (opts.aircon) { box(g, 0.8, 0.5, 0.45, m.white, w / 2 - 1.2, 3.55, d / 2 + 0.25); for (let i = 0; i < 5; i++) box(g, 0.6, 0.02, 0.01, m.metal, w / 2 - 1.2, 3.4 + i * 0.07, d / 2 + 0.48, { cast: false }); }
  return g;
}

/* ---------------- seated side characters ----------------
   A jointed figure sitting on a seat whose top is at the group origin,
   facing +X. Limbs run joint-to-joint so nothing floats or detaches.
   seatH = seat top above the floor (feet land on it).
   hands: 'desk' (forearms resting on a desk top `deskY` above the seat),
   'lap', or 'wheel' (reaching forward to a steering wheel). */
const _geo = new Map(), _mat = new Map();
const geoOnce = (key, make) => _geo.get(key) || (_geo.set(key, make()), _geo.get(key));
const matOnce = (color, rough = 0.8) => { const k = color + rough; return _mat.get(k) || (_mat.set(k, mat(color, rough)), _mat.get(k)); };
const _up = new T.Vector3(0, 1, 0);
function limb(parent, a, b, r, m) {
  const d = new T.Vector3().subVectors(b, a), len = d.length();
  const g = geoOnce(`cap${r}:${len.toFixed(3)}`, () => new T.CapsuleGeometry(r, len, 4, 10));
  const me = mesh(parent, g, m, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  me.quaternion.setFromUnitVectors(_up, d.normalize());
  return me;
}
export function seatedPerson(parent, x, y, z, o = {}) {
  const { face = 0, shirt = '#dde1e6', pants = '#303236', hair = '#1d140e', skin = '#c98d6a', seatH = 0.46, hands = 'lap', deskY = 0.32, tilt = 0, lanyard = false } = o;
  const p = new T.Group(); p.position.set(x, y, z); p.rotation.y = face; parent.add(p);
  const sm = matOnce(shirt, 0.85), pm = matOnce(pants, 0.8), km = matOnce(skin, 0.6), hm = matOnce(hair, 0.9), shoe = matOnce('#17171a', 0.4);
  const V = (a, b, c) => new T.Vector3(a, b, c);

  // hips + legs
  mesh(p, geoOnce('pelvis', () => new T.SphereGeometry(0.14, 16, 10)), pm, 0.03, 0.08, 0, { s: [0.85, 0.6, 1.1] });
  const footY = -seatH + 0.05;
  for (const s of [1, -1]) {
    const hip = V(0.02, 0.07, s * 0.085), knee = V(0.42, 0.07, s * 0.09), ankle = V(0.45, footY + 0.03, s * 0.095);
    limb(p, hip, knee, 0.064, pm);
    limb(p, knee, ankle, 0.052, pm);
    mesh(p, geoOnce('shoe', () => new T.BoxGeometry(0.22, 0.07, 0.09)), shoe, ankle.x + 0.06, footY - 0.015, ankle.z);
  }
  // torso, collar, neck, head
  mesh(p, geoOnce('torso', () => new T.CapsuleGeometry(0.14, 0.24, 6, 16)), sm, 0, 0.37, 0, { s: [0.72, 1, 1.06] });
  mesh(p, geoOnce('collar', () => new T.TorusGeometry(0.055, 0.016, 6, 16)), sm, 0, 0.62, 0, { r: [Math.PI / 2, 0, 0] });
  if (lanyard) {
    const lm = matOnce('#8a1c2b', 0.7);
    for (const s of [1, -1]) limb(p, V(0.02, 0.62, s * 0.05), V(0.1, 0.42, s * 0.01), 0.006, lm);
    mesh(p, geoOnce('idcard', () => new T.BoxGeometry(0.006, 0.075, 0.055)), matOnce('#ffffff', 0.5), 0.108, 0.38, 0);
  }
  mesh(p, geoOnce('neck', () => new T.CylinderGeometry(0.04, 0.047, 0.1, 12)), km, 0, 0.67, 0);
  const head = new T.Group(); head.position.set(0, 0.7, 0); head.rotation.z = -tilt; p.add(head);   // pivots at the neck
  mesh(head, geoOnce('head', () => new T.SphereGeometry(0.1, 20, 14)), km, 0.01, 0.11, 0, { s: [1, 1.12, 0.92] });
  mesh(head, geoOnce('hair', () => new T.SphereGeometry(0.107, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), hm, -0.008, 0.13, 0, { s: [1, 1.05, 0.95] });
  mesh(head, geoOnce('fringe', () => new T.SphereGeometry(0.09, 14, 10)), hm, -0.035, 0.1, 0, { s: [0.8, 1.05, 1.02] });
  // arms: shoulder → elbow → hand
  for (const s of [1, -1]) {
    const sh = V(0, 0.56, s * 0.16);
    const [el, hd] = hands === 'desk' ? [V(0.16, deskY + 0.05, s * 0.2), V(0.44, deskY + 0.03, s * 0.11)]
      : hands === 'wheel' ? [V(0.18, 0.36, s * 0.2), V(0.4, 0.46, s * 0.13)]
        : [V(0.08, 0.3, s * 0.19), V(0.3, 0.17, s * 0.1)];
    mesh(p, geoOnce('shoulder', () => new T.SphereGeometry(0.055, 12, 10)), sm, sh.x, sh.y, sh.z);
    limb(p, sh, V(sh.x + (el.x - sh.x) * 0.45, sh.y + (el.y - sh.y) * 0.45, sh.z + (el.z - sh.z) * 0.45), 0.052, sm);   // short sleeve
    limb(p, sh, el, 0.04, km);
    limb(p, el, hd, 0.035, km);
    mesh(p, geoOnce('hand', () => new T.SphereGeometry(0.04, 10, 8)), km, hd.x + 0.02, hd.y, hd.z, { s: [1.2, 0.7, 0.9] });
  }
  return p;
}

/* a pedestrian (walks along +X); swing with p.step(phase) */
export function walker(parent, z, o = {}) {
  const { shirt = '#e8604c', pants = '#2f3a55', hair = '#1d140e', skin = '#c98d6a', umbrella } = o;
  const g = new T.Group(); g.position.z = z; g.position.y = 0.14; parent.add(g);
  const sm = matOnce(shirt, 0.85), pm = matOnce(pants, 0.8), km = matOnce(skin, 0.6), hm = matOnce(hair, 0.9), shoe = matOnce('#17171a', 0.4);
  const V = (a, b, c) => new T.Vector3(a, b, c), swing = [];
  for (const s of [1, -1]) {
    const hip = new T.Group(); hip.position.set(0, 0.86, s * 0.085); g.add(hip);
    limb(hip, V(0, 0, 0), V(0, -0.42, 0), 0.066, pm);
    const knee = new T.Group(); knee.position.y = -0.42; hip.add(knee);
    limb(knee, V(0, 0, 0), V(0, -0.36, 0), 0.05, pm); mesh(knee, geoOnce('shoe', () => new T.BoxGeometry(0.22, 0.07, 0.09)), shoe, 0.05, -0.405, 0);
    const sh = new T.Group(); sh.position.set(0, 1.34, s * 0.18); g.add(sh);
    limb(sh, V(0, 0, 0), V(0, -0.2, 0), 0.05, sm); limb(sh, V(0, -0.2, 0), V(0.06, -0.5, 0), 0.036, km);
    swing.push({ hip, knee, sh, s });
  }
  mesh(g, geoOnce('torso', () => new T.CapsuleGeometry(0.14, 0.24, 6, 16)), sm, 0, 1.15, 0, { s: [0.72, 1.12, 1.06] });
  mesh(g, geoOnce('neck', () => new T.CylinderGeometry(0.04, 0.047, 0.1, 12)), km, 0, 1.46, 0);
  mesh(g, geoOnce('head', () => new T.SphereGeometry(0.1, 20, 14)), km, 0.01, 1.6, 0, { s: [1, 1.12, 0.92] });
  mesh(g, geoOnce('fringe', () => new T.SphereGeometry(0.09, 14, 10)), hm, -0.035, 1.6, 0, { s: [0.8, 1.1, 1.05] });
  mesh(g, geoOnce('hair', () => new T.SphereGeometry(0.107, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), hm, -0.008, 1.62, 0, { s: [1, 1.05, 0.95] });
  if (umbrella) {
    mesh(g, geoOnce('uStick', () => new T.CylinderGeometry(0.01, 0.01, 0.95, 6)), shoe, 0.16, 1.6, 0.18);
    mesh(g, geoOnce('uTop', () => new T.ConeGeometry(0.62, 0.26, 10, 1, true)), new T.MeshStandardMaterial({ color: umbrella, roughness: 0.7, side: T.DoubleSide, flatShading: true }), 0.16, 2.1, 0.18);
  }
  return {
    g,
    step(ph) {
      for (const { hip, knee, sh, s } of swing) {
        const a = Math.sin(ph) * s;
        hip.rotation.z = a * 0.42; knee.rotation.z = -Math.max(0, Math.cos(ph) * s) * 0.75;
        sh.rotation.z = umbrella && s > 0 ? 1.5 : -a * 0.36;
      }
      g.position.y = 0.14 + Math.abs(Math.cos(ph)) * 0.025;
    }
  };
}
