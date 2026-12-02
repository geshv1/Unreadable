/* 3D scenes for the carousel slides (dark, restrained, one recognisable object per slide, red rim light).
   Each scene: (c) => builds into c.scene and sets the camera + the shared key / rim / fill lights.
   c = { THREE, r, scene, cam, key, rim, fill, haze, tex, S } */
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const SCENES = {};
const rng = (seed) => { let a = seed; return () => ((a = (a * 16807) % 2147483647) / 2147483647); };

function env(c) { const pm = new c.THREE.PMREMGenerator(c.r); c.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
function camAt(c, pos, look, fov = 32) { c.cam.fov = fov; c.cam.position.set(...pos); c.cam.lookAt(...look); c.cam.updateProjectionMatrix(); }
function light(l, pos, target, intensity, angle, penumbra) { l.position.set(...pos); l.target.position.set(...target); l.intensity = intensity; if (angle != null) l.angle = angle; if (penumbra != null) l.penumbra = penumbra; }
function floor(c, color = '#0e0e10', roughness = 0.35, metalness = 0.4) {
  const { THREE } = c; const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.15 }));
  f.rotation.x = -Math.PI / 2; f.receiveShadow = true; c.scene.add(f); return f;
}
function lathe(c, pts, mat, seg = 96) { const { THREE } = c; const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat); m.castShadow = m.receiveShadow = true; return m; }
function shadowed(o) { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }
function glow(c, color, alpha) { return c.tex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, `rgba(${color},${alpha})`); gr.addColorStop(1, `rgba(${color},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }
function label(c, txt, px, color, pos, h) {   // a crisp text sprite, always on top
  const { THREE } = c; const t = c.tex(512, 160, (g, w, hh) => { g.font = `800 ${px}px Archivo`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '4px'; g.fillText(txt, w / 2, hh / 2); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(h * 3.2, h, 1); s.position.set(...pos); s.renderOrder = 20; c.scene.add(s); return s;
}
// ── chess pieces (lathe profiles, unit ≈ 1)
function pawn(c, mat) { const { THREE } = c; const g = new THREE.Group();
  g.add(lathe(c, [[0, 0], [0.34, 0], [0.34, 0.06], [0.3, 0.1], [0.32, 0.13], [0.24, 0.17], [0.17, 0.24], [0.12, 0.5], [0.2, 0.53], [0.2, 0.57], [0.11, 0.6], [0.1, 0.66], [0, 0.66]], mat));
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 64, 48), mat); hd.position.y = 0.8; g.add(hd); return shadowed(g); }
function king(c, mat) { const { THREE } = c; const g = new THREE.Group();
  g.add(lathe(c, [[0, 0], [0.4, 0], [0.4, 0.07], [0.35, 0.12], [0.37, 0.15], [0.28, 0.2], [0.2, 0.3], [0.15, 0.9], [0.26, 0.95], [0.26, 1.0], [0.16, 1.03], [0.2, 1.2], [0.24, 1.32], [0.2, 1.36], [0, 1.38]], mat));
  const v = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.07), mat); v.position.y = 1.5; g.add(v);
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.07), mat); h.position.y = 1.53; g.add(h); return shadowed(g); }

// ─────────── REASON 2 · every opinion costs — a lone ivory king, surrounded by a ring of dark pawns on a black-and-oxblood board
SCENES.chess = (c) => {
  const { THREE } = c; env(c); c.scene.fog = new THREE.Fog('#050505', 5, 10);
  const board = c.tex(1024, 1024, (g, w) => { const s = w / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#18181b' : '#2b0a0f'; g.fillRect(i * s, j * s, s, s); } });
  const b = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ map: board, roughness: 0.22, metalness: 0.35, envMapIntensity: 0.25 })); b.rotation.x = -Math.PI / 2; b.receiveShadow = true; c.scene.add(b);
  const ivory = new THREE.MeshPhysicalMaterial({ color: '#e7e2d8', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.55 });
  const ebony = new THREE.MeshPhysicalMaterial({ color: '#131316', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.6 });
  const k = king(c, ivory); k.scale.setScalar(1.15); c.scene.add(k);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.35, p = pawn(c, ebony); p.scale.setScalar(0.82); p.position.set(Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25); c.scene.add(p); }
  camAt(c, [0.6, 3.0, 5.3], [0, 0.55, 0]);
  light(c.key, [0.9, 5.2, 1.6], [0, 0.6, 0], 95, 0.3, 0.7); light(c.rim, [0.2, 2.4, -3.2], [0, 0.8, 0], 45, 0.45, 0.9); c.fill.intensity = 0.25;
  c.haze.position.set(0, 1.2, -6);
};

// ─────────── REASON 3 · the witnesses — a security camera on a dark wall, its red REC light on, turned toward you
SCENES.cctv = (c) => {
  const { THREE } = c; env(c); c.scene.fog = null;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: '#0d0d0f', roughness: 0.85, metalness: 0.1 })); wall.position.z = -1.2; wall.receiveShadow = true; c.scene.add(wall);
  const redWash = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: glow(c, '200,20,35', 0.17), transparent: true, depthWrite: false })); redWash.position.set(0.6, 1.3, -1.19); c.scene.add(redWash);
  const body = new THREE.MeshStandardMaterial({ color: '#1d1e23', roughness: 0.32, metalness: 0.75, envMapIntensity: 0.6 });
  camAt(c, [-0.95, 0.75, 3.1], [0.2, 0.95, -0.3], 32);
  const H = new THREE.Group(); H.position.set(0.25, 1.12, 0.0); c.scene.add(H);
  H.lookAt(c.cam.position.x + 0.25, c.cam.position.y - 0.05, c.cam.position.z);
  const box = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.3, 0.95, 4, 0.05), body); H.add(box);
  const shield = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.035, 1.08, 2, 0.012), body); shield.position.set(0, 0.185, 0.07); H.add(shield);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 64), body); barrel.rotation.x = Math.PI / 2; barrel.position.z = 0.5; H.add(barrel);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.1, 64, 32), new THREE.MeshPhysicalMaterial({ color: '#030305', roughness: 0.02, clearcoat: 1, envMapIntensity: 1.6 })); glass.scale.z = 0.4; glass.position.z = 0.54; H.add(glass);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.02, 24, 16), new THREE.MeshStandardMaterial({ color: '#ff2a36', emissive: '#ff2a36', emissiveIntensity: 6 })); led.position.set(0.11, -0.09, 0.48); H.add(led);
  const ledGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(c, '255,40,55', 0.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); ledGlow.scale.set(0.22, 0.22, 1); ledGlow.position.copy(led.position); H.add(ledGlow);
  const pl = new THREE.PointLight('#ff2a36', 0.6, 1.2); pl.position.set(0.11, -0.09, 0.55); H.add(pl);
  shadowed(H);
  // mount: wall plate + arm to the back of the housing
  H.updateMatrixWorld(); const back = new THREE.Vector3(0, 0.05, -0.42).applyMatrix4(H.matrixWorld), plate = new THREE.Vector3(0.62, 1.42, -1.17);
  const pm = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.32, 0.05, 2, 0.015), body); pm.position.copy(plate); c.scene.add(pm);
  const len = back.distanceTo(plate), arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 24), body);
  arm.position.copy(back).add(plate).multiplyScalar(0.5); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), plate.clone().sub(back).normalize()); arm.castShadow = true; c.scene.add(arm);
  light(c.key, [-1.4, 3.6, 1.8], [0.25, 1.1, 0], 70, 0.32, 0.75); light(c.rim, [1.8, 1.9, -0.9], [0.25, 1.1, 0], 30, 0.5, 0.9); c.fill.intensity = 0.2;
  c.haze.visible = false;
};

// ─────────── REASON 4 · the quiet rivals — two wine glasses touching in a toast, lit only at their edges
SCENES.toast = (c) => {
  const { THREE } = c; env(c); c.scene.fog = null;
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false });
  const wineMat = new THREE.MeshPhysicalMaterial({ color: '#5e0812', roughness: 0.08, clearcoat: 1, envMapIntensity: 0.8 });
  const G = [[0.001, 0], [0.3, 0], [0.31, 0.012], [0.3, 0.024], [0.06, 0.045], [0.03, 0.09], [0.024, 0.68], [0.05, 0.76], [0.18, 0.86], [0.255, 1.02], [0.27, 1.2], [0.255, 1.36], [0.235, 1.46]];
  const W = [[0.001, 0.79], [0.12, 0.83], [0.22, 0.94], [0.255, 1.06], [0.001, 1.06]];
  for (const s of [-1, 1]) { const g = new THREE.Group(); const gl = lathe(c, G, glassMat, 128); gl.castShadow = false; g.add(gl); g.add(lathe(c, W, wineMat, 96));
    g.position.set(-0.54 * s, 0, 0); g.rotation.z = -0.22 * s; c.scene.add(g); }
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: glow(c, '200,20,35', 0.24), transparent: true, depthWrite: false })); halo.position.set(0, 1.2, -2.2); c.scene.add(halo);
  camAt(c, [0, 1.2, 5.4], [0, 0.42, 0], 32);
  light(c.key, [-1.2, 4.2, 2.4], [0, 1.0, 0], 60, 0.4, 0.8); light(c.rim, [0.4, 1.8, -2.6], [0, 1.1, 0], 55, 0.5, 0.9); c.fill.intensity = 0.4;
  c.haze.visible = false;
};

// ─────────── REASON 5 · the 95% rule — an iceberg in cross-section: a small lit tip, the mass in dark red water
SCENES.iceberg = (c) => {
  const { THREE } = c; c.scene.fog = null;
  const geo = new THREE.IcosahedronGeometry(1, 4), p = geo.attributes.position, v = new THREE.Vector3();
  const H = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = Math.round(v.x * 1e4), l = Math.round(v.y * 1e4), m = Math.round(v.z * 1e4);
    const n = 0.86 + 0.22 * H(k, l, m) + 0.14 * Math.sin(v.x * 3.1 + v.y * 2.3) + 0.1 * Math.cos(v.z * 4 - v.y); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const ice = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#d4dde6', roughness: 0.5, metalness: 0.05, flatShading: true }));
  ice.scale.set(1.55, 2.3, 1.4); ice.position.y = -2.0; ice.rotation.y = 0.4; ice.castShadow = true; c.scene.add(ice);
  const water = new THREE.Mesh(new THREE.BoxGeometry(18, 7, 9), new THREE.MeshBasicMaterial({ color: '#2c0409', transparent: true, opacity: 0.6, depthWrite: false })); water.position.set(0, -3.5, 0); c.scene.add(water);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.018), new THREE.MeshBasicMaterial({ color: '#ff4652' })); line.position.set(0, 0, 4.51); c.scene.add(line);
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.035, depthWrite: false })); sheen.rotation.x = -Math.PI / 2; sheen.position.y = 0.002; c.scene.add(sheen);
  const under = new THREE.PointLight('#ff2a36', 9, 9, 1.4); under.position.set(0.5, -2.2, 3); c.scene.add(under);
  label(c, '5%', 96, '#F1EFEA', [1.85, 0.3, 1.5], 0.36); label(c, '95%', 96, '#ff5560', [2.1, -1.55, 1.5], 0.36);
  camAt(c, [0, 0.45, 11.5], [0, -0.85, 0], 32);
  light(c.key, [-2.2, 6.5, 4.5], [0, 0.2, 0], 160, 0.28, 0.7); light(c.rim, [1.5, 2.5, -4], [0, 0.3, 0], 30, 0.5, 0.9); c.fill.intensity = 0.3;
  c.haze.position.set(0, 0.6, -7); c.haze.scale.set(1.3, 1.1, 1);
};

// ─────────── REASON 6 · private by default — a heavy gunmetal padlock, its keyhole glowing red
SCENES.padlock = (c) => {
  const { THREE } = c; env(c); c.scene.fog = new THREE.Fog('#050505', 5, 11); floor(c, '#0d0d0f', 0.3, 0.5);
  const gun = new THREE.MeshStandardMaterial({ color: '#202127', roughness: 0.3, metalness: 0.92, envMapIntensity: 0.75 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#c9ccd3', roughness: 0.16, metalness: 1, envMapIntensity: 1.1 });
  const L = new THREE.Group(); L.rotation.y = -0.38; c.scene.add(L);
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.92, 0.38, 6, 0.09), gun); body.position.y = 0.46; L.add(body);
  for (const x of [-0.33, 0.33]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.4, 48), chrome); leg.position.set(x, 1.1, 0); L.add(leg); }
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.058, 32, 96, Math.PI), chrome); arc.position.y = 1.3; L.add(arc);
  const hot = new THREE.MeshStandardMaterial({ color: '#2a0004', emissive: '#ff1f30', emissiveIntensity: 2.2 });
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 48), hot); hole.rotation.x = Math.PI / 2; hole.position.set(0, 0.56, 0.191); L.add(hole);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.17, 0.02), hot); slot.position.set(0, 0.45, 0.191); L.add(slot);
  const kg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(c, '255,40,55', 0.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); kg.scale.set(0.5, 0.5, 1); kg.position.set(0, 0.52, 0.22); L.add(kg);
  const pl = new THREE.PointLight('#ff2a36', 0.8, 1.6); pl.position.set(0, 0.5, 0.45); L.add(pl);
  shadowed(L);
  camAt(c, [0.95, 1.25, 4.2], [0, 0.62, 0], 32);
  light(c.key, [-1.2, 4.8, 2.2], [0, 0.6, 0], 85, 0.32, 0.75); light(c.rim, [0.6, 2.2, -2.8], [0, 0.8, 0], 45, 0.45, 0.9); c.fill.intensity = 0.25;
  c.haze.position.set(0, 1.2, -6);
};

// ─────────── REASON 7 · let them find out — a black envelope sealed with red wax, a fountain pen beside it
SCENES.seal = (c) => {
  const { THREE } = c; env(c); c.scene.fog = new THREE.Fog('#050505', 4, 9); floor(c, '#0c0c0e', 0.45, 0.3);
  const top = c.tex(1024, 662, (g, w, h) => { g.fillStyle = '#0f0f11'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.5, h * 0.48); g.lineTo(w, h); g.stroke();
    const gr = g.createLinearGradient(0, 0, 0, h * 0.55); gr.addColorStop(0, '#18181b'); gr.addColorStop(1, '#0d0d0f'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w * 0.5, h * 0.55); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.5, h * 0.55); g.lineTo(w, 0); g.stroke(); });
  const side = new THREE.MeshStandardMaterial({ color: '#101012', roughness: 0.7, envMapIntensity: 0.08 });
  const E = new THREE.Group(); E.rotation.y = 0.22; c.scene.add(E);
  const env1 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.02, 1.1), [side, side, new THREE.MeshStandardMaterial({ map: top, roughness: 0.75, envMapIntensity: 0.08 }), side, side, side]); env1.position.y = 0.01; E.add(env1);
  // the wax: a wobbly extruded blob + an embossed top disk
  const sh = new THREE.Shape(), rr = rng(5);
  for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2, rad = 0.19 * (1 + 0.07 * Math.sin(a * 5 + 0.4) + 0.04 * Math.sin(a * 11) + (i < 64 ? 0.03 * (rr() - 0.5) : 0)); const x = Math.cos(a) * rad, y = Math.sin(a) * rad; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const waxMat = new THREE.MeshPhysicalMaterial({ color: '#9a0c18', roughness: 0.32, clearcoat: 0.6, envMapIntensity: 0.5 });
  const wax = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.02, bevelSegments: 5, curveSegments: 12 }), waxMat);
  wax.rotation.x = -Math.PI / 2; wax.position.set(0, 0.04, 0.08); E.add(wax);
  const emb = c.tex(512, 512, (g, w, h) => { const gr = g.createRadialGradient(w * 0.42, h * 0.38, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#c41a28'); gr.addColorStop(1, '#7a0812'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5e0610'; g.lineWidth = 16; g.beginPath(); g.arc(w / 2, h / 2, w * 0.4, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,120,130,0.35)'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2 - 3, h / 2 - 3, w * 0.4 - 9, 3.3, 5.6); g.stroke();
    g.font = 'italic 600 300px "Cormorant Garamond"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#560510'; g.fillText('G', w / 2 + 6, h / 2 + 14); g.fillStyle = '#d0303d'; g.fillText('G', w / 2 - 2, h / 2 + 6); });
  const capMat = new THREE.MeshPhysicalMaterial({ map: emb, roughness: 0.35, clearcoat: 0.6, envMapIntensity: 0.4 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.008, 64), [waxMat, capMat, waxMat]); cap.position.set(0, 0.083, 0.08); cap.rotation.y = -0.22; E.add(cap);
  // the pen
  const pen = new THREE.Group(); pen.position.set(-0.55, 0.035, 0.75); pen.rotation.set(0, 0.5, Math.PI / 2); c.scene.add(pen);
  const lac = new THREE.MeshPhysicalMaterial({ color: '#0c0c0e', roughness: 0.15, clearcoat: 1, envMapIntensity: 0.8 }), ch = new THREE.MeshStandardMaterial({ color: '#d8c38f', roughness: 0.2, metalness: 1, envMapIntensity: 1 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.75, 48), lac); pen.add(barrel);
  const capP = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.035, 0.42, 48), lac); capP.position.y = 0.55; pen.add(capP);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.0375, 0.03, 48), ch); band.position.y = 0.36; pen.add(band);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.3, 0.016), ch); clip.position.set(0.042, 0.6, 0); pen.add(clip);
  shadowed(E); shadowed(pen);
  camAt(c, [0.45, 2.75, 2.25], [0, 0.0, 0.05], 32);
  light(c.key, [-0.8, 4.6, 1.8], [0, 0, 0.1], 55, 0.26, 0.75); light(c.rim, [0.3, 1.6, -2.6], [0, 0.1, 0], 35, 0.5, 0.9); c.fill.intensity = 0.2;
  c.haze.position.set(0, 0.6, -5);
};

// ─────────── CTA · the quiz — a pawn before an arched mirror that holds a king (who you are when no one's watching)
SCENES.mirror = (c) => {
  const { THREE } = c; env(c); c.scene.fog = new THREE.Fog('#050505', 5, 11); floor(c, '#0c0c0e', 0.3, 0.45);
  const arch = (w, hgt, r) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, hgt); s.absarc(0, hgt, r, 0, Math.PI, false); s.lineTo(-w, 0); return s; };
  const outer = arch(0.78, 1.6, 0.78), inner = new THREE.Path(); inner.moveTo(-0.66, 0.1); inner.lineTo(0.66, 0.1); inner.lineTo(0.66, 1.6); inner.absarc(0, 1.6, 0.66, 0, Math.PI, false); inner.lineTo(-0.66, 0.1); outer.holes.push(inner);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#151518', roughness: 0.3, metalness: 0.6, envMapIntensity: 0.5 });
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 64 }), frameMat); frame.position.set(0.38, 0, -0.85); frame.castShadow = true; c.scene.add(frame);
  const back = c.tex(512, 900, (g, w, h) => { g.fillStyle = '#0a0102'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w * 0.55, h * 0.42, 10, w * 0.55, h * 0.42, w * 0.75); gr.addColorStop(0, 'rgba(210,25,40,0.95)'); gr.addColorStop(1, 'rgba(60,0,6,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.05)'; g.beginPath(); g.moveTo(w * 0.55, 0); g.lineTo(w * 0.85, 0); g.lineTo(w * 0.2, h); g.lineTo(w * 0.05, h); g.closePath(); g.fill(); });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 2.3), new THREE.MeshBasicMaterial({ map: back })); glass.position.set(0.38, 1.15, -0.86); c.scene.add(glass);
  const ebony = new THREE.MeshPhysicalMaterial({ color: '#141417', roughness: 0.2, clearcoat: 1, envMapIntensity: 0.55 }), slate = new THREE.MeshPhysicalMaterial({ color: '#2c2c31', roughness: 0.22, clearcoat: 1, envMapIntensity: 0.6 });
  const k = king(c, ebony); k.scale.setScalar(1.08); k.position.set(0.4, 0.1, -0.74); c.scene.add(k);
  const p = pawn(c, slate); p.scale.setScalar(1.45); p.position.set(-0.55, 0, 0.45); c.scene.add(p);
  const inside = new THREE.PointLight('#ff2a36', 3, 2.2); inside.position.set(0.4, 1.3, -0.45); c.scene.add(inside);
  camAt(c, [-0.15, 1.4, 5.0], [0.05, 0.85, 0], 34);
  light(c.key, [-1.6, 4.8, 2.2], [-0.3, 0.6, 0], 85, 0.36, 0.75); light(c.rim, [1.6, 2.4, -2.2], [0, 0.9, 0], 25, 0.5, 0.9); c.fill.intensity = 0.25;
  c.haze.visible = false;
};

// ─────────── CTA · the book — the real cover on a standing hardback, red glow behind
SCENES.book = async (c) => {
  const { THREE } = c; env(c); c.scene.fog = new THREE.Fog('#050505', 5, 11); floor(c, '#0c0c0e', 0.28, 0.5);
  const cover = await new THREE.TextureLoader().loadAsync('../assets/cover-unreadable.jpg'); cover.colorSpace = THREE.SRGBColorSpace; cover.anisotropy = 16;
  const pages = c.tex(64, 512, (g, w, h) => { g.fillStyle = '#d9d4c8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.12)'; for (let x = 2; x < w; x += 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
  const dark = new THREE.MeshStandardMaterial({ color: '#0f0f11', roughness: 0.5, envMapIntensity: 0.2 });
  const W = 1.0, Hh = W * 1040 / 643, D = 0.15;
  const front = new THREE.MeshStandardMaterial({ map: cover, roughness: 0.42, emissiveMap: cover, emissive: '#ffffff', emissiveIntensity: 0.22 });
  const B = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, D), [new THREE.MeshStandardMaterial({ map: pages, roughness: 0.9 }), dark, new THREE.MeshStandardMaterial({ map: pages, roughness: 0.9 }), dark, front, dark]);
  B.position.set(0, Hh / 2 + 0.002, 0); B.rotation.y = -0.32; B.castShadow = B.receiveShadow = true; c.scene.add(B);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: glow(c, '200,20,35', 0.45), transparent: true, depthWrite: false })); halo.position.set(0.1, 1.0, -1.6); c.scene.add(halo);
  camAt(c, [0.4, 0.95, 4.7], [0, 0.4, 0], 34);
  light(c.key, [1.4, 3.6, 3.2], [0, 0.8, 0], 75, 0.35, 0.8); light(c.rim, [-0.6, 2.2, -2.4], [0, 0.9, 0], 40, 0.5, 0.9); c.fill.intensity = 0.25;
  c.haze.visible = false;
};
