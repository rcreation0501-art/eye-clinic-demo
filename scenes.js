/* All 3D on the page, drawn in code with three.js. One WebGL renderer is shared; each <canvas data-scene> gets a copy of its frame. */
{
const T = window.THREE, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { hypot, min, max, abs, sin, cos, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), span = (v, a, b) => ease(clamp((v - a) / (b - a)));
const C = { sun: 0xf7a823, blue: 0x1c3a8a, ink: 0x0b1840 };

/* ---------- shapes from distance functions ---------- */
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const box = (x, y, z, a, b, c, r) => { const q = abs(x) - a + r, w = abs(y) - b + r, e = abs(z) - c + r; return hypot(max(q, 0), max(w, 0), max(e, 0)) + min(max(q, w, e), 0) - r; };
const cone = (x, y, z, a, b, ra, rb) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)); return hypot(x - a[0] - dx * h, y - a[1] - dy * h, z - a[2] - dz * h) - mix(ra, rb, h); };
const egg = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c), g = hypot(x / a / a, y / b / b, z / c / c); return g < 1e-6 ? -min(a, b, c) : k * (k - 1) / g; };

/* Surface nets: turns a distance function into a smooth mesh. */
function solid(f, lo, hi, s, tint) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / s) + 1), [nx, ny, nz] = n, sx = 1, sy = nx, sz = nx * ny;
  const v = new Float32Array(nx * ny * nz), id = new Int32Array(v.length).fill(-1), pos = [], nor = [], col = [], idx = [];
  for (let k = 0, i = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let h = 0; h < nx; h++) v[i++] = f(lo[0] + h * s, lo[1] + j * s, lo[2] + k * s);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let h = 0; h < nx - 1; h++) {
    const o = h + j * sy + k * sz; let m = 0, x = 0, y = 0, z = 0;
    const edge = (a, b, ax, ay, az, d) => { const p = v[a], q = v[b]; if ((p < 0) === (q < 0)) return; const t = p / (p - q); m++; x += ax + (d === 0 ? t : 0); y += ay + (d === 1 ? t : 0); z += az + (d === 2 ? t : 0); };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edge(o + a * sy + b * sz, o + a * sy + b * sz + sx, 0, a, b, 0); edge(o + a + b * sz, o + a + b * sz + sy, a, 0, b, 1); edge(o + a + b * sy, o + a + b * sy + sz, a, b, 0, 2); }
    if (!m) continue;
    const X = lo[0] + (h + x / m) * s, Y = lo[1] + (j + y / m) * s, Z = lo[2] + (k + z / m) * s, e = s * .5;
    let a = f(X + e, Y, Z) - f(X - e, Y, Z), b = f(X, Y + e, Z) - f(X, Y - e, Z), c = f(X, Y, Z + e) - f(X, Y, Z - e); const l = hypot(a, b, c) || 1;
    id[o] = pos.length / 3; pos.push(X, Y, Z); nor.push(a / l, b / l, c / l); if (tint) col.push(...tint(X, Y, Z));
  }
  const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let h = 1; h < nx - 1; h++) {
    const o = h + j * sy + k * sz, i = v[o] < 0;
    if (i !== v[o + sx] < 0) quad(id[o - sy - sz], id[o - sz], id[o - sy], id[o], !i);
    if (i !== v[o + sy] < 0) quad(id[o - sx - sz], id[o - sx], id[o - sz], id[o], !i);
    if (i !== v[o + sz] < 0) quad(id[o - sx - sy], id[o - sy], id[o - sx], id[o], !i);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  if (tint) g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

/* ---------- materials and small builders ---------- */
const mat = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: .45, ...o });
const glossy = (o = {}) => mat(0xffffff, { vertexColors: true, roughness: .2, clearcoat: 1, clearcoatRoughness: .06, ...o });
const metal = (c = 0xd9dde4) => mat(c, { metalness: 1, roughness: .2 });
const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const slab = (a, b, c, r = .06) => { const s = new T.Shape(), x = a / 2 - r, y = b / 2 - r, bv = min(r, c / 2.2) * .5; s.absarc(x, y, r - bv, 0, PI / 2); s.absarc(-x, y, r - bv, PI / 2, PI); s.absarc(-x, -y, r - bv, PI, PI * 1.5); s.absarc(x, -y, r - bv, PI * 1.5, PI * 2); const g = new T.ExtrudeGeometry(s, { depth: c - bv * 2, bevelSize: bv, bevelThickness: bv, bevelSegments: 4, curveSegments: 8 }); g.translate(0, 0, -c / 2 + bv); return g; };
const tube = (pts, r, n = 60) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n, r, 12);
const lathe = (pts) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 56);
const memo = (f) => { let v; return () => v || (v = f()); };

/* ---------- eye parts ---------- */
const glass = (o = {}) => mat(0xdff0ff, { roughness: .03, clearcoat: 1, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide, ...o });
const shine = () => mat(0x000000, { roughness: .03, clearcoat: 1, clearcoatRoughness: .02, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
const flat = (c, o = 1) => new T.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, toneMapped: false });
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const rnd = (i) => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/* brown iris: fine fibres, a lighter ring round the pupil and a dark edge */
const irisMap = memo(() => paint(1024, 1024, (k) => {
  const g = k.createRadialGradient(512, 512, 120, 512, 512, 512); g.addColorStop(0, '#8a4a12'); g.addColorStop(.22, '#e59a2c'); g.addColorStop(.48, '#b8641a'); g.addColorStop(.8, '#6f3510'); g.addColorStop(.93, '#2b1408'); g.addColorStop(1, '#170b08'); k.fillStyle = g; k.fillRect(0, 0, 1024, 1024);
  k.lineCap = 'round'; for (let i = 0; i < 900; i++) { const a = rnd(i) * 7, r0 = 150 + rnd(i + .3) * 120, r1 = r0 + 80 + rnd(i + .6) * 210, b = a + (rnd(i + .9) - .5) * .12; k.strokeStyle = i % 3 ? `rgba(255,${190 + rnd(i) * 50},110,${.1 + rnd(i + .2) * .24})` : 'rgba(50,20,4,.3)'; k.lineWidth = 1.5 + rnd(i + .5) * 4; k.beginPath(); k.moveTo(512 + cos(a) * r0, 512 + sin(a) * r0); k.quadraticCurveTo(512 + cos(a + .03) * (r0 + r1) / 2, 512 + sin(a + .03) * (r0 + r1) / 2, 512 + cos(b) * min(r1, 470), 512 + sin(b) * min(r1, 470)); k.stroke(); }
  k.strokeStyle = 'rgba(255,205,120,.5)'; k.lineWidth = 7; k.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * PI * 2, r = 262 + 13 * sin(a * 13) + 8 * sin(a * 29); k[i ? 'lineTo' : 'moveTo'](512 + cos(a) * r, 512 + sin(a) * r); } k.stroke();
}));
const arc = (r, a, b, n = 40, c = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = mix(a, b, i / n); return [max(0, sin(t) * r), cos(t) * r + c]; });
/* whole eyeball looking towards +z */
function eyeball() {
  const g = new T.Group(), turn = new T.Group(); turn.rotation.x = PI / 2; g.add(turn);
  add(turn, lathe([...arc(1.5, PI, .43, 60), [.6, 1.3]]), mat(0xf7f5f4, { roughness: .16, clearcoat: 1 }));
  const iris = add(g, new T.RingGeometry(.02, .64, 96, 6), new T.MeshPhysicalMaterial({ map: irisMap(), roughness: .5 }), 0, 0, 1.33); { const p = iris.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -.1 * (1 - hypot(p.getX(i), p.getY(i)) / .64)); iris.geometry.computeVertexNormals(); }
  const pupil = add(g, new T.CircleGeometry(1, 64), flat(0x05060c), 0, 0, 1.275); pupil.castShadow = false;
  const rim = add(g, new T.TorusGeometry(.625, .028, 12, 90), mat(0x1c1420, { roughness: .4 }), 0, 0, 1.345); rim.castShadow = false;
  const cor = add(turn, lathe(arc(.79, 0, .93, 30, .88)), shine()); cor.castShadow = cor.receiveShadow = false; cor.renderOrder = 4;
  for (const [x, y, r, s] of [[-.24, .27, .1, 1.25], [.2, -.24, .035, 1]]) { const h = add(g, new T.CircleGeometry(r, 32), flat(0xffffff, .92), x, y, 1.62); h.scale.y = s; h.rotation.z = .5; h.castShadow = false; h.renderOrder = 5; }
  return { g, pupil };
}
const lensGeo = (r, d) => { const R = (r * r + d * d) / (2 * d), a = Math.asin(r / R); return lathe([...arc(R, PI, PI - a, 18, R - d).map(([x, y]) => [x, y]), ...arc(R, a, 0, 18, -(R - d))]); };
/* artificial lens: clear disc and two springy arms, facing +y */
function iol() { const g = new T.Group(); add(g, lensGeo(.36, .07), glass({ color: 0x9cc8ff, opacity: .62 })).renderOrder = 6; const m = mat(0x1d63e6, { roughness: .25, clearcoat: 1 }); add(g, new T.TorusGeometry(.36, .014, 10, 60), m).rotation.x = PI / 2; for (const q of [1, -1]) add(g, tube([[.3 * q, 0, .2 * q], [.44 * q, 0, .3 * q], [.6 * q, 0, .1 * q], [.56 * q, 0, -.16 * q]], .017, 30), m); return g; }
function glasses(frame) {
  const g = new T.Group(), s = (q) => { const p = []; for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2, k = (abs(cos(a)) ** 3.2 + abs(sin(a)) ** 3.2) ** (-1 / 3.2); p.push(new T.Vector3(q * .74 + cos(a) * k * .56, sin(a) * k * .43, -.05 * abs(cos(a) * k + q) ** 2)); } return p; };
  for (const q of [-1, 1]) { const p = s(q); add(g, new T.TubeGeometry(new T.CatmullRomCurve3(p, true), 110, .055, 12, true), frame); const sh = new T.Shape(p.map((v) => new T.Vector2(v.x, v.y))); const l = add(g, new T.ShapeGeometry(sh), glass({ opacity: .22 }), 0, 0, -.03); l.castShadow = false; l.renderOrder = 6; add(g, tube([[q * 1.28, .2, -.1], [q * 1.42, .2, -.2], [q * 1.44, .19, -.8], [q * 1.4, .16, -1.7], [q * 1.36, -.12, -2.15]], .045, 50), frame); }
  add(g, tube([[-.2, .12, 0], [0, .2, .04], [.2, .12, 0]], .045, 20), frame); return g;
}

/* ---------- half eye, cut open. Front faces -x, the cut faces the viewer ---------- */
const toFront = (g) => g.rotateZ(PI / 2);
const half = (pts) => toFront(new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 60, PI / 2, PI));
const cutFace = (pts) => { const g = [1, -1].map((q) => new T.ShapeGeometry(new T.Shape(pts.map((p) => new T.Vector2(-p[1], p[0] * q))))); return g; };
const band = (ro, ri, a, b, c = 0) => [...arc(ro, a, b, 50, c), ...arc(ri, b, a, 50, c)];
const onWall = (a, p, r = 1.3) => [-cos(a) * r, sin(a) * cos(p) * r, -sin(a) * sin(p) * r];
function halfEye() {
  const g = new T.Group(), white = mat(0xf6f4f2, { roughness: .35, clearcoat: .5, side: T.DoubleSide }), red = mat(0xe0704e, { roughness: .5, clearcoat: .4, side: T.DoubleSide }), faceW = mat(0xffffff, { roughness: .7, side: T.DoubleSide }), faceR = mat(0xc2452f, { roughness: .6, side: T.DoubleSide });
  const outer = band(1.5, 1.39, .42, PI), inner = band(1.39, 1.31, .95, PI); add(g, half(outer), white); add(g, half(inner), red);
  cutFace(outer).forEach((f) => add(g, f, faceW, 0, 0, .002)); cutFace(inner).forEach((f) => add(g, f, faceR, 0, 0, .003));
  /* iris and the soft ring behind it */
  const ir = [[.25, 1.2], [.63, 1.26], [.66, 1.2], [.62, 1.17], [.26, 1.13]], brown = mat(0xc87420, { roughness: .45, side: T.DoubleSide }); add(g, half([...ir, ir[0]]), brown); cutFace(ir).forEach((f) => add(g, f, mat(0x8f4a12, { side: T.DoubleSide }), 0, 0, .004));
  const cil = [[.66, 1.2], [.86, 1.1], [1.02, .88], [.78, .92], [.62, 1.06]], pink = mat(0xe88a7c, { roughness: .5, side: T.DoubleSide }); add(g, half([...cil, cil[0]]), pink); cutFace(cil).forEach((f) => add(g, f, mat(0xd06a60, { side: T.DoubleSide }), 0, 0, .004));
  /* vessels on the back wall, spreading from the nerve */
  const ves = mat(0xa3172a, { roughness: .4 }), D = [2.72, .62 * PI]; for (const p of [[[2.5, 1.5], [2.15, 1.15], [1.8, .95], [1.4, .9]], [[2.52, 2.3], [2.2, 2.45], [1.85, 2.4], [1.45, 2.2]], [[2.55, 1.75], [2.2, 1.45], [1.9, 1.5]], [[2.5, 2.05], [2.1, 2.1], [1.7, 1.85], [1.4, 1.8]], [[2.15, 1.15], [2, .7], [1.75, .5]], [[2.2, 2.45], [2.05, 2.8], [1.7, 2.75]]]) add(g, tube([p[0][0] < 2.45 ? onWall(...p[0]) : onWall(...D), ...p.map((q) => onWall(...q))], .021, 50), ves).castShadow = false;
  const disc = add(g, new T.SphereGeometry(.17, 30, 20), mat(0xffd79a, { roughness: .5 }), ...onWall(...D, 1.33)); disc.scale.set(.35, 1, 1);
  const nerve = mat(0xf2cf8d, { roughness: .5, clearcoat: .3 }), N = onWall(...D, 1.42); add(g, tube([N, [N[0] + .4, N[1] - .1, N[2] - .06], [N[0] + .9, N[1] - .3, N[2] - .1], [N[0] + 1.35, N[1] - .42, N[2] - .1]], .17, 40), nerve);
  const mus = mat(0xd9695c, { roughness: .5 }); for (const q of [1, -1]) { const m = add(g, tube([[-.72, q * 1.36, -.12], [-.2, q * 1.56, -.12], [.6, q * 1.53, -.12], [1.4, q * 1.2, -.12], [2.05, q * .98, -.12]], .07, 40), mus); m.scale.z = 2.6; m.position.z = .08; }
  /* cornea */
  const co = band(.79, .72, 0, .93, .9), clear = glass({ color: 0xbfe0ff, opacity: .42 }); const cg = new T.Group(); g.add(cg); const c1 = add(cg, half(co), clear); c1.castShadow = false; c1.renderOrder = 5; cutFace(co).forEach((f) => { const m = add(cg, f, flat(0x5fa4ee, .9), 0, 0, .004); m.castShadow = false; m.renderOrder = 6; });
  return { g, cornea: cg, disc, nerve };
}
/* a straight rod between two points */
const rodGeo = memo(() => { const g = new T.CylinderGeometry(1, 1, 1, 10, 1, true); g.rotateX(PI / 2); return g; });
const A = new T.Vector3(), B = new T.Vector3();
const rod = (m, a, b, r) => { A.set(...a); B.set(...b); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(r, r, max(.001, A.distanceTo(B))); m.up.set(0, 1, .01); m.lookAt(B.applyMatrix4(m.parent.matrixWorld)); };
/* light: five rays through the lens. yBack gives the height of each ray at the back wall */
function light(g) {
  const L = [-.34, -.17, 0, .17, .34].map((y) => ({ y, m: [0, 1, 2].map(() => { const q = add(g, rodGeo(), flat(C.sun, .95), 0, 0, 0); q.castShadow = q.receiveShadow = false; q.renderOrder = 7; return q; }) }));
  const spot = add(g, new T.SphereGeometry(1, 28, 20), flat(0xfff0b8, .95), 1.28, 0, .03); spot.castShadow = false; spot.renderOrder = 8;
  return (fx, haze, show = 1) => { g.updateMatrixWorld(true); const back = 1.27; let far = 0; for (const { y, m } of L) { const lx = -.98, ly = y * .8, yb = haze ? mix(ly + (0 - ly) * (back - lx) / (fx - lx), y * 2.7, haze) : ly + (0 - ly) * (back - lx) / (fx - lx); far = max(far, abs(yb)); rod(m[0], [-3.5, y, .02], [-1.6 + y * y * .7, y, .02], .017); rod(m[1], [-1.6 + y * y * .7, y, .02], [lx, ly, .02], .017); rod(m[2], [lx, ly, .02], [back - yb * yb * .4, yb, .02], .017 + haze * .02); m.forEach((q, i) => { q.visible = show > .02; q.material.transparent = true; q.material.opacity = show * (i === 2 ? .95 - haze * .62 : .95); }); }
    spot.visible = show > .02 && far < .3; spot.scale.set(.03, .055 + far * .95, .055 + far * .6); spot.material.opacity = show * (.95 - min(.6, far * 1.1)); };
}

/* ---------- scenes ---------- */
let env; const stages = [], ui = window.clinic3d;
function base(o = {}) {
  const scene = new T.Scene(), root = new T.Group(); scene.environment = env; scene.add(root);
  const sun = new T.DirectionalLight(0xfff6e6, o.sun ?? 1.6); sun.position.set(...(o.from || [-4, 6, 6])); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.normalBias = .03; const q = o.size || 3.5; Object.assign(sun.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: .5, far: 24 }); scene.add(sun);
  return { scene, root, cam: new T.PerspectiveCamera(o.fov || 28, 1, .1, 60) };
}
/* keeps a wx by wy area in view on any screen shape */
const fit = (cam, wx, wy) => { const t = Math.tan(cam.fov * PI / 360); return max(wy / 2 / t, wx / 2 / t / cam.aspect); };

const make = {
  hero() {
    const s = base({ from: [-5, 6, 7] }), e = eyeball(); s.root.add(e.g);
    const gl = glasses(mat(C.ink, { roughness: .18, clearcoat: 1 })); gl.scale.setScalar(.62); s.root.add(gl); const il = iol(); s.root.add(il);
    /* a trial lens like the ones used in an eye test */
    const tr = new T.Group(); add(tr, new T.TorusGeometry(.4, .045, 14, 70), mat(C.sun, { roughness: .22, clearcoat: 1 })); add(tr, slab(.12, .3, .06, .03), mat(C.sun, { roughness: .22, clearcoat: 1 }), 0, -.57); const tg = add(tr, lensGeo(.38, .05).rotateX(PI / 2), glass({ opacity: .3 })); tg.castShadow = false; tg.renderOrder = 6; s.root.add(tr);
    let gx = 0, gy = 0, tx = 0, ty = 0, next = 0, pr = .24;
    return { ...s, eye: true, tick(t, dt) {
      const wide = s.cam.aspect > 1.15; s.cam.position.z = wide ? fit(s.cam, 0, 4.85) : fit(s.cam, 4.6, 4.7); s.root.position.x = wide ? 2.42 * s.cam.aspect * .44 : 0;
      if (this.moved && performance.now() - this.moved < 2600) { const c = this.cv.getBoundingClientRect(), k = 4.5 / c.height, ex = c.left + c.width / 2 + s.root.position.x / k, ey = c.top + c.height / 2; tx = clamp((this.px - ex) / 620, -.62, .62); ty = clamp((this.py - ey) / 620, -.42, .42); }
      else if (t > next && !calm) { next = t + 1.3 + rnd(Math.floor(t * 7)) * 1.9; tx = (rnd(t) - .62) * .75; ty = (rnd(t + 3) - .5) * .42; }
      if (calm) { tx = -.3; ty = .05; } const f = 1 - Math.exp(-dt * 13); gx = mix(gx, tx, f); gy = mix(gy, ty, f); e.g.rotation.set(gy + this.pitch, gx + this.yaw, 0);
      pr = mix(pr, .235 + .035 * sin(t * .8) - hypot(gx, gy) * .06, .08); e.pupil.scale.set(pr, pr, 1); e.g.position.y = .22 + (calm ? 0 : sin(t * .8) * .04);
      gl.position.set(-.5, -1.5 + sin(t * .75) * .06, 1.35); gl.rotation.set(.38, .42 + sin(t * .5) * .12, .07); tr.position.set(-1.62, 1.15 + sin(t * .9 + 1) * .08, .5); tr.rotation.set(.1, .45 + sin(t * .6) * .35, .5); il.position.set(1.42, -1.12 + sin(t * .85 + 2) * .08, .8); il.rotation.set(1.05 + sin(t * .55) * .2, t * .3, .4);
    } };
  },

  care() {
    const s = base({ from: [-4, 7, 7], size: 4.2 }), E = halfEye(), r = s.root, ray = light(r); r.add(E.g); const sets = {};
    const lens = add(r, toFront(lensGeo(.5, .23)), glass({ color: 0xcfe6ff, opacity: .5 }), -.94, 0, 0); lens.renderOrder = 4; lens.castShadow = false;
    const steel = metal(), navy = mat(C.blue, { roughness: .25, clearcoat: 1 });
    { /* cataract */
      const g = sets.cataract = new T.Group(), milk = new T.IcosahedronGeometry(.13, 1), bits = [], cl = mat(0xd9bd7c, { roughness: .55, clearcoat: .4, transparent: true, opacity: .93 }), shell = add(g, toFront(lensGeo(.49, .235)), cl, -.94, 0, 0);
      for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / 26) * .4, b = add(g, milk, mat(0xe4cd96, { roughness: .6 })); b.userData.p = [-.94 + (rnd(i) - .5) * .2 * (1 - q), cos(a) * q, sin(a) * q]; bits.push(b); }
      const pr = new T.Group(); add(pr, new T.CylinderGeometry(.028, .028, 1.1, 16), steel, 0, .55); add(pr, new T.CylinderGeometry(.09, .034, .24, 24), steel, 0, 1.2); add(pr, new T.CylinderGeometry(.115, .09, 1.3, 28), navy, 0, 1.95); g.add(pr); const il = iol(); g.add(il);
      const tip = [-1.02, .06, .14], dir = new T.Vector3(-.52, .8, .3).normalize(); pr.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
      g.userData.set = (v, t) => { const inn = span(v, .12, .28) * (1 - span(v, .5, .6)), eat = span(v, .28, .52); pr.visible = inn > .01; pr.position.set(tip[0], tip[1], tip[2]).addScaledVector(dir, (1 - inn) * 2.6);
        shell.visible = v < .36; cl.opacity = .93 * (1 - span(v, .24, .35)); bits.forEach((b, i) => { const k = span(eat, i / 34, i / 34 + .24), p = b.userData.p, w = inn * (calm ? 0 : sin(t * 21 + i) * .012); b.position.set(mix(p[0], tip[0], k) + w, mix(p[1], tip[1], k) + w, mix(p[2], tip[2], k)); b.scale.setScalar(max(.001, 1 - k)); b.visible = v > .22 && k < .99; b.rotation.set(i, i * 2 + k * 4, 0); });
        const go = span(v, .55, .72), open = span(v, .68, .8); il.visible = v > .55; il.position.set(mix(-2.5, -.94, go), mix(1.15, 0, go), mix(.4, .02, go)); il.rotation.set(0, 0, PI / 2); il.rotation.x = 0; il.scale.set(mix(.42, 1.08, open), 1.1, 1.1); lens.visible = false; ray(1.27, 1 - span(v, .74, .92), v < .12 ? 1 : v < .74 ? 1 - span(v, .12, .18) : span(v, .74, .86)); };
    }
    { /* laser */
      const g = sets.laser = new T.Group(), hinge = new T.Group(), flapP = band(.805, .775, 0, .62, .9); hinge.position.set(-(cos(.62) * .79 + .9), sin(.62) * .79, 0); g.add(hinge); const fm = glass({ color: 0x2f86ff, opacity: .6 }); const fl = add(hinge, half(flapP), fm, -hinge.position.x, -hinge.position.y, 0); fl.renderOrder = 8; cutFace(flapP).forEach((f) => { const m = add(hinge, f, flat(0x0b4fd0), -hinge.position.x, -hinge.position.y, .012); m.castShadow = false; m.renderOrder = 9; });
      const head = new T.Group(); g.add(head); add(head, new T.CylinderGeometry(.34, .34, .7, 40), mat(0xffffff, { roughness: .3, clearcoat: .6 }), -.4).rotation.z = PI / 2; add(head, new T.CylinderGeometry(.2, .3, .26, 40), navy, .06).rotation.z = -PI / 2; const beam = add(g, new T.CylinderGeometry(.2, .1, 1, 32, 1, true), flat(0x7a4dff, .5), -2.25, 0, 0); beam.rotation.z = PI / 2; beam.castShadow = false; beam.renderOrder = 7;
      const glow = add(g, new T.SphereGeometry(.13, 24, 16), flat(0xb79bff, .9), -1.68, 0, 0); glow.castShadow = false; glow.renderOrder = 9;
      g.userData.set = (v, t) => { const o = span(v, .14, .32) * (1 - span(v, .62, .78)), h = span(v, .18, .34) * (1 - span(v, .6, .72)), on = v > .35 && v < .61 && (calm || sin(t * 24) > -.55); hinge.rotation.z = -o * 2.1; hinge.visible = true; fm.opacity = .2 + .45 * max(o, span(v, .08, .14) * (1 - span(v, .78, .9))); head.position.x = mix(-5.2, -2.85, h); head.visible = h > .01; beam.visible = glow.visible = on; beam.scale.y = 1.12; const a = t * 5; glow.position.set(-1.68, sin(a) * .16, .02); const k = span(v, .36, .6); E.cornea.scale.x = mix(1.035, .985, k); ray(mix(.42, 1.27, k), 0, v < .14 ? 1 : v < .78 ? 1 - span(v, .14, .19) : span(v, .78, .86)); };
    }
    { /* diabetic eye */
      const g = sets.retina = new T.Group(), blood = mat(0x9c0f22, { roughness: .25, clearcoat: 1 }), fatm = mat(0xffdf8a, { roughness: .5 }), leaks = [[1.75, .95], [2.0, 1.2], [1.55, .9], [2.15, 2.42], [1.75, 2.35], [2.0, 1.5], [1.7, 1.85], [2.35, 2.1], [1.95, .72]].map((q, i) => { const m = add(g, new T.SphereGeometry(.1 + rnd(i) * .06, 22, 16), i % 4 === 3 ? fatm : blood, ...onWall(...q, 1.29)); return m; }), swell = add(g, new T.SphereGeometry(.34, 32, 24), mat(0xf08a55, { roughness: .3, clearcoat: .8 }), 1.3, 0, -.06);
      const sy = new T.Group(); add(sy, new T.CylinderGeometry(.012, .012, .95, 10), steel, 0, .47); add(sy, new T.CylinderGeometry(.07, .03, .12, 20), navy, 0, .98); add(sy, new T.CylinderGeometry(.12, .12, .85, 28), glass({ opacity: .45 }), 0, 1.45); const med = add(sy, new T.CylinderGeometry(.1, .1, .5, 24), mat(C.sun, { roughness: .2 }), 0, 1.3); const rodm = add(sy, new T.CylinderGeometry(.035, .035, .8, 14), navy, 0, 1.95), cap = add(sy, new T.CylinderGeometry(.12, .12, .04, 24), navy, 0, 2.36); g.add(sy);
      const d = new T.Vector3(-.62, .78, .12).normalize(), tip = [-.36, .72, .06]; sy.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); const drops = Array.from({ length: 34 }, (_, i) => { const m = add(g, new T.SphereGeometry(.035 + rnd(i) * .03, 14, 10), flat(C.sun, .9)); m.castShadow = false; m.userData.to = onWall(1.5 + rnd(i + 1) * 1.4, .5 + rnd(i + 2) * 2.2, 1.1); return m; });
      g.userData.set = (v, t) => { const inn = span(v, .16, .34) * (1 - span(v, .52, .64)), push = span(v, .34, .5); sy.visible = inn > .01; sy.position.set(...tip).addScaledVector(d, (1 - inn) * 2.4); med.scale.y = max(.02, 1 - push); med.position.y = 1.05 + .25 * (1 - push); rodm.position.y = 1.95 - push * .42; cap.position.y = 2.36 - push * .42;
        drops.forEach((m, i) => { const k = span(v, .35 + i * .003, .62 + i * .004), q = m.userData.to; m.visible = v > .35 && k < .985; m.position.set(mix(tip[0], q[0], k), mix(tip[1], q[1], k) + sin(k * PI) * .15 * sin(i), mix(tip[2], q[2], k)); }); const heal = span(v, .6, .96); leaks.forEach((m, i) => { const k = max(.001, (1 - heal) * (1 + (calm ? 0 : .07 * sin(t * 2 + i)))); m.scale.set(k * .6, k, k); }); swell.scale.set(max(.02, .55 * (1 - heal)), 1 - heal * .7, 1 - heal * .7); lens.visible = true; const sh = 1 - span(v, .12, .18) + span(v, .84, .94); ray(1.27, .3 * (1 - heal), clamp(sh)); };
    }
    { /* glaucoma */
      const g = sets.glaucoma = new T.Group(), water = mat(0x2f86ff, { roughness: .1, clearcoat: 1 }), dots = Array.from({ length: 64 }, (_, i) => { const m = add(g, new T.SphereGeometry(.036, 12, 8), water); m.castShadow = false; return m; }), plug = [1, -1].map((q) => add(g, new T.SphereGeometry(.09, 18, 14), mat(0x7b4a2a, { roughness: .8 }), -1.36, q * .64, .02));
      const arrows = [[2.3, 1.2], [2.0, .35], [2.75, 1.9], [2.0, 2.8], [1.55, .25], [1.55, 2.9]].map(([a, p]) => { const o = new T.Group(), m = mat(C.sun, { roughness: .3, clearcoat: .6 }), dir = new T.Vector3(...onWall(a, p, 1)); add(o, new T.CylinderGeometry(.035, .035, .34, 12), m, 0, -.27); add(o, new T.ConeGeometry(.1, .2, 20), m); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir); o.userData.d = dir; g.add(o); return o; });
      const btl = new T.Group(); btl.position.set(-2.35, 1.75, .1); btl.rotation.z = -2.5; g.add(btl); add(btl, lathe([[0, -.75], [.24, -.75], [.27, -.7], [.27, .1], [.2, .2], [.12, .24], [.12, .32], [.04, .52], [0, .52]]), mat(0xffffff, { roughness: .3, clearcoat: .6 })); add(btl, new T.CylinderGeometry(.275, .275, .42, 36), navy, 0, -.3); const drop = add(g, new T.SphereGeometry(.075, 20, 16), water);
      const pale = new T.Color(0x9a8f86), good = new T.Color(0xf2cf8d);
      /* way of the fluid: made behind the iris, round its edge, out at the drain */
      const way = [[.72, .88], [.52, 1.1], [.2, 1.18], [.2, 1.36], [.42, 1.42], [.63, 1.36], [.74, 1.42], [.98, 1.5]], at = (k) => { const x = clamp(k, 0, .9999) * (way.length - 1), i = Math.floor(x), f = x - i; return [mix(way[i][0], way[i + 1][0], f), mix(way[i][1], way[i + 1][1], f)]; };
      g.userData.set = (v, t) => { const open = span(v, .5, .7), press = span(v, .05, .3) * (1 - span(v, .6, .92)), inn = span(v, .3, .42) * (1 - span(v, .56, .66)); lens.visible = true;
        dots.forEach((m, i) => { const q = i % 2 ? 1 : -1, sp = (calm ? .3 : t * .07) + i / 64; let k = sp % 1; const stuck = .28 + .42 * rnd(i); const p = at(mix(min(k, stuck + .04 * sin(t + i)), k, open)), j = (rnd(i + 4) - .5) * .13; m.position.set(-(p[1] + j * .6), q * (p[0] + j), -.02 - rnd(i + 8) * .25 * (p[0] + .2)); m.scale.setScalar(1.15 - .3 * open); });
        plug.forEach((m) => { m.scale.setScalar(max(.001, 1 - open)); }); arrows.forEach((o) => { const k = press * (calm ? 1 : .9 + .1 * sin(t * 4)); o.scale.setScalar(max(.001, k)); o.position.copy(o.userData.d).multiplyScalar(1.12 + .05 * (calm ? 0 : sin(t * 4))); });
        E.disc.material.color.setHex(0xffd79a).lerp(pale, press * .8); E.nerve.color.copy(good).lerp(pale, press * .7); btl.visible = inn > .01; btl.position.set(mix(-3.6, -2.42, inn), mix(2.7, 1.62, inn), .1); const f = clamp((v - .4) / .1); drop.visible = v > .4 && f < 1; drop.position.set(-2.1, mix(1.2, .25, f * f), .1); drop.scale.set(1, 1.2, 1); ray(1.27, 0, 0); };
    }
    Object.values(sets).forEach((g) => r.add(g)); let dir = 1;
    return { ...s, spin: r, tick(t, dt) {
      if (ui.play) { ui.v = clamp(ui.v + dir * dt * (dir > 0 ? .085 : .6)); if (ui.v >= 1 && (this.hold = (this.hold || 0) + dt) > 2.4) { dir = -1; this.hold = 0; } else if (ui.v <= 0) dir = 1; ui.show?.(); }
      for (const k in sets) sets[k].visible = k === ui.tab; lens.visible = true; E.cornea.scale.x = 1; E.disc.material.color.setHex(0xffd79a); E.nerve.color.setHex(0xf2cf8d);
      const small = s.cam.aspect < 1.15; r.rotation.set(.1, .3 + (calm ? 0 : sin(t * .35) * .07), 0); r.position.set(small ? .25 : .42, .16, 0); r.updateMatrixWorld(true); sets[ui.tab].userData.set(ui.v, t);
      s.cam.position.set(0, .1, fit(s.cam, small ? 4.9 : 6.4, 4.5)); s.cam.lookAt(0, .1, 0);
    } };
  },

  sight() {
    const s = base({ sun: 2.6, from: [-7, 9, 8], size: 8, fov: 32 }), r = s.root, m = (c, o = {}) => mat(c, { roughness: .7, ...o }), wall = [0xf6d9a8, 0xe9b7a0, 0xbcd8c4, 0xf2e3c6], awn = [C.blue, 0xd8432f, C.sun, 0x1f8f5a], sign = [['MEDICAL STORE', '#0b4fd0'], ['CHAI & SNACKS', '#c2331f'], ['BOOKS', '#8a5a00'], ['SWEETS', '#14704a']];
    s.scene.background = paint(8, 256, (k) => { const g = k.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#7db6f2'); g.addColorStop(.7, '#d6eafd'); k.fillStyle = g; k.fillRect(0, 0, 8, 256); });
    add(r, new T.BoxGeometry(40, .1, 7), m(0x5a6272), 0, -.05, 2.2); add(r, new T.BoxGeometry(40, .22, 1.6), m(0xd6cfc4), 0, .06, -1.9); for (let i = -7; i < 8; i++) add(r, new T.BoxGeometry(1.2, .012, .12), m(0xffffff), i * 2.3, .006, 2.3).castShadow = false; for (let i = -24; i < 24; i++) add(r, new T.BoxGeometry(.4, .16, .12), m(i % 2 ? 0x1f2430 : 0xffd23f), i * .4, .09, -1.06);
    for (let i = 0; i < 6; i++) { const k = i % 4, x = (i - 2.5) * 3.05, h = 3.5 + [.6, 0, 1.1, .3, .8, .2][i]; add(r, new T.BoxGeometry(3, h, 2.4), m(wall[k]), x, h / 2, -4); add(r, new T.BoxGeometry(3.05, .14, 2.5), m(0xffffff), x, h, -4); add(r, new T.BoxGeometry(2.4, 1.55, .1), m(0x26303f, { roughness: .3 }), x, .95, -2.77);
      const sg = paint(512, 96, (c) => { c.fillStyle = sign[k][1]; c.fillRect(0, 0, 512, 96); c.fillStyle = '#fff'; c.font = '700 54px "Red Hat Display",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sign[k][0], 256, 51, 470); }); add(r, new T.BoxGeometry(2.6, .5, .08), [0, 0, 0, 0, 1, 0].map((q) => q ? new T.MeshStandardMaterial({ map: sg, roughness: .6 }) : m(0xffffff)), x, 2.62, -2.74);
      for (let j = 0; j < 8; j++) { const a = add(r, new T.BoxGeometry(.325, .04, .95), m(j % 2 ? 0xffffff : awn[k]), x - 1.14 + j * .325, 2.12, -2.35); a.rotation.x = .42; } for (let j = 0; j < 2; j++) add(r, new T.BoxGeometry(.62, .7, .06), m(0x6d93b8, { roughness: .15, clearcoat: 1 }), x - .65 + j * 1.3, 3.25, -2.78); for (let j = 0; j < 9; j++) add(r, j % 2 ? new T.BoxGeometry(.18, .22, .18) : new T.CylinderGeometry(.09, .09, .24, 14), m([0xffffff, C.sun, 0xd8432f, 0x1f8f5a, C.blue][(i + j) % 5]), x - 1 + j * .25, .62, -2.55); add(r, new T.BoxGeometry(2.4, .5, .4), m(0xb98755), x, .25, -2.55); }
    /* auto-rickshaw */
    const au = new T.Group(); r.add(au); const gr = m(0x1f7a48, { roughness: .25, clearcoat: 1 }), ye = m(0xffc21f, { roughness: .3, clearcoat: 1 }), bl = m(0x15181f, { roughness: .4 }), wd = m(0x9fc4e6, { roughness: .05, clearcoat: 1, transparent: true, opacity: .55 });
    add(au, solid((x, y, z) => { let d = box(x + .15, y - .62, z, .95, .3, .55, .16); d = smin(d, box(x - .9, y - .62, z, .3, .3, .32, .2), .3); return smax(d, -box(x - .33, y - .85, z, .3, .36, .7, .06), .04); }, [-1.3, .2, -.7], [1.35, 1.05, .7], .06), gr); add(au, solid((x, y, z) => box(x + .1 + (y - 1.7) * .1, y - 1.72, z, 1.0, .16, .56, .14), [-1.3, 1.45, -.7], [1.1, 2, .7], .06), ye); add(au, slab(.08, .8, 1.0, .03), ye, -1.05, 1.25, 0); for (const z of [-.5, .5]) { add(au, tube([[.78, .85, z], [.72, 1.3, z], [.62, 1.65, z]], .035, 14), bl); add(au, tube([[-.35, .85, z], [-.35, 1.65, z]], .03, 8), bl); } const ws = add(au, new T.PlaneGeometry(.9, .75), wd, .74, 1.25, 0); ws.rotation.set(0, PI / 2, 0); ws.rotation.z = 0; add(au, slab(.5, .14, .9, .06), bl, -.62, .92, 0); add(au, new T.SphereGeometry(.1, 20, 14), m(0xfff6d0, { roughness: .1 }), 1.2, .72, 0);
    const wh = [[-.72, .5], [-.72, -.5], [.95, 0]].map(([x, z]) => { const w = new T.Group(); w.position.set(x, .25, z); add(w, new T.TorusGeometry(.18, .075, 12, 30), bl); add(w, new T.CylinderGeometry(.1, .1, .08, 16), metal()).rotation.x = PI / 2; for (let i = 0; i < 3; i++) add(w, new T.BoxGeometry(.24, .03, .1), bl).rotation.z = i; au.add(w); return w; }); const num = paint(256, 80, (k) => { k.fillStyle = '#ffd23f'; k.fillRect(0, 0, 256, 80); k.fillStyle = '#111'; k.font = '700 44px Arial'; k.textAlign = 'center'; k.fillText('WB 00', 128, 56); }); add(au, new T.PlaneGeometry(.5, .16), new T.MeshStandardMaterial({ map: num }), -.1, .55, .556);
    /* tree, lamp post, bus stop */
    const tr = new T.Group(); tr.position.set(-3.3, .15, -1.55); r.add(tr); add(tr, tube([[0, 0, 0], [.05, .8, 0], [-.05, 1.6, .05], [.1, 2.3, 0]], .11, 24), m(0x7a5233)); const lf = [m(0x2f8a4c), m(0x3fa05a), m(0x267540)]; for (let i = 0; i < 15; i++) { const a = i * 2.4, q = .25 + rnd(i) * .75; add(tr, new T.IcosahedronGeometry(.42 + rnd(i + 3) * .22, 2), lf[i % 3], cos(a) * q, 2.65 + rnd(i + 5) * .85, sin(a) * q * .7); }
    add(r, new T.CylinderGeometry(.045, .06, 3.4, 14), m(0x3a4356), 3.6, 1.7, -1.4); add(r, tube([[3.6, 3.35, -1.4], [3.6, 3.6, -1.2], [3.6, 3.62, -.6]], .04, 20), m(0x3a4356)); add(r, slab(.3, .1, .5, .04), m(0xffffff), 3.6, 3.6, -.5); const bs = paint(256, 256, (k) => { k.fillStyle = '#0b4fd0'; k.fillRect(0, 0, 256, 256); k.fillStyle = '#fff'; k.font = '800 82px "Red Hat Display",Arial'; k.textAlign = 'center'; k.fillText('BUS', 128, 112); k.fillText('8A', 128, 206); }); add(r, new T.CylinderGeometry(.035, .035, 2.1, 12), m(0x3a4356), 0, 1.05, -1.3); add(r, new T.BoxGeometry(.85, .85, .06), [0, 0, 0, 0, 1, 0].map((q) => q ? new T.MeshStandardMaterial({ map: bs, roughness: .5 }) : m(0x0b4fd0)), 0, 2.2, -1.26);
    /* people at the bus stop, simple figures */
    for (const [x, z, c, h, k] of [[.85, -1.35, 0xd8432f, 1, 1], [2.35, -1.4, C.sun, .92, 0], [-1.35, -1.5, 0x6b3fa0, .97, 1]]) { const p = new T.Group(); p.position.set(x, .17, z); p.scale.setScalar(h); r.add(p); add(p, lathe(k ? [[0, 0], [.27, 0], [.19, .6], [.15, .78], [.2, 1.08], [.15, 1.22], [.05, 1.28], [0, 1.28]] : [[0, .5], [.17, .5], [.17, .78], [.21, 1.1], [.15, 1.22], [.05, 1.28], [0, 1.28]]), m(c)); if (!k) for (const q of [-.08, .08]) add(p, new T.CylinderGeometry(.07, .06, .55, 14), m(0x26324a), q, .27, 0); add(p, new T.SphereGeometry(.14, 24, 18), m(0xb9774f), 0, 1.42, 0); const hr = add(p, new T.SphereGeometry(.152, 24, 18), m(0x1c1216), 0, 1.455, -.03); if (k) add(p, new T.SphereGeometry(.07, 16, 12), m(0x1c1216), 0, 1.45, -.18); for (const q of [-1, 1]) add(p, tube([[q * .18, 1.12, 0], [q * .25, .9, .03], [q * .22, .66, .08]], .045, 16), m(c)); }
    return { ...s, tick(t) { const x = calm ? -.4 : ((t * .8 + 4.5) % 13) - 6.5; au.position.set(x, 0, .55 + (calm ? 0 : sin(t * 12) * .0)); au.position.y = calm ? 0 : abs(sin(t * 9)) * .012; wh.forEach((w) => { w.rotation.z = calm ? 0 : -t * 3.4; }); const small = s.cam.aspect < 1.1, d = fit(s.cam, small ? 5.2 : 9.2, small ? 5.2 : 4.5); s.cam.position.set(small ? .6 : 0, 1.95, d - 1.6); s.cam.lookAt(small ? .6 : 0, 1.72, -1.6); } };
  },

  room() {
    const s = base({ sun: 2.3, from: [-6, 7, 5], size: 6, fov: 34 }), r = s.root, white = mat(0xffffff, { roughness: .35 }), blue = mat(C.blue, { roughness: .38, clearcoat: .5 }), navy = mat(C.ink, { roughness: .3, clearcoat: .6 }), steel = metal(), wood = mat(0xd9a56c, { roughness: .6 }), sunm = mat(C.sun, { roughness: .35, clearcoat: .5 });
    add(r, new T.BoxGeometry(9, .1, 7), mat(0xe9eef5, { roughness: .28, clearcoat: .5 }), 0, -.05, 0); add(r, new T.BoxGeometry(9, 4, .12), mat(0xa9c8f2, { roughness: .9 }), 0, 2, -3.05); add(r, new T.BoxGeometry(.12, 4, 6), mat(0xc4daf6, { roughness: .9 }), 4.45, 2, -.1); add(r, new T.BoxGeometry(9, .16, .05), white, 0, .08, -2.97);
    /* test chair with the lens machine */
    const ch = new T.Group(); ch.position.set(-1.15, 0, .1); ch.rotation.y = -.62; r.add(ch);
    add(ch, solid((x, y, z) => { const seat = box(x - .08, y - .82, z, .44, .1, .4, .09), b = [x + .36, y - .86], back = box(b[0] * .97 + b[1] * .24 + .03, -b[0] * .24 + b[1] * .97 - .5, z, .1, .58, .37, .09), l = [x - .56, y - .78], leg = box(l[0] * .5 + l[1] * .87 + .24, -l[0] * .87 + l[1] * .5 , z, .28, .075, .32, .07); return smin(smin(seat, back, .16), leg, .1); }, [-1.0, .2, -.5], [1.1, 2.1, .5], .042), blue); add(ch, slab(.16, .28, .42, .07), blue, -.72, 2.12, 0).rotation.z = .2; for (const z of [-.5, .5]) { add(ch, slab(.55, .08, .12, .04), white, .06, 1.14, z); add(ch, new T.CylinderGeometry(.03, .03, .3, 14), steel, -.05, .97, z); } add(ch, lathe([[0, 0], [.5, 0], [.5, .05], [.4, .1], [.17, .16], [.14, .72], [0, .72]]), white);
    add(ch, new T.CylinderGeometry(.24, .28, .08, 32), white, -.25, .04, -.95); add(ch, new T.CylinderGeometry(.06, .06, 2.7, 20), white, -.25, 1.35, -.95); add(ch, tube([[-.25, 2.45, -.95], [-.1, 2.5, -.7], [.15, 2.45, -.25], [.2, 2.3, 0]], .035, 30), white); const ph = new T.Group(); ph.position.set(.2, 1.95, 0); ph.rotation.y = PI / 2; ch.add(ph); add(ph, slab(.12, .3, .1, .04), steel, 0, .22, 0);
    for (const q of [-1, 1]) { add(ph, new T.CylinderGeometry(.235, .235, .13, 44), navy, q * .235, 0, 0).rotation.x = PI / 2; for (const z of [.075, -.075]) add(ph, new T.TorusGeometry(.075, .018, 12, 36), sunm, q * .16, -.02, z); add(ph, new T.CylinderGeometry(.06, .06, .15, 24), steel, q * .34, .1, 0).rotation.x = PI / 2; add(ph, new T.CylinderGeometry(.045, .045, .06, 20), white, q * .47, 0, 0).rotation.z = PI / 2; }
    /* slit lamp on its table */
    const sl = new T.Group(); sl.position.set(1.35, 0, .35); sl.rotation.y = -.3; r.add(sl); add(sl, slab(1.35, .07, .75, .03), white, 0, .95, 0); add(sl, new T.CylinderGeometry(.09, .11, .9, 24), steel, 0, .48, 0); add(sl, slab(.9, .08, .6, .03), white, 0, .05, 0); for (const x of [-.52]) { for (const z of [-.2, .2]) add(sl, new T.CylinderGeometry(.018, .018, .78, 12), steel, x, 1.37, z); add(sl, tube([[x, 1.72, -.2], [x - .03, 1.76, 0], [x, 1.72, .2]], .026, 16), blue); add(sl, slab(.16, .06, .2, .03), white, x, 1.32, 0); }
    add(sl, slab(.5, .09, .36, .04), navy, .12, 1.04, 0); add(sl, new T.CylinderGeometry(.04, .04, .5, 16), steel, .02, 1.3, 0); const mic = new T.Group(); mic.position.set(.18, 1.62, 0); sl.add(mic); add(mic, slab(.34, .2, .22, .06), white); add(mic, new T.CylinderGeometry(.075, .085, .16, 26), navy, -.23, 0, 0).rotation.z = PI / 2; for (const z of [-.065, .065]) { add(mic, new T.CylinderGeometry(.036, .04, .26, 20), navy, .27, .03, z).rotation.z = PI / 2 - .12; add(mic, new T.TorusGeometry(.038, .012, 10, 24), sunm, .4, .046, z).rotation.y = PI / 2; } add(sl, new T.CylinderGeometry(.055, .055, .62, 20), white, -.1, 1.5, -.24); add(sl, new T.CylinderGeometry(.075, .075, .12, 24), navy, -.1, 1.86, -.24); add(sl, new T.CylinderGeometry(.014, .014, .2, 10), steel, .28, 1.15, .1); add(sl, new T.SphereGeometry(.035, 16, 12), navy, .28, 1.26, .1); const ls = add(sl, new T.BoxGeometry(.4, .16, .008), flat(0xfff3c4, .55), -.32, 1.6, -.1); ls.rotation.y = .5; ls.castShadow = false;
    /* lit letter chart */
    const chart = paint(480, 640, (k) => { k.fillStyle = '#fff'; k.fillRect(0, 0, 480, 640); k.fillStyle = '#0a1530'; k.textAlign = 'center'; [['E', 170, 160], ['F P', 104, 270], ['T O Z', 74, 360], ['L P E D', 54, 432], ['P E C F D', 40, 492], ['E D F C Z P', 29, 540], ['F E L O P Z D', 21, 580]].forEach(([t, z, y]) => { k.font = `700 ${z}px "Red Hat Display",Arial,sans-serif`; k.fillText(t, 240, y); }); k.fillStyle = '#d8432f'; k.fillRect(60, 507, 360, 4); k.fillStyle = '#1f8f5a'; k.fillRect(60, 446, 360, 4); });
    add(r, slab(1.16, 1.5, .1, .05), navy, -.35, 2.45, -2.93); add(r, new T.PlaneGeometry(1.04, 1.38), new T.MeshBasicMaterial({ map: chart }), -.35, 2.45, -2.87).castShadow = false;
    /* scan screen: a drawn picture of the back of the eye and its layers */
    const scan = paint(1024, 560, (k) => { k.fillStyle = '#060d1f'; k.fillRect(0, 0, 1024, 560); const g = k.createRadialGradient(300, 290, 20, 280, 280, 235); g.addColorStop(0, '#a63a12'); g.addColorStop(.3, '#e07a2c'); g.addColorStop(.85, '#b9481a'); g.addColorStop(1, '#5a1a0a'); k.fillStyle = g; k.beginPath(); k.arc(280, 280, 232, 0, 7); k.fill(); k.save(); k.beginPath(); k.arc(280, 280, 230, 0, 7); k.clip(); k.strokeStyle = '#8c1010'; k.lineCap = 'round'; for (const [q, w, b] of [[-1, 9, 0], [1, 9, 0], [-1, 6, 1], [1, 6, 1]]) { k.lineWidth = w; k.beginPath(); k.moveTo(170, 280); b ? k.quadraticCurveTo(110, 280 + q * 60, 60, 280 + q * 150) : k.bezierCurveTo(200, 280 + q * 150, 330, 280 + q * 190, 470, 280 + q * 95); k.stroke(); k.lineWidth = w * .5; for (let i = 0; i < 4; i++) { k.beginPath(); k.moveTo(210 + i * 55, 280 + q * (95 + i * 9)); k.quadraticCurveTo(230 + i * 55, 280 + q * 150, 260 + i * 60, 280 + q * 220); k.stroke(); } } k.restore(); k.fillStyle = '#ffe2a0'; k.beginPath(); k.ellipse(170, 280, 30, 36, 0, 0, 7); k.fill(); k.fillStyle = 'rgba(90,20,5,.55)'; k.beginPath(); k.arc(330, 285, 30, 0, 7); k.fill();
      const dip = (x) => 34 * Math.exp(-(((x - 780) / 52) ** 2)); [['#e8f0ff', 0, 12], ['#5f86c9', 18, 22], ['#a9c3f0', 46, 12], ['#37568f', 64, 24], ['#dfe9ff', 96, 9], ['#ffb422', 112, 12], ['#2b4678', 130, 46]].forEach(([c, y, w], i) => { k.strokeStyle = c; k.lineWidth = w; k.beginPath(); for (let x = 560; x <= 1000; x += 6) k[x === 560 ? 'moveTo' : 'lineTo'](x, 210 + y + dip(x) * max(0, 1 - i * .28) + 6 * sin(x / 90)); k.stroke(); }); k.fillStyle = '#c3d3ee'; k.font = '600 30px "Red Hat Text",Arial'; k.fillText('Back of the eye', 175, 545); k.fillText('Layers (scan)', 690, 545); });
    const mon = new T.Group(); mon.position.set(2.15, 2.25, -2.62); mon.rotation.y = -.2; r.add(mon); add(mon, slab(1.95, 1.12, .08, .06), navy); add(mon, new T.PlaneGeometry(1.84, 1.006), new T.MeshBasicMaterial({ map: scan }), 0, 0, .05).castShadow = false; add(mon, new T.CylinderGeometry(.04, .04, .5, 12), steel, 0, 0, -.25).rotation.x = PI / 2;
    /* counter, model eye, bottles */
    for (let i = 0; i < 3; i++) { add(r, slab(.98, .84, .7, .05), white, 1.2 + i, .46, -2.6); add(r, slab(.4, .03, .04, .014), steel, 1.2 + i, .74, -2.23); } add(r, slab(3.15, .08, .8, .03), wood, 2.2, .93, -2.58); const me = eyeball(); me.g.scale.setScalar(.17); me.g.position.set(1.05, 1.32, -2.45); me.g.rotation.y = -.2; me.pupil.scale.set(.24, .24, 1); r.add(me.g); add(r, lathe([[0, 0], [.17, 0], [.17, .03], [.03, .06], [.03, .13], [0, .13]]), navy, 1.05, .97, -2.45); for (let i = 0; i < 3; i++) { add(r, new T.CylinderGeometry(.055, .055, .2, 20), [sunm, white, blue][i], 3.15 + i * .18, 1.07, -2.5); add(r, new T.ConeGeometry(.04, .1, 16), white, 3.15 + i * .18, 1.22, -2.5); }
    /* glasses on the wall */
    const fr = [C.ink, 0x8a3b12, C.blue, 0xd8432f, 0x222831, 0x14704a]; for (let j = 0; j < 3; j++) { add(r, slab(1.55, .05, .3, .02), wood, -2.75, 1.3 + j * .62, -2.86); for (let i = 0; i < 2; i++) { const g = glasses(mat(fr[j * 2 + i], { roughness: .2, clearcoat: 1 })); g.scale.setScalar(.2); g.position.set(-3.12 + i * .74, 1.43 + j * .62, -2.74); g.rotation.x = .06; r.add(g); } }
    /* stool and plant */
    const st = new T.Group(); st.position.set(2.45, 0, 1.0); r.add(st); add(st, lathe([[0, .56], [.27, .56], [.31, .6], [.31, .65], [.25, .69], [0, .69]]), sunm); add(st, new T.CylinderGeometry(.035, .035, .5, 14), steel, 0, .32); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, l = add(st, slab(.34, .04, .06, .015), steel, cos(a) * .17, .08, sin(a) * .17); l.rotation.y = -a; add(st, new T.SphereGeometry(.045, 14, 10), navy, cos(a) * .33, .045, sin(a) * .33); }
    const pl = new T.Group(); pl.position.set(-3.75, 0, -2.0); r.add(pl); add(pl, lathe([[0, 0], [.24, 0], [.33, .55], [.3, .55], [.28, .48], [0, .48]]), white); const leaf = new T.SphereGeometry(1, 24, 32), green = mat(0x2f7d4f, { roughness: .45, side: T.DoubleSide }); { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) * .55 + .55; p.setXYZ(i, p.getX(i) * .17, y, p.getZ(i) * .018 + .2 * y * y + abs(p.getX(i)) * .05); } leaf.computeVertexNormals(); }
    for (let i = 0; i < 13; i++) { const l = add(pl, leaf, green, 0, .46, 0); l.rotation.set(.28 + (i % 3) * .22, i * 2.4, 0, 'YXZ'); l.scale.setScalar(.7 + (i % 4) * .12); }
    const views = { all: [.1, 1.35, -.6, 8.4, 4.5, -.2, .22], lamp: [1.35, 1.35, .3, 2.7, 1.9, .25, .16], chair: [-1.15, 1.35, .1, 3.4, 2.9, .3, .2], chart: [-.35, 2.4, -2.9, 2.3, 1.9, .46, .03], scan: [2.1, 2.0, -2.6, 3.0, 2.2, -.12, .06] }; let now = views.all.slice();
    return { ...s, orbit: true, tick(t, dt) { const to = views[ui.spot] || views.all, f = calm ? 1 : 1 - Math.exp(-dt * 2.6); now = now.map((v, i) => mix(v, to[i], f)); const d = min(fit(s.cam, s.cam.aspect < 1.2 ? now[3] * .68 : now[3], now[4]), 15), a = clamp(now[5] + (calm ? 0 : sin(t * .28) * .12) + this.yaw, -.95, .55), e = clamp(now[6] + this.pitch * .6, .02, .8); s.cam.position.set(now[0] + sin(a) * cos(e) * d, now[1] + sin(e) * d, now[2] + cos(a) * cos(e) * d); s.cam.lookAt(now[0], now[1], now[2]); } };
  },

  doctor() {
    const s = base({ from: [-3, 5, 6], sun: 1.5 }), r = s.root, skin = mat(0xb9774f, { roughness: .5, sheen: .4, sheenColor: new T.Color(0xff9a76) }), hair = mat(0x1c1216, { roughness: .42, clearcoat: .3 }), coat = mat(0xffffff, { roughness: .62 }), scrub = mat(C.blue, { roughness: .7 }), dark = mat(0x140c10, { roughness: .1, clearcoat: 1 }), steel = metal();
    const headF = (x, y, z) => { let d = smin(egg(x, y - 1.6, z, .43, .47, .44), egg(x, y - 1.36, z - .07, .33, .3, .34), .12); d = smin(d, cone(x, y, z, [0, 1.52, .43], [0, 1.44, .5], .035, .062), .06); return smin(d, min(egg(abs(x) - .44, y - 1.5, z, .065, .11, .07)), .04); };
    const head = new T.Group(); head.position.y = 0; r.add(head); add(head, solid(headF, [-.6, .98, -.55], [.6, 2.15, .65], .03), skin); add(r, new T.CylinderGeometry(.17, .21, .5, 32), skin, 0, 1.02, -.03);
    add(head, solid((x, y, z) => { let d = egg(x, y - 1.7, z + .05, .49, .47, .49); d = smax(d, -box(x - .02, y - 1.38 + x * .12, z - .5, .4, .4, .42, .2), .07); d = smax(d, 1.42 - y + max(0, z) * .1, .06); return smin(smin(d, egg(x + .02, y - 2.24, z + .16, .21, .17, .2), .05), min(cone(x, y, z, [.2, 2.0, .24], [-.38, 1.84, .24], .12, .07), cone(x, y, z, [.2, 2.0, .24], [.43, 1.74, .16], .1, .07)), .14); }, [-.65, 1.3, -.75], [.65, 2.52, .65], .032), hair);
    const Z = (f, x, y) => { let z = 1; for (let i = 0; i < 60; i++) z -= max(f(x, y, z) * .8, .0005); return z; };
    const lids = []; for (const q of [-1, 1]) { const x = q * .155, z = Z(headF, x, 1.58), e = add(head, new T.SphereGeometry(.05, 24, 18), dark, x, 1.58, z); e.scale.set(.85, 1.1, .5); lids.push(e); add(head, new T.SphereGeometry(.013, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), x + .016, 1.602, z + .026); add(head, tube([-.075, 0, .075].map((d) => [x + d, 1.735 - abs(d) * .25 + d * q * -.15, Z(headF, x + d, 1.73) + .008]), .016, 16), hair); add(head, new T.TorusGeometry(.12, .012, 12, 48), steel, x, 1.575, z + .055).rotation.y = q * .16; add(head, tube([[q * .272, 1.59, z + .02], [q * .4, 1.59, .2], [q * .46, 1.57, .0]], .01, 20), steel); }
    add(head, tube([[-.04, 1.59, .5], [0, 1.605, .51], [.04, 1.59, .5]], .011, 10), steel); add(head, tube([-.13, -.07, 0, .07, .13].map((x) => [x, 1.29 + x * x * 2.6, Z(headF, x, 1.29) + .003]), .015, 24), mat(0x7a2f2c, { roughness: .4 }));
    const body = (g) => (x, y, z) => { const w = mix(.42, .56, span(y, -.5, .6)); let d = box(x, y - .1, z, w + g, .78 + g, .27 + g, .22); return smin(d, cone(abs(x), y, z, [.12, .84, -.02], [.5, .66, 0], .13 + g, .16 + g), .14); };
    add(r, solid(smaxed(body(0)), [-.8, -1, -.5], [.8, 1.1, .5], .036), scrub); function smaxed(f) { return (x, y, z) => smax(f(x, y, z), -(hypot(x, y - .98, z - .16) - .2), .04); }
    add(r, solid((x, y, z) => smax(smax(body(.045)(x, y, z), z > 0 ? .33 * (y + .12) - abs(x) + .012 : -1, .02), -(hypot(x, y - 1.05, z) - .27), .03), [-.85, -1, -.5], [.85, 1.1, .5], .028), coat);
    add(r, slab(.24, .03, .02, .008), mat(0xdfe3ec), .33, .3, .33); add(r, new T.CylinderGeometry(.016, .016, .2, 10), blueInk(), .3, .36, .335); function blueInk() { return mat(C.sun, { clearcoat: 1 }); }
    const arm = (f, lo, hi, m, p) => add(p, solid(f, lo, hi, .036), m); arm((x, y, z) => smin(cone(x, y, z, [.62, .6, 0], [.78, -.1, .02], .17, .14), cone(x, y, z, [.78, -.1, .02], [.66, -.85, .22], .14, .12), .06), [.35, -1.05, -.25], [1.05, .85, .45], coat, r);
    arm((x, y, z) => cone(x, y, z, [-.62, .6, 0], [-.92, .06, .1], .17, .14), [-1.15, -.2, -.25], [-.35, .85, .35], coat, r); const fore = new T.Group(); fore.position.set(-.92, .06, .1); r.add(fore); arm((x, y, z) => cone(x, y, z, [0, 0, 0], [-.12, .56, .2], .145, .125), [-.3, -.2, -.2], [.2, .75, .4], coat, fore);
    const hand = arm((x, y, z) => { let d = egg(x, y - .14, z, .115, .15, .06); [[-.085, .4], [-.03, .45], [.03, .43], [.08, .37]].forEach(([a, b]) => { d = smin(d, cone(x, y, z, [a * .8, .2, 0], [a * 1.35, b, .01], .036, .028), .03); }); return smin(smin(d, cone(x, y, z, [.07, .08, 0], [.19, .24, .03], .04, .031), .04), cone(x, y, z, [0, 0, 0], [0, -.12, -.02], .075, .08), .06); }, [-.25, -.25, -.12], [.3, .55, .14], skin, fore); hand.position.set(-.145, .7, .25);
    /* ear studs, name card on a ribbon, and the small light eye doctors use */
    for (const q of [-1, 1]) add(head, new T.SphereGeometry(.026, 16, 12), metal(0xf2c14e), q * .49, 1.42, .02);
    add(r, tube([[-.2, .98, -.14], [-.25, .86, .16], [-.14, .5, .37], [0, .14, .4], [.14, .5, .37], [.25, .86, .16], [.2, .98, -.14]], .017, 90), dark); const id = add(r, slab(.24, .32, .02, .03), mat(0xffffff, { roughness: .4 }), 0, -.02, .4); add(id, slab(.2, .06, .01, .01), scrub, 0, .1, .012); add(id, new T.CircleGeometry(.045, 24), skin, 0, .01, .013); add(id, slab(.14, .018, .006, .004), dark, 0, -.08, .012);
    add(r, new T.CylinderGeometry(.03, .034, .26, 20), dark, .43, .36, .335); add(r, new T.CylinderGeometry(.05, .04, .1, 24), steel, .43, .52, .335);
    return { ...s, look: true, tick(t) { const p = this; r.rotation.y = -.12 + p.yaw * .5; head.rotation.y = p.mx * .3; head.rotation.x = 0; const w = calm ? 0 : sin(t * 3.4) * .16 * (sin(t * .7) > -.2 ? 1 : 0); fore.rotation.z = -.05 + w; const bl = !calm && t % 4 < .13 ? .12 : 1; lids.forEach((e) => { e.scale.y = 1.1 * bl; }); r.position.y = calm ? 0 : sin(t * 1.3) * .012; const d = fit(s.cam, 2.75, 2.95), y = -.36 + d * Math.tan(s.cam.fov * PI / 360); s.cam.position.set(0, y, d); s.cam.lookAt(0, y, 0); } };
  },
};

/* ---------- running it ---------- */
function fail() { document.documentElement.classList.add('no3d'); }
function run() {
  let gl; try { gl = new T.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' }); } catch { return fail(); }
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.32; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.setScissorTest(true);
  { const e = new T.Scene(), lit = (c, k, a, b, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(a, b), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; e.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0x98a3b4, side: T.BackSide }))); lit(0xffffff, 7, 7, 5, -6, 6, 5); lit(0xfff0ea, 3.5, 3, 9, 8, 2, 4); lit(0xa8c8ff, 2, 9, 5, 0, -8, 3); lit(0xffffff, 4, 8, 2, 0, 5, -8); const p = new T.PMREMGenerator(gl); env = p.fromScene(e, .03).texture; }
  let W = 0, H = 0, clock = 0, last = 0, slow = 16, q = 1; /* q drops on weak devices */
  document.querySelectorAll('canvas[data-scene]').forEach((cv) => {
    const st = { cv, two: cv.getContext('2d'), on: false, yaw: 0, pitch: 0, mx: 0, vx: 0 }; stages.push(st);
    new IntersectionObserver((l) => { st.on = l.at(-1).isIntersecting; }, { rootMargin: '120px' }).observe(cv);
    let x, y; cv.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; cv.setPointerCapture(e.pointerId); st.drag = true; });
    cv.addEventListener('pointermove', (e) => { if (!st.drag) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; const k = cv.dataset.scene === 'room' ? -.004 : .009; st.vx = dx * k; st.yaw += dx * k; st.pitch = clamp(st.pitch + dy * abs(k), -.7, .7); });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { st.drag = false; });
  });
  addEventListener('pointermove', (e) => { const m = e.clientX / innerWidth * 2 - 1; stages.forEach((s) => { s.want = m; s.px = e.clientX; s.py = e.clientY; s.moved = performance.now(); }); }, { passive: true });
  function frame(ms) {
    requestAnimationFrame(frame); const dt = min((ms - last) / 1000, .05); last = ms; clock += dt; if (document.hidden) return;
    slow = mix(slow, dt * 1000, .04); if (slow > 30 && q > .5) { q *= .8; slow = 16; } const real = devicePixelRatio || 1, dpr = (real < 1.5 ? 2 : min(real, 2)) * q; let built = false;
    for (const s of stages) {
      if (!s.on) continue; const w = Math.round(s.cv.clientWidth * dpr), h = Math.round(s.cv.clientHeight * dpr); if (!w || !h) continue;
      if (!s.scene) { if (built) continue; built = true; slow = 0; try { Object.assign(s, make[s.cv.dataset.scene]()); s.cv.classList.add('ready'); } catch (e) { console.error(e); s.on = false; fail(); continue; } }
      if (w > W || h > H) { W = max(W, w); H = max(H, h); gl.setSize(W, H, false); } if (s.cv.width !== w || s.cv.height !== h) { s.cv.width = w; s.cv.height = h; }
      if (!s.drag) { s.yaw += s.vx; s.vx *= .94; if (s.orbit || s.look) s.yaw *= .985; s.pitch *= .97; } s.mx += ((s.want || 0) - s.mx) * .06; s.yaw = s.orbit ? clamp(s.yaw, -.6, .6) : s.yaw;
      s.cam.aspect = w / h; s.tick(calm ? 1.2 : clock, dt); if (s.spin) { s.spin.rotation.y += s.yaw + (calm ? 0 : s.mx * .12); s.spin.rotation.x += s.pitch; } s.cam.updateProjectionMatrix();
      gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.clear(); gl.render(s.scene, s.cam); s.two.clearRect(0, 0, w, h); s.two.drawImage(gl.domElement, 0, H - h, w, h, 0, 0, w, h);
    }
  }
  requestAnimationFrame(frame);
}
if (T) run(); else fail();
}
