/* How I work, Tools and Contact: one dark 3D world that carries on from the Services hall.
   1. Page part: steps follow the scroll, buttons jump to a step. Works without 3D, over still pictures.
   2. 3D part: three scenes drawn by one renderer on the fixed #scene canvas, only while they are on screen.
   Uses the theme and movement settings from script.js and the standing person from services/figure.js. */
{
  const canvas = document.getElementById("scene"), $$ = (s) => [...document.querySelectorAll(s)];
  const parts = ["process", "stack", "contact"].map((id) => { const section = document.getElementById(id); return { id, section, stage: section.querySelector(".l-stage"), copy: section.querySelector(".l-copy"), foot: section.querySelector(".l-list, .l-reach"), items: [...section.querySelectorAll(".l-list > li")], i: -1, s: 0, f: 0, fit: null }; });
  const upright = matchMedia("(max-aspect-ratio: 11/10), (max-width: 760px)"), openForm = document.querySelector("#contact [data-open-form]");
  let scenes = null, pressed = -99, time = 0, mouse = null;

  /* ---------- Page part ---------- */
  const seek = (p, i) => { const r = p.section.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - p.stage.offsetHeight) * i / (p.items.length - 1), behavior: still ? "instant" : "smooth" }); };
  // On upright screens the scene fits between the words above and below
  const measure = () => { for (const p of parts) { const s = p.stage.getBoundingClientRect(); p.fit = [(p.copy.getBoundingClientRect().bottom - s.top) / s.height, (p.foot.getBoundingClientRect().top - s.top) / s.height]; } };
  const follow = () => {
    for (const p of parts) {
      if (!p.items.length) continue;
      const box = p.section.getBoundingClientRect();
      p.f = clamp(-box.top / Math.max(1, box.height - p.stage.offsetHeight)) * (p.items.length - 1);
      if (upright.matches && box.top <= 1 && box.top > -innerHeight * 0.4) { clearTimeout(p.settle); clearTimeout(p.rest); p.settle = setTimeout(measure, 120); p.rest = setTimeout(measure, 900); } // once the words have finished sliding in
      const i = Math.round(p.f);
      if (i === p.i) continue;
      p.i = i; p.stage.classList.toggle("last", i === p.items.length - 1);
      p.items.forEach((li, k) => { li.classList.toggle("on", k === i); if (k === i) li.querySelector("button").setAttribute("aria-current", "step"); else li.querySelector("button").removeAttribute("aria-current"); });
      if (upright.matches) measure();
    }
  };
  for (const p of parts) p.items.forEach((li, i) => li.querySelector("button").addEventListener("click", () => seek(p, i)));
  openForm.addEventListener("click", () => { pressed = time; });
  addEventListener("scroll", follow, { passive: true }); addEventListener("resize", () => { follow(); measure(); }); follow(); measure(); document.fonts?.ready.then(measure);
  const stills = $$(".l-still"), tintStills = () => { for (const s of stills) s.style.filter = isOriginal() ? "" : `hue-rotate(${look.hue}deg) saturate(${look.vivid})`; }; addEventListener("look", tintStills); tintStills();

  let begun = false; const start = () => { if (begun) return; begun = true; near.disconnect(); build().catch((error) => { console.warn("3D sections unavailable:", error.message); canvas.remove(); }); }, near = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) start(); }, { rootMargin: "7000px 0px" }); setTimeout(start, 2700); // right after the opening animation
  for (const p of parts) near.observe(p.section);

  /* ---------- 3D part ---------- */
  async function build() {
    const THREE = await import("three"), { mergeVertices } = await import("three/addons/utils/BufferGeometryUtils.js");
    await Promise.race([Promise.all([document.fonts.load('720 80px "Archivo"'), document.fonts.load('660 80px "Archivo"')]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setClearColor(0, 0);
    // Building is done in short turns, in the moments between scrolling, unless the sections are nearly in view
    let moved = 0; addEventListener("scroll", () => { moved = performance.now(); }, { passive: true });
    const breathe = async () => { const from = performance.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms)); await wait(0); while (performance.now() - moved < 160 && performance.now() - from < 600 && parts[0].section.getBoundingClientRect().top > innerHeight * 1.5) await wait(40); };
    const prints = [], tints = [], tents = [];

    /* ---------- Tools and materials ---------- */
    const TAU = Math.PI * 2, ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, part = (a, b, t) => ease((t - a) / (b - a)), go = (a, b, rate, dt) => mix(a, b, 1 - Math.exp(-rate * dt));
    const C = { bottle: "#0a231b", deep: "#06150f", green: "#0b7a4f", leaf: "#16a26c", mint: "#a6e8c5", glow: "#5cf2b4", coral: "#ff6a45", ivory: "#f3f4ec", graphite: "#20292a" };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // Drawn surfaces. "green" ones are drawn again in the chosen theme colour
    const paint = (w, h, draw, color = true, green = false) => { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), x = c.getContext("2d", { willReadFrequently: green }), t = new THREE.CanvasTexture(c); const all = () => { x.clearRect(0, 0, w, h); draw(x, w, h); if (green && !isOriginal()) { const data = x.getImageData(0, 0, w, h), d = data.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) [d[i], d[i + 1], d[i + 2]] = shiftColor(d[i], d[i + 1], d[i + 2]); x.putImageData(data, 0, 0); } t.needsUpdate = true; }; all(); if (green) prints.push(all); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const grain = paint(256, 256, (c) => { const d = c.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 150 + rnd() * 105; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); }, false);
    const brushed = paint(512, 512, (c) => { c.fillStyle = "#c4c4c4"; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const v = 130 + rnd() * 125; c.fillStyle = `rgba(${v},${v},${v},.35)`; c.fillRect(rnd() * 512 - 100, rnd() * 512, 120 + rnd() * 380, 1); } }, false);
    for (const t of [grain, brushed]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    grain.repeat.set(3, 3);
    const phys = (o) => new THREE.MeshPhysicalMaterial(o);
    const mat = {
    satin: (color, o) => phys({ color, roughness: 0.52, roughnessMap: grain, bumpMap: grain, bumpScale: 0.12, clearcoat: 0.15, clearcoatRoughness: 0.5, ...o }),
    gloss: (color, o) => phys({ color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, ...o }),
    metal: (color, o) => phys({ color, metalness: 1, roughness: 0.42, roughnessMap: brushed, ...o }),
    chrome: (color = "#e9eeee", o) => phys({ color, metalness: 1, roughness: 0.09, ...o }),
    light: (color, power = 1.6) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.color.multiplyScalar(power); return m; },
    };

    // A box whose corners are truly round, with room to reshape it (keycaps, slabs, housings)
    const boxes = new Map();
    function box(w, h, d, r = 0.08, n = 8) {
    n = Math.min(n, 8); const key = [w, h, d, r, n].join(); if (boxes.has(key)) return boxes.get(key);
    const g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, half = [w / 2, h / 2, d / 2], v = [0, 0, 0]; r = Math.min(r, ...half);
    for (let i = 0; i < p.count; i++) {
    for (let k = 0; k < 3; k++) { const u = p.getComponent(i, k), a = Math.abs(u), inner = half[k] - r; v[k] = Math.sign(u) * (a <= 0.25 ? a / 0.25 * inner : inner + (a - 0.25) / 0.25 * r); }
    const q = v.map((x, k) => clamp(x, -(half[k] - r), half[k] - r)), e = v.map((x, k) => x - q[k]), l = Math.hypot(...e), on = v.map((x, k) => Math.abs(x) > half[k] - 1e-5);
    if (l > 1e-6 && on.some(Boolean)) { const m = Math.max(...e.map(Math.abs)); for (let k = 0; k < 3; k++) v[k] = q[k] + e[k] / l * (m > 0 ? r : 0); }
    p.setXYZ(i, ...v);
    }
    g.deleteAttribute("normal"); const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) + p.getZ(i); uv[i * 2 + 1] = p.getY(i) + p.getZ(i) * 0.5; }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); boxes.set(key, m); return m;
    }
    const lathe = (pts, n = 72) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
    const disc = (r, h, b = 0.05, n = 80) => { const p = [[0, h / 2]]; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([r - b + Math.sin(a) * b, h / 2 - b + Math.cos(a) * b]); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([r - b + Math.cos(a) * b, -h / 2 + b - Math.sin(a) * b]); } p.push([0, -h / 2]); return lathe(p.reverse(), n); };
    const add = (parent, geo, material, x = 0, y = 0, z = 0, o = {}) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...[].concat(o.s, o.s, o.s).slice(0, 3)); m.castShadow = o.cast ?? !(material.transmission > 0 || material.isMeshBasicMaterial); m.receiveShadow = o.get ?? !material.isMeshBasicMaterial; parent.add(m); return m; };
    const rod = (parent, a, b, r, material) => { a = new THREE.Vector3(...a); b = new THREE.Vector3(...b); const m = add(parent, new THREE.CapsuleGeometry(r, a.distanceTo(b), 8, 20), material); m.position.lerpVectors(a, b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return m; };
    const extrude = (pts, depth, bevel = 0.05) => { const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 32 }); g.translate(0, 0, -depth / 2); return g; };

    const glowMap = paint(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
    const glow = (parent, color, size, opacity, x = 0, y = 0, z = 0) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); s.position.set(x, y, z); parent.add(s); return s; };
    const dust = (parent, n, size, color, spread, opacity = 0.7) => { const v = []; for (let i = 0; i < n; i++) v.push((rnd() - 0.5) * spread[0], (rnd() - 0.5) * spread[1], (rnd() - 0.5) * spread[2]); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glowMap, size, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); parent.add(p); return p; };
    const label = (text, { size = 80, weight = 700, color = "#fff", pad = 24, width, stretch = "semi-expanded" } = {}) => { const c = document.createElement("canvas").getContext("2d"), font = `${weight} ${size}px Archivo, sans-serif`; c.font = font; try { c.fontStretch = stretch; } catch {} const w = width || Math.ceil(c.measureText(text).width) + pad * 2, h = size * 1.5; const t = paint(w, h, (x) => { x.font = font; try { x.fontStretch = stretch; } catch {} x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = color; x.fillText(text, w / 2, h * 0.54, w - pad); }); t.ratio = w / h; return t; };
    const decal = (parent, map, h, x, y, z, o = {}) => add(parent, new THREE.PlaneGeometry(h * map.ratio, h), o.lit ? new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }) : new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), x, y, z, { cast: false, ...o });

    // Light tents: the soft panels that realistic reflections are made of
    const pmrem = new THREE.PMREMGenerator(renderer);
    function tent(room, panels) {
    const s = new THREE.Scene(); s.background = new THREE.Color(room);
    for (const [color, power, w, h, x, y, z] of panels) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(shiftHex(color.slice(1))).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    const target = pmrem.fromScene(s, 0.015); tents.push(target); return target.texture;
    }
    const backdrop = (inner, outer, cx = 0.5, cy = 0.45, extra) => paint(1024, 640, (c, w, h) => { const g = c.createRadialGradient(cx * w, cy * h, 0, cx * w, cy * h, w * 0.75); g.addColorStop(0, inner); g.addColorStop(1, outer); c.fillStyle = g; c.fillRect(0, 0, w, h); if (extra) extra(c, w, h); const d = c.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - 0.5) * 3; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } c.putImageData(d, 0, 0); }, true, true);
    const sun = (scene, color, power, pos, area = 6, size = 2048) => { const l = new THREE.DirectionalLight(color, power); l.position.set(...pos); l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 0.5, far: 40 }); l.shadow.radius = 5; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; scene.add(l, l.target); return l; };
    const stage = ({ background, env, envPower = 1, fov = 32 }) => { const scene = new THREE.Scene(); scene.background = background; scene.environment = env; scene.environmentIntensity = envPower; return { scene, cam: new THREE.PerspectiveCamera(fov, 1, 0.1, 120) }; };



    const lights = ["#010403", [["#cfe9ff", 4, 6, 1.2, 0, 8, 1], ["#ffffff", 5, 0.8, 8, -8, 2, 2], ["#5cf2b4", 5, 1.0, 8, 8, 2, 0], ["#2fd693", 2.4, 9, 1, 0, 0, -9], ["#ffb79c", 0.5, 0.8, 5, 6, 0, 6], ["#ffffff", 2.5, 4, 0.4, 0, 5, 8]]], env = tent(...lights);
    const back = backdrop("#0b4a35", "#010403", 0.5, 0.62, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#010403"); g.addColorStop(0.55, "rgba(1,4,3,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const steel = mat.metal("#6b7977", { roughness: 0.5 }), dark = mat.metal("#1d2524", { roughness: 0.48 }), black = mat.satin("#0b1110", { roughness: 0.6 }), chrome = mat.chrome("#cfd9d6"), ivory = mat.satin("#edeee6"), green = mat.gloss("#0c6d49"), coral = mat.gloss(C.coral), lit = mat.light("#35e29c", 1.25), hot = mat.light(C.coral, 1.25), white = mat.light("#e9fff5", 1.5);
    const fadeOut = paint(512, 512, (c) => { const g = c.createRadialGradient(256, 256, 90, 256, 256, 256); g.addColorStop(0, "#fff"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, 512, 512); }, false), rack = mat.satin("#2b3435", { roughness: 0.5, metalness: 0.35, clearcoat: 0.3 }), floorMat = mat.metal("#141b1a", { roughness: 0.42, transparent: true, alphaMap: fadeOut }), beamMat = (color, a) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: new THREE.Color(color) }, a: { value: a } }, vertexShader: "varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}", fragmentShader: "uniform vec3 k;uniform float a;varying vec2 u;varying vec3 n,v;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(k,a*e*pow(u.y,1.6));}" });
    const beam = (s, color, a, pos, rx, rz, len = 9, r = 1.5) => { const g = new THREE.ConeGeometry(r, len, 48, 1, true); g.translate(0, -len / 2, 0); const m = new THREE.Mesh(g, beamMat(color, a)); m.position.set(...pos); m.rotation.set(rx, 0, rz); s.add(m); return m; };
    const plates = (s, r, y = 0, ground = floorMat, ink = "#0f3d2d") => { add(s, new THREE.CircleGeometry(r, 96), ground, 0, y, 0, { r: [-Math.PI / 2, 0, 0] }); const line = new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.4 }), v = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; v.push(new THREE.Vector3(Math.sin(a) * 3.4, y + 0.004, Math.cos(a) * 3.4), new THREE.Vector3(Math.sin(a) * r * 0.55, y + 0.004, Math.cos(a) * r * 0.55)); } for (const q of [4.4, 6, 8]) for (let i = 0; i < 96; i++) for (const k of [0, 1]) v.push(new THREE.Vector3(Math.sin((i + k) / 96 * TAU) * q, y + 0.004, Math.cos((i + k) / 96 * TAU) * q)); s.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(v), line)); };

    // How I Work stands in a white studio, so its light is white and nothing in it relies on glowing in the dark
    const studio = ["#dfe8e3", [["#ffffff", 3, 8, 3, 0, 8, 1], ["#ffffff", 2.4, 1.6, 8, -8, 2, 2], ["#ffffff", 2, 1.6, 8, 8, 2, 0], ["#0f4a35", 1, 1.2, 8, -4, 1, 8], ["#0f4a35", 1, 1.2, 8, 5, 1, -7]]], day = tent(...studio);
    // How I Work: a laptop builds a website, from the first questions to the finished page going live
    const p = stage({ background: new THREE.Color("#ffffff"), env: day, envPower: 0.75 }); plates(p.scene, 16, 0, new THREE.ShadowMaterial({ color: "#0b3a2a", opacity: 0.24 }), "#b5d6c6"); sun(p.scene, "#ffffff", 2.3, [-4.5, 9, 6], 6, 1024); const screenLight = new THREE.PointLight(C.glow, 0, 6); p.scene.add(screenLight);
    {
    const pop = (t) => { t = clamp(t); return t === 0 ? 0 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; }; // arrives with a small overshoot
const PW = 1600, PH = 1000, INK = "#0f231b", GREEN = "#0b7a4f", MINT = "#a6e8c5", CORAL = "#ff6a45";
// Colours set on these canvases follow the chosen theme, and still ones are drawn again when it changes
    const hues = new Map(), tone3 = (v) => { if (typeof v !== "string" || isOriginal()) return v; if (!hues.has(v)) { let h = v.slice(1); if (h.length === 3) h = [...h].map((q) => q + q).join(""); hues.set(v, `rgb(${shiftColor(...[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))).join(" ")} / ${h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1})`); } return hues.get(v); };
    const surface = (w, h, draw) => { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), x = c.getContext("2d"), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; for (const k of ["fillStyle", "strokeStyle"]) { const own = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, k); Object.defineProperty(x, k, { get: () => own.get.call(x), set: (v) => own.set.call(x, tone3(v)) }); } if (draw) { const all = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); draw(x); t.needsUpdate = true; }; all(); prints.push(all); } return { c, x, t }; };
const round = (x, l, t, w, h, r) => { x.beginPath(); x.roundRect(l, t, w, h, r); };
const font = (x, size, weight = 700) => { x.font = `${weight} ${size}px Archivo, sans-serif`; try { x.fontStretch = "semi-expanded"; } catch {} };
function picture(x, l, t, w, h, r) { // a small landscape
  x.save(); round(x, l, t, w, h, r); x.clip(); const g = x.createLinearGradient(0, t, 0, t + h); g.addColorStop(0, tone3("#bff0d6")); g.addColorStop(1, tone3("#f6fbf4")); x.fillStyle = g; x.fillRect(l, t, w, h);
  x.fillStyle = CORAL; x.beginPath(); x.arc(l + w * .7, t + h * .34, h * .13, 0, 7); x.fill();
  for (const [c, y, a] of [["#6fcf9f", .6, .1], ["#23996a", .73, -.09], ["#0c5a3e", .87, .06]]) { x.fillStyle = c; x.beginPath(); x.moveTo(l, t + h); for (let i = 0; i <= 24; i++) x.lineTo(l + w * i / 24, t + h * (y + Math.sin(i / 24 * 6 + a * 40) * a)); x.lineTo(l + w, t + h); x.fill(); } x.restore();
}
// Each block: place, and how it looks when finished
const text = (x, s, l, t, size, color = INK, weight = 700) => { font(x, size, weight); x.fillStyle = color; x.textBaseline = "top"; x.textAlign = "left"; x.fillText(s, l, t); };
const lines = (x, l, t, w, n, gap = 30, color = "#0f231b45") => { x.fillStyle = color; for (let i = 0; i < n; i++) { round(x, l, t + i * gap, w * [1, .92, .6][i % 3], 12, 6); x.fill(); } };
const blocks = [
  { at: [70, 50, 1460, 80], done(x, l, t, w) { x.fillStyle = GREEN; round(x, l, t + 14, 52, 52, 15); x.fill(); text(x, "Your brand", l + 72, t + 22, 36); for (let i = 0; i < 3; i++) lines(x, l + w - 610 + i * 130, t + 34, 84, 1); x.fillStyle = INK; round(x, l + w - 190, t + 8, 190, 64, 32); x.fill(); text(x, "Contact", l + w - 157, t + 24, 32, "#fff", 620); } },
  { at: [70, 190, 720, 250], done(x, l, t) { text(x, "Your idea,", l, t, 122); text(x, "now live.", l, t + 122, 122, GREEN); } },
  { at: [70, 470, 640, 90], done(x, l, t, w) { lines(x, l, t + 14, w, 3, 32); } },
  { at: [70, 590, 300, 86], tilt: true, done(x, l, t, w, h) { x.fillStyle = CORAL; round(x, l, t, w, h, h / 2); x.fill(); text(x, "Get started", l + 52, t + 23, 37, "#3a0f03"); } },
  { at: [850, 180, 680, 500], done(x, l, t, w, h) { picture(x, l, t, w, h, 36); } },
  ...[0, 1, 2].map((i) => ({ at: [70 + i * 500, 740, 460, 200], done(x, l, t, w, h) { x.fillStyle = ["#e2f6ea", "#0c4a36", "#e2f6ea"][i]; round(x, l, t, w, h, 28); x.fill(); x.fillStyle = [GREEN, MINT, CORAL][i]; round(x, l + 34, t + 36, 62, 62, i === 1 ? 31 : 18); x.fill(); lines(x, l + 126, t + 46, 250, 2, 32, i === 1 ? "#ffffffb0" : "#0f231b70"); lines(x, l + 34, t + 132, 380, 1, 30, i === 1 ? "#ffffff55" : "#0f231b35"); } })),
];
const code = [["<section", "k"], ["  class=\"hero\">", "s"], ["  <h1>Your idea,", "t"], ["    now live.</h1>", "t"], ["  <Button go />", "c"], ["</section>", "k"], ["", "t"], ["const site =", "k"], ["  await build({", "t"], ["  fast: true,", "s"], ["  secure: true,", "s"], ["  mobile: true", "s"], ["});", "t"], ["", "t"], ["ai.learn(users);", "c"], ["db.save(orders);", "t"], ["test(everyPage);", "c"], ["export default site;", "k"]], tone = { k: "#7cf0bd", s: "#ffc3a8", t: "#e8f5ee", c: "#ffe08a" };

function page(x, s) {
  const plan = part(.35, .62, s), colour = part(1.3, 2.35, s), fixed = part(2.74, 2.96, s);
  x.fillStyle = "#fbfdfa"; x.fillRect(0, 0, PW, PH);
  if (colour < 1) { x.globalAlpha = 1 - colour; x.fillStyle = "#0c4a36"; x.fillRect(0, 0, PW, PH); x.strokeStyle = "#8cffd01f"; x.lineWidth = 2; x.beginPath(); for (let i = 40; i < PW; i += 40) { x.moveTo(i, 0); x.lineTo(i, PH); if (i < PH) { x.moveTo(0, i); x.lineTo(PW, i); } } x.stroke(); x.globalAlpha = 1; }
  blocks.forEach((b, i) => {
    const [l, t, w, h] = b.at, seen = part(.5 + i * .055, .68 + i * .055, s) * plan, full = ease(clamp(colour * 2.1 - i / blocks.length * 1.1)); if (!seen) return;
    x.save(); x.translate(l + w / 2, t + h / 2); if (b.tilt) { x.rotate((1 - fixed) * full * -.13); x.translate((1 - fixed) * full * 26, (1 - fixed) * full * 12); } x.scale(.7 + seen * .3, .7 + seen * .3); x.translate(-l - w / 2, -t - h / 2);
    if (full < 1) { x.globalAlpha = seen * (1 - full); x.fillStyle = "#8cffd018"; x.strokeStyle = "#a9ffdc"; x.lineWidth = 5; round(x, l, t, w, h, 18); x.fill(); x.stroke(); x.lineWidth = 2.5; x.beginPath(); x.moveTo(l + 8, t + 8); x.lineTo(l + w - 8, t + h - 8); x.moveTo(l + w - 8, t + 8); x.lineTo(l + 8, t + h - 8); x.stroke(); }
    if (full > 0) { x.globalAlpha = full; b.done(x, l, t, w, h); } x.restore();
  });
}
const SIZE = .6, screen = surface(PW * SIZE, PH * SIZE); screen.t.generateMipmaps = false; screen.t.minFilter = THREE.LinearFilter;
function drawScreen(s, time) {
  const { x } = screen, open = part(1.05, 1.4, s) * (1 - part(2.45, 2.75, s)), on = part(.3, .55, s), P = 640 * open;
  x.setTransform(SIZE, 0, 0, SIZE, 0, 0); x.fillStyle = "#07170f"; x.fillRect(0, 0, PW, PH);
  // The page makes room for the code editor while it is being developed
  const k = 1 - open * .4; x.save(); x.translate(P, PH * (1 - k) / 2); x.scale(k, k); round(x, 0, 0, PW, PH, 40 * open); x.clip(); page(x, s); x.restore();
  if (open > .01) { x.save(); x.translate(P - 640, 0); x.fillStyle = "#081a13"; x.fillRect(0, 0, 620, PH); ["#ff6a45", "#ffd27a", "#5cf2b4"].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(50 + i * 38, 54, 11, 0, 7); x.fill(); });
    const typed = part(1.25, 2.4, s) * 260; let used = 0; x.textBaseline = "top"; x.font = '600 38px Consolas, "Courier New", monospace'; code.forEach(([line, c], i) => { const shown = line.slice(0, Math.max(0, Math.floor(typed - used))); used += line.length; x.fillStyle = "#ffffff38"; x.textAlign = "right"; x.fillText(i + 1, 70, 110 + i * 48); x.textAlign = "left"; x.fillStyle = tone[c]; x.fillText(shown, 98, 110 + i * 48); if (shown.length < line.length && shown.length && time % 1 < .6) x.fillRect(98 + x.measureText(shown).width + 3, 110 + i * 48, 18, 40); }); x.restore(); }
  // Before the design starts: an empty screen, waiting for the idea
  if (on < 1) { x.globalAlpha = 1 - on; const g = x.createRadialGradient(PW / 2, PH * .46, 0, PW / 2, PH / 2, PW * .6); g.addColorStop(0, tone3("#11694a")); g.addColorStop(1, tone3("#06150f")); x.fillStyle = g; x.fillRect(0, 0, PW, PH); font(x, 118); x.fillStyle = "#eafff5"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("What if?", PW / 2, PH * .47); const half = x.measureText("What if?").width / 2; if (time % 1.1 < .62) { x.fillStyle = "#5cf2b4"; x.fillRect(PW / 2 + half + 18, PH * .47 - 58, 10, 108); } x.globalAlpha = 1; }
  screen.t.needsUpdate = true;
}
// The same website on a tablet and a phone
const small = (w, h) => surface(w, h, (x) => { const m = w * .08, c = w - m * 2; x.fillStyle = "#fbfdfa"; x.fillRect(0, 0, w, h); x.fillStyle = GREEN; round(x, m, m * 1.4, w * .1, w * .1, w * .03); x.fill(); lines(x, w - m - w * .12, m * 1.7, w * .12, 2, w * .035, INK);
  const u = Math.max(h * .13, w * .3); text(x, "Your idea,", m, u, w * .165); text(x, "now live.", m, u + w * .165, w * .165, GREEN); const y = u + w * .4; x.fillStyle = CORAL; round(x, m, y, w * .46, w * .125, w * .07); x.fill(); text(x, "Get started", m + w * .06, y + w * .036, w * .06, "#3a0f03"); picture(x, m, y + w * .2, c, h * .28, w * .05); const z = y + w * .2 + h * .28 + w * .06; x.fillStyle = "#0c4a36"; round(x, m, z, c, Math.max(20, h - z - m), w * .05); x.fill(); x.fillStyle = MINT; x.beginPath(); x.arc(m + w * .12, z + w * .12, w * .05, 0, 7); x.fill(); x.fillStyle = "#ffffffb0"; round(x, m + w * .22, z + w * .1, w * .42, w * .03, 9); x.fill(); }).t;

await breathe();
  const metal = (color, roughness = .4) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness }), satin = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .45, ...o }), lamp = mat.light;
  const outline = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
  const slab = (w, h, d, r, b = .02, fine = 5) => { const g = new THREE.ExtrudeGeometry(outline(w - b * 2, h - b * 2, r), { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: fine, curveSegments: fine * 3 }); g.translate(0, 0, -d / 2 + b); return g; };
  const sheet = (w, h, r) => { const g = new THREE.ShapeGeometry(outline(w, h, r), 14), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; };
  const shine = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });

  // Round platform
  [[2.6, 0.22, 0.11], [2.2, 0.2, 0.32]].forEach(([r, h, y], i) => { add(p.scene, disc(r, h, 0.05, 96), i ? dark : steel, 0, y); add(p.scene, new THREE.TorusGeometry(r - 0.1, 0.02, 8, 128), i ? hot : lit, 0, y + h / 2 + 0.006, 0, { r: [Math.PI / 2, 0, 0], cast: false }); });

  /* The laptop */
  const LW = 3.3, LD = 2.2, laptop = new THREE.Group(); laptop.position.set(0, .5, .25); p.scene.add(laptop);
  const silver = Object.assign(metal("#f1f5f3", .34), { envMapIntensity: 1.7 }), ink = satin("#101816", { roughness: .6 }), flat = [-Math.PI / 2, 0, 0];
  add(laptop, slab(LW, LD, .13, .16, .03), silver, 0, 0, 0, { r: flat }); add(laptop, sheet(LW - .34, .98, .05), ink, 0, .067, -.38, { r: flat, cast: false }); add(laptop, sheet(1.12, .66, .06), Object.assign(metal("#dfe6e3", .3), { envMapIntensity: 1.5 }), 0, .067, .62, { r: flat, cast: false }); add(laptop, new THREE.CylinderGeometry(.05, .05, LW * .74, 20), ink, 0, .06, -LD / 2 + .02, { r: [0, 0, Math.PI / 2] });
  const keys = new THREE.InstancedMesh(slab(.178, .15, .035, .025, .01, 1), satin("#fff", { roughness: .55 }), 5 * 14 + 7), place = new THREE.Object3D(), keyAt = []; place.rotation.x = -Math.PI / 2;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) keyAt.push([(c - 6.5) * .204, -.76 + r * .165, 1]); for (const [x, w] of [[-1.27, 1.2], [-1, 1.2], [-.74, 1.2], [0, 5.6], [.74, 1.2], [1, 1.2], [1.27, 1.2]]) keyAt.push([x, .055, w]); keyAt.forEach(([x, z, w], i) => { place.position.set(x, .083, z); place.scale.set(w, 1, 1); place.updateMatrix(); keys.setMatrixAt(i, place.matrix); keys.setColorAt(i, new THREE.Color("#25302d")); }); keys.receiveShadow = true; laptop.add(keys);
  const lid = new THREE.Group(), SH = 2.06, SW = SH * 1.6 - .12; lid.position.set(0, .075, -LD / 2 + .03); laptop.add(lid); add(lid, slab(LW, LD, .075, .15, .025), silver, 0, LD / 2, -.02); add(lid, sheet(LW - .05, LD - .05, .14), ink, 0, LD / 2, .0195, { cast: false }); const glass = add(lid, sheet(LW - .17, (LW - .17) / 1.6, .07), shine(screen.t), 0, LD / 2 + .02, .023); add(lid, new THREE.CircleGeometry(.014, 16), lamp("#5cf2b4", .7), 0, LD - .04, .023);
  const SWID = LW - .17, SHEI = SWID / 1.6;

  /* Step 1: questions and notes that later become the blocks of the page */
  const note = (draw, back) => { return surface(480, 360, (x) => { x.fillStyle = back; x.fillRect(0, 0, 480, 360); draw(x); }).t; };
  const title = (x, s, c) => { text(x, s, 44, 40, 62, c); }, notes = [
    [note((x) => { title(x, "Who?", INK); [GREEN, CORAL, "#6fcf9f"].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(106 + i * 128, 196, 34, 0, 7); x.fill(); x.beginPath(); x.arc(106 + i * 128, 306, 54, Math.PI, 0); x.fill(); }); }, "#e2f6ea"), [-1.12, 2.75, .75], 4],
    [note((x) => { title(x, "Why?", "#fff"); x.strokeStyle = MINT; x.lineWidth = 16; for (const r of [82, 46]) { x.beginPath(); x.arc(240, 230, r, 0, 7); x.stroke(); } x.fillStyle = CORAL; x.beginPath(); x.arc(240, 230, 18, 0, 7); x.fill(); }, "#0c4a36"), [1.12, 2.95, .4], 1],
    [note((x) => { title(x, "Goals", "#3a0f03"); for (let i = 0; i < 3; i++) { x.strokeStyle = "#3a0f03"; x.lineWidth = 10; x.lineCap = "round"; x.beginPath(); x.moveTo(50, 172 + i * 60); x.lineTo(64, 186 + i * 60); x.lineTo(90, 156 + i * 60); x.stroke(); x.fillStyle = "#3a0f0370"; round(x, 122, 162 + i * 60, 280 - i * 50, 18, 9); x.fill(); } }, "#ffab92"), [0, 3.5, .2], 5],
    [note((x) => { title(x, "Ideas", INK); picture(x, 44, 140, 392, 180, 24); }, "#fff"), [-1.42, 1.72, 1.3], 0],
    [note((x) => { title(x, "How?", INK); x.strokeStyle = GREEN; x.lineWidth = 9; x.beginPath(); x.moveTo(110, 220); x.lineTo(240, 170); x.lineTo(370, 250); x.stroke(); [[110, 220], [240, 170], [370, 250]].forEach(([a, b], i) => { x.fillStyle = i === 1 ? CORAL : GREEN; round(x, a - 38, b - 30, 76, 60, 16); x.fill(); }); }, "#fff4d6"), [1.12, 1.62, 1.35], 7],
  ].map(([map, home, block]) => { const g = new THREE.Group(); p.scene.add(g); add(g, slab(.92, .69, .05, .07, .015), satin("#f7faf6")); add(g, sheet(.86, .63, .055), new THREE.MeshStandardMaterial({ map, roughness: .7 }), 0, 0, .027, { cast: false }); return { g, home: new THREE.Vector3(...home), block: blocks[block].at }; });

  /* Step 4: ticks. Step 5: the finished page, tablet, phone and Live sign */
  const tickShape = surface(256, 256, (x) => { x.fillStyle = GREEN; x.fillRect(0, 0, 256, 256); x.strokeStyle = "#fff"; x.lineWidth = 32; x.lineCap = x.lineJoin = "round"; x.beginPath(); x.moveTo(72, 134); x.lineTo(112, 174); x.lineTo(186, 88); x.stroke(); });
  const ticks = [[500, 230, .19], [1450, 230, .22], [350, 620, .19], [1150, 760, .22]].map(([px, py, r]) => { const g = new THREE.Group(); lid.add(g); add(g, new THREE.CylinderGeometry(r, r, .06, 48), satin(GREEN), 0, 0, 0, { r: [Math.PI / 2, 0, 0] }); const f = new THREE.CircleGeometry(r * .97, 40); add(g, f, shine(tickShape.t), 0, 0, .032); g.position.set((px / PW - .5) * SWID, LD / 2 + .02 + (.5 - py / PH) * SHEI, .16); return g; });
  const device = (w, h, r, map) => { const g = new THREE.Group(); p.scene.add(g); add(g, slab(w, h, .075, r, .02), ink); add(g, sheet(w - .075, h - .075, r * .75), shine(map), 0, 0, .0385); return g; };
  const finished = surface(PW, PH, (x) => page(x, 4)); const live = new THREE.Group(); p.scene.add(live); add(live, slab(SWID, SHEI, .05, .1, .015), satin("#eef6f0")); add(live, sheet(SWID - .02, SHEI - .02, .09), shine(finished.t), 0, 0, .026);
  const tablet = device(.98, 1.34, .08, small(720, 990)), phone = device(.56, 1.14, .09, small(500, 1040));
  const sign = surface(620, 230, (x) => { x.fillStyle = GREEN; x.fillRect(0, 0, 620, 230); x.fillStyle = "#ffffff40"; x.beginPath(); x.arc(118, 115, 54, 0, 7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(118, 115, 28, 0, 7); x.fill(); font(x, 118); x.textBaseline = "middle"; x.fillText("It's live!", 196, 122, 390); });
  const badge = new THREE.Group(); p.scene.add(badge); add(badge, slab(1.2, .45, .1, .2, .02), satin(GREEN)); add(badge, sheet(1.17, .42, .2), shine(sign.t), 0, 0, .051);

  /* The light that checks the page */
  const ray = surface(8, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 122); g.addColorStop(0, tone3("#16c98500")); g.addColorStop(1, tone3("#16c98570")); x.fillStyle = g; x.fillRect(0, 0, 8, 122); x.fillStyle = "#10b877"; x.fillRect(0, 122, 8, 6); }), beamGeo = new THREE.PlaneGeometry(SWID, 1); beamGeo.translate(0, .5, 0);
  const checker = add(lid, beamGeo, new THREE.MeshBasicMaterial({ map: ray.t, transparent: true, depthWrite: false, toneMapped: false }), 0, 0, .03);

  /* Moving everything */
  const V = THREE.Vector3, a = new V(), b = new V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), dim = new THREE.Color("#25302d"), glowing = new THREE.Color("#2fe39b"), tint = new THREE.Color(), pulses = new Float32Array(keyAt.length);
  p.colours = [glowing, dim];
  const rise = (g, from, to, t, spin, time, i) => { g.visible = t > .001; if (!g.visible) return; g.position.set(...from).lerp(a.set(...to), pop(t)); g.position.y += Math.sin(time * 1.1 + i) * .035 * t; g.rotation.set(-.04, spin + (1 - t) * 2.4, 0); g.scale.setScalar(.25 + .75 * clamp(t * 1.4)); };
  let open = 0, drawn = "", painted = 0, warm = true; prints.push(() => { hues.clear(); drawn = ""; }); prints.unshift(prints.pop());
  p.update = (c) => {
    const s = c.s; open = go(open, part(.45, .95, c.inside), 6, c.dt); lid.rotation.x = mix(Math.PI / 2 - .015, -.2, open);
    // The screen is only drawn again when something on it has changed
    const key = s.toFixed(2) + (s < .6 || (s > 1.1 && s < 2.7) ? Math.floor(c.t * 2.2) : ""), now = performance.now(); if (key !== drawn && (still || now - painted > 60)) { drawn = key; painted = now; drawScreen(s, c.t); } glass.material.color.setScalar(.06 + open * .94 - part(3.45, 3.85, s) * .97 * open);
    laptop.rotation.y = Math.sin(c.t * .35) * .035; laptop.updateMatrixWorld(true);
    const test = part(2.5, 2.66, s) * (1 - part(3.3, 3.5, s)), down = .5 - .5 * Math.cos(c.t * 1.7); checker.visible = test > .01; checker.material.opacity = test; checker.position.y = LD / 2 + .02 + (.5 - down * .985) * SHEI; checker.scale.y = Math.max(.02, Math.min(.36, down * SHEI));

    const out = part(3.4, 4, s); glass.getWorldPosition(b); glass.getWorldQuaternion(q1);
    notes.forEach((m, i) => { const come = pop((open - .55 - i * .07) / .3), into = part(.22 + i * .05, .62 + i * .06, s), [l, t, bw, bh] = m.block; m.g.visible = come > .01 && into < .995; if (!m.g.visible) return; a.set(((l + bw / 2) / PW - .5) * SWID, (.5 - (t + bh / 2) / PH) * SHEI, .02); glass.localToWorld(a); const p = m.g.position.copy(m.home); p.y += Math.sin(c.t * 1.2 + i * 1.9) * .06; p.lerpVectors(b.clone(), p, come); p.lerp(a, into); p.z += Math.sin(into * Math.PI) * .5; m.g.rotation.set(Math.sin(c.t * .8 + i) * .06, -m.home.x * .16 + Math.sin(c.t * .6 + i * 2) * .1 + into * Math.PI * 2, (i % 2 ? -.05 : .06) * (1 - into)); m.g.scale.setScalar(Math.max(.001, come * mix(1, .3, into))); });

    const typing = part(1.1, 1.35, s) * (1 - part(2.4, 2.6, s)); if (typing > .2 && !still && Math.random() < c.dt * 26) pulses[Math.random() * keyAt.length | 0] = 1; for (let i = 0; i < pulses.length; i++) { pulses[i] *= Math.exp(-c.dt * 5); keys.setColorAt(i, tint.copy(dim).lerp(glowing, pulses[i])); } if (typing > 0 || warm) keys.instanceColor.needsUpdate = true; warm = typing > 0 || pulses.some((v) => v > .01);
    ticks.forEach((g, i) => { const t = pop((s - 2.7 - i * .045) / .16) * (1 - part(3.3, 3.48, s)); g.visible = t > .01; g.scale.setScalar(Math.max(.001, t)); g.rotation.y = (1 - clamp(t)) * 3 + Math.sin(c.t + i) * .16; });
    live.visible = out > .001; if (live.visible) { live.position.copy(b).lerp(a.set(0, 3.42 + Math.sin(c.t * .9) * .035, .35), out); live.position.z += Math.sin(out * Math.PI) * .5; live.quaternion.copy(q1).slerp(q2.setFromEuler(new THREE.Euler(-.03, Math.sin(c.t * .5) * .06, 0)), out); live.scale.setScalar(mix(1, .94, out)); }
    rise(tablet, [-.5, 1.3, -.4], [-1.42, 1.5, 1.35], part(3.55, 3.95, s), .3, c.t, 1); rise(phone, [.5, 1.3, -.4], [1.42, 1.42, 1.5], part(3.62, 4, s), -.3, c.t, 2); rise(badge, [1, 3.4, 0], [1.0, 4.62, .5], part(3.74, 4, s), -.12, c.t, 3);
    screenLight.position.set(0, 1.7, 1.1); screenLight.intensity = open * (3 - out * 1.5);


    // The camera circles a little, comes closer while building and steps back for the launch
    const far = c.far * (c.tall ? 1 : mix(mix(1.05, .96, part(.4, 1.6, s)), 1.1, out)), y = c.tall ? mix(1.72, 2.08, out) : mix(1.75, 2.2, Math.max(out, 1 - part(.2, .7, s))), turn = mix(-.3, .22, part(0, 3.4, s)) * (1 - out) + c.mx * .1, up = .2 - c.my * .04;
    p.cam.position.set(Math.sin(turn) * Math.cos(up) * far, y + Math.sin(up) * far, Math.cos(turn) * Math.cos(up) * far); p.cam.lookAt(0, y, 0);
  };
    }
    p.view = { wide: [-0.018, 0], far: 13.2, half: [2.35, 2.55], front: 3.6 };

    await breathe();
    // Tools: a tower of seven drawers. Each slides out and its tools rise from it.
    const k = stage({ background: back, env, envPower: 1 }), barColor = new THREE.Color("#35e29c"), groups = [["Frontend", ["React.js", "Next.js", "TypeScript", "JavaScript", "Angular", "HTML5"]], ["Backend", ["Node.js", "ExpressJS", "Python", "PHP", "Laravel", "Django"]], ["Databases", ["MySQL", "PostgreSQL", "MongoDB", "SQLite", "FAISS"]], ["AI", ["RAG", "Chatbots", "Agentic AI", "Voice agents", "NLP", "Claude Code"]], ["CMS & E-commerce", ["WordPress", "Shopify", "WooCommerce", "Elementor", "Divi", "Wix"]], ["Hosting & DevOps", ["AWS", "DigitalOcean", "Docker", "Linux", "CI/CD", "Git"]], ["Integrations", ["Stripe", "HubSpot", "Google Maps", "GoHighLevel", "Email & SMS"]]], tower = new THREE.Group(); k.scene.add(tower); plates(k.scene, 15, -0.02); sun(k.scene, "#eafff5", 3.2, [-4, 9, 7], 6); const kg = new THREE.PointLight(C.glow, 55, 15); kg.position.set(3.4, 3, -2.6); const kw = new THREE.PointLight("#dff5ea", 16, 13); kw.position.set(-4, 0.8, 3); k.scene.add(kg, kw);
    add(tower, disc(2.9, 0.2, 0.06, 120), dark, 0, 0.08); add(tower, new THREE.TorusGeometry(2.76, 0.022, 10, 160), lit, 0, 0.19, 0, { r: [Math.PI / 2, 0, 0] }); for (const x of [-1.72, 1.72]) for (const z of [-1.15, 1.15]) add(tower, box(0.16, 6.2, 0.16, 0.04), chrome, x, 3.3, z); add(tower, box(3.7, 0.2, 2.6, 0.08), rack, 0, 6.42); add(tower, box(3.7, 0.2, 2.6, 0.08), rack, 0, 0.3); for (const x of [-0.9, 0.9]) add(tower, box(1.3, 0.03, 0.05, 0.01, 4), white, x, 6.31, 1.28);
    await breathe();
    const drawers = groups.map(([name, tools], i) => { const g = new THREE.Group(), shell = new THREE.Group(), y = 5.86 - i * 0.845, W = 3.2; g.position.set(0, y, 0); tower.add(g); g.add(shell); shell.scale.y = 0.88; add(shell, box(W, 0.78, 0.18, 0.06, 10), rack, 0, 0, 1.12); add(shell, box(W - 0.2, 0.58, 0.06, 0.03, 8), black, 0, 0, 1.2); add(shell, box(W - 0.1, 0.08, 2.2, 0.03, 6), dark, 0, -0.33, 0); for (const x of [-1, 1]) add(shell, box(0.07, 0.6, 2.2, 0.03, 6), dark, x * (W / 2 - 0.08), -0.05, 0); add(shell, box(W, 0.6, 0.08, 0.03, 6), dark, 0, -0.05, -1.08); g.bar = add(shell, box(W - 0.5, 0.035, 0.03, 0.012, 4), mat.light("#35e29c", 1), 0, -0.23, 1.24); const t = label(name, { size: 90, weight: 720, color: "#f1fff8" }); const th = Math.min(0.34, 2.02 / t.ratio); decal(g, t, th, -W / 2 + 0.24 + th * t.ratio / 2, 0.045, 1.236, { lit: true }); for (let q = 0; q < 4; q++) add(shell, new THREE.SphereGeometry(0.032, 16, 12), q === 3 ? hot : lit, W / 2 - 0.35 - q * 0.13, 0.06, 1.24); add(shell, box(0.5, 0.07, 0.1, 0.03, 6), chrome, W / 2 - 0.55, -0.1, 1.27);
    g.inner = glow(g, C.glow, 3.4, 0, 0, 0.15, 0.2); g.out = 0; g.chips = tools.map((tool, n) => { const per = tools.length > 4 ? 3 : 2, row = Math.floor(n / per), inRow = Math.min(per, tools.length - row * per), cw = per === 3 ? 1.16 : 1.5, chip = new THREE.Group(); add(chip, box(cw - 0.08, 0.44, 0.12, 0.055, 10), green); const map = label(tool, { size: 80, weight: 660, color: "#ffffff", pad: 6 }), hh = Math.min(0.32, (cw - 0.2) / map.ratio); decal(chip, map, hh, 0, 0, 0.066, { lit: true }); chip.at = [(n % per - (inRow - 1) / 2) * cw, row]; g.add(chip); return chip; }); return g; });
    const m2 = dust(k.scene, 120, 0.08, "#d5ffec", [14, 8, 10]); m2.position.y = 3; beam(k.scene, "#bfffe2", 0.12, [-5, 9, -2], 0.2, 0.5, 12, 2); beam(k.scene, "#bfffe2", 0.1, [5, 9, -3], 0.2, -0.5, 12, 2);
    const ray = new THREE.Raycaster(); k.cast = (v) => { ray.setFromCamera(v, k.cam); const f = ray.intersectObjects(drawers, true).find((h) => !h.object.isSprite); if (!f) return -1; let o = f.object; while (o && !drawers.includes(o)) o = o.parent; return drawers.indexOf(o); };
    k.update = (c) => { kw.intensity = c.tall ? 0 : 16; kg.intensity = c.tall ? 8 : 55; drawers.forEach((g, i) => { const on = i === c.i; g.out = go(g.out, on ? 1 : c.over === i ? 0.14 : 0, on ? 4.5 : 7, c.dt); const e = g.out; g.position.z = e * 1.5; g.inner.material.opacity = e * 0.5; g.bar.material.color.copy(barColor).multiplyScalar(0.35 + e * 1.3); g.chips.forEach((h, n) => { const t = ease(clamp(e * 1.5 - n * 0.07)); h.visible = e > 0.16; h.position.set(h.at[0] * (0.8 + t * 0.2), -0.1 + t * (1.36 - h.at[1] * 0.52) + Math.sin(c.t * 1.4 + n) * 0.025 * t, 0.15 + t * (0.55 + h.at[1] * 0.35)); h.rotation.x = -1.2 * (1 - t) - 0.12; h.scale.setScalar(0.5 + t * 0.5); }); }); tower.rotation.y = 0.42 + Math.sin(c.t * 0.25) * 0.05 + c.mx * 0.14; m2.rotation.y = c.t * 0.015; k.cam.position.set(0, 5.9 - c.my * 0.4, c.far); k.cam.lookAt(0, 3.75, 0.4); };
    k.view = { wide: [-0.215, 0.02], far: 16.6, half: [2.6, 4.1], front: 1.2 };

    await breathe();
    // Contact: a great door opens and light pours out
    const q = stage({ background: new THREE.Color("#ecf2ee"), env: day, envPower: 0.8 }); plates(q.scene, 18, 0, new THREE.ShadowMaterial({ color: "#0b3a2a", opacity: 0.3 }), "#b5d6c6"); sun(q.scene, "#ffffff", 1.5, [-5, 9, 8], 7); const pale = mat.satin("#dde8e1", { roughness: 0.7 }), leaf = mat.satin("#0c5a3e", { roughness: 0.42 }), inset = mat.satin("#107350", { roughness: 0.4 }); const DW = 1.55, DH = 5.4, Z = -2.4; const wall = mat.satin("#eef4f0", { roughness: 0.8 });
    for (const s of [-1, 1]) { add(q.scene, box(9, 10, 0.8, 0.06, 6), wall, s * (DW + 0.35 + 4.5), 5, Z); for (let i = 0; i < 4; i++) { add(q.scene, box(0.5, 10, 0.5, 0.06, 6), pale, s * (DW + 1.5 + i * 2.1), 5, Z + 0.5); if (s > 0) add(q.scene, box(0.04, 3.6, 0.04, 0.015, 4), lit, s * (DW + 2.5 + i * 2.1), 3.1, Z + 0.44); } add(q.scene, box(0.42, DH + 0.6, 1.15, 0.08, 8), leaf, s * (DW + 0.2), (DH + 0.6) / 2, Z); add(q.scene, box(0.05, DH + 0.1, 0.05, 0.02, 4), white, s * (DW - 0.03), DH / 2, Z + 0.56); } add(q.scene, box(DW * 2 + 0.82, 0.45, 1.15, 0.08, 8), leaf, 0, DH + 0.42, Z); add(q.scene, box(14, 4, 0.8, 0.06, 6), wall, 0, DH + 2.6, Z - 0.02);
    for (let i = 0; i < 3; i++) { add(q.scene, box(5.4 + i * 0.9 - 0.9, 0.17, 2.1 - i * 0.0, 0.03, 6), pale, 0, 0.42 - i * 0.165, Z + 1.0 + i * 0.42); add(q.scene, box(4.4 + i * 0.9, 0.018, 0.022, 0.006, 4), i === 1 ? hot : lit, 0, 0.47 - i * 0.165, Z + 2.06 + i * 0.42); }
    const sky = paint(512, 1024, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0f7d56"); g.addColorStop(0.45, "#5fdcab"); g.addColorStop(0.78, "#e9fff4"); g.addColorStop(1, "#ffd2bd"); c.fillStyle = g; c.fillRect(0, 0, w, h); }, true, true), beyond = add(q.scene, new THREE.PlaneGeometry(9, DH + 2), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }), 0, DH / 2 + 0.6, Z - 2.6);
    await breathe();
    const leaves = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * DW, 0.5, Z); q.scene.add(g); const x = -s * DW / 2; add(g, box(DW - 0.02, DH - 0.45, 0.24, 0.05, 8), leaf, x, (DH - 0.45) / 2, 0); for (let i = 0; i < 3; i++) add(g, box(DW - 0.4, 1.32, 0.1, 0.05, 8), inset, x, 0.88 + i * 1.6, 0.13); rod(g, [-s * (DW - 0.2), 1.7, 0.3], [-s * (DW - 0.2), 3.1, 0.3], 0.045, coral); add(g, box(0.03, DH - 0.7, 0.03, 0.01, 4), lit, -s * (DW - 0.05), (DH - 0.45) / 2, 0.13); return g; });
    const inner = new THREE.SpotLight("#dffff0", 0, 26, 0.62, 0.7, 1.1); inner.position.set(0, 3.8, Z - 2.2); inner.target.position.set(0, 0, 4.5); inner.castShadow = false; inner.shadow.mapSize.set(2048, 2048); inner.shadow.radius = 4; inner.shadow.bias = -0.0002; inner.shadow.camera.near = 1;  q.scene.add(inner, inner.target); const face = new THREE.PointLight("#a6e8c5", 14, 16); face.position.set(-3, 4, 6); q.scene.add(face);
    const spill = add(q.scene, new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 }, w: { value: 0.1 } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float a,w;varying vec2 u;void main(){float d=1.-u.y,x=abs(u.x-.5)*2.,e=w*(.28+d*.72);float k=smoothstep(e+.02+d*.12,e-.02-d*.12,x);gl_FragColor=vec4(vec3(.36,.82,.6),a*k*pow(1.-d,1.7));}" }), 0, 0.02, Z + 5.6, { r: [-Math.PI / 2, 0, 0] }); spill.scale.set(9, 9, 1);
    const rays = [0, 1, 2, 3, 4].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sky, color: "#9dffd2", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(0, DH / 2 + 0.3, Z + 0.6 + i * 0.55); q.scene.add(m); return m; }), bloom = glow(q.scene, "#b9ffe0", 9, 0, 0, 2.9, Z + 0.4);
    { const f = hallFigure.near, raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer, g = new THREE.BufferGeometry(), v = new Int16Array(raw(f.p)), o = new Float32Array(v.length); for (let i = 0; i < v.length; i++) o[i] = v[i] / 16000; g.setAttribute("position", new THREE.BufferAttribute(o, 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(raw(f.n)), 3, true)); g.setAttribute("color", new THREE.BufferAttribute(new Uint8Array(raw(f.c)), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(f.i)), 1)); const who = add(q.scene, g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, envMapIntensity: 0.7, shadowSide: THREE.DoubleSide }), 0, 0, 1.5, { s: 1.08 }); }
    const m3 = dust(q.scene, 160, 0.075, "#7cc7a4", [9, 6, 9]); m3.material.blending = THREE.NormalBlending; m3.position.set(0, 3, 1); let open = 0;
    q.update = (c) => { open = go(open, c.press < 6 ? 1.18 : c.inside > 0.72 ? 0.82 + Math.sin(c.t * 0.5) * 0.03 : 0.05, 1.5, c.dt); const w = clamp(open); leaves[0].rotation.y = open * 1.45; leaves[1].rotation.y = -open * 1.45; inner.intensity = w * 60; spill.material.uniforms.a.value = w * 0.42; spill.material.uniforms.w.value = 0.12 + w * 0.6; rays.forEach((m, i) => { m.scale.set(DW * 2 * w * (1 + i * 0.12), DH - 0.3, 1); m.material.opacity = w * 0.055 * (1 - i * 0.15); }); bloom.material.opacity = w * 0.12; m3.rotation.y = c.t * 0.02; q.cam.position.set(c.mx * 0.6 - 0.4, 1.85 - c.my * 0.25, c.far); q.cam.lookAt(0, 2.45, 0); };
    const doorRay = new THREE.Raycaster(); q.cast = (v) => { doorRay.setFromCamera(v, q.cam); return doorRay.intersectObjects([beyond, ...leaves], true).length && Math.abs(doorRay.ray.at((Z - q.cam.position.z) / doorRay.ray.direction.z, new THREE.Vector3()).x) < DW ? 0 : -1; };
    q.view = { wide: [0.24, 0], far: 11.4, half: [2.1, 3.65], front: -1.5 };

    /* ---------- Theme colours: remember every colour once, repaint when the Customise panel changes it ---------- */
    scenes = { process: p, stack: k, contact: q };
    const known = new Set(), remember = (c) => { if (!c?.isColor || known.has(c)) return; known.add(c); const power = Math.max(1, c.r, c.g, c.b); tints.push([c, c.clone().multiplyScalar(1 / power).getHexString(), power]); };
    for (const v of Object.values(scenes)) { remember(v.scene.background); v.scene.traverse((o) => { if (o.isLight) remember(o.color); for (const m of [].concat(o.material || [])) { remember(m.color); remember(m.uniforms?.k?.value); } }); } remember(barColor); p.colours.forEach(remember);
    let later; const repaint = () => { for (const [c, hex, power] of tints) c.set(shiftHex(hex)).multiplyScalar(power); clearTimeout(later); later = setTimeout(() => { for (const again of prints) again(); const old = tents.splice(0), fresh = tent(...lights), bright = tent(...studio); for (const v of Object.values(scenes)) v.scene.environment = v === k ? fresh : bright; for (const t of old) t.dispose(); }, 140); };
    if (!isOriginal()) repaint(); addEventListener("look", repaint);

    /* ---------- Drawing ---------- */
    let ratio = Math.min(devicePixelRatio, 1.6), last = performance.now(), slow = 0, W = 0, H = 0, ready = false; const maps = new Set();
    const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); }; size(); addEventListener("resize", size);
    // Prepare each scene ahead of time: shaders first, then pictures, then one small hidden drawing
    for (const v of Object.values(scenes)) { await breathe(); await renderer.compileAsync(v.scene, v.cam); v.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.map) maps.add(m.map); }); }
    let n = 0; for (const t of maps) { if (n++ % 8 === 0) await breathe(); renderer.initTexture(t); }
    for (const v of Object.values(scenes)) { await breathe(); renderer.setScissorTest(true); renderer.setViewport(0, 0, 8, 8); renderer.setScissor(0, 0, 8, 8); renderer.render(v.scene, v.cam); }
    const aim = (e, r) => new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    addEventListener("pointermove", (e) => { mouse = e.pointerType === "mouse" && !e.target.closest?.("button, a, header, nav, aside, dialog") ? e : null; }, { passive: true });
    for (const p of parts) p.stage.addEventListener("click", (e) => { const v = scenes[p.id]; if (!v.cast || e.target.closest("button, a, .l-copy, .l-list, .l-reach")) return; const n = v.cast(aim(e, p.stage.getBoundingClientRect())); if (n < 0) return; if (p.items.length) seek(p, n); else openForm.click(); });
    function draw(now) {
      requestAnimationFrame(draw); const raw = now - last, dt = Math.min(raw, 60) / 1000; last = now; if (document.hidden) return;
      const shown = parts.map((p) => [p, p.stage.getBoundingClientRect()]).filter(([, r]) => r.bottom > 1 && r.top < H - 1);
      canvas.style.visibility = shown.length ? "" : "hidden"; if (!shown.length) { slow = 0; return; }
      // On slower computers lower the detail step by step
      slow = raw > 32 && raw < 400 ? slow + 1 : Math.max(0, slow - 0.5); if (ready && slow > 60 && ratio > 0.9) { slow = 0; ratio = Math.max(0.9, ratio - 0.3); size(); }
      const move = strength(); time += dt * move; renderer.setScissorTest(false); renderer.setClearColor(0, 0); renderer.clear(); renderer.setScissorTest(true);
      for (const [p, r] of shown) {
        const v = scenes[p.id], w = r.width, h = r.height, tall = upright.matches, a = w / h, n = Math.min(p.items.length - 2, Math.floor(p.f));
        if (p.items.length) p.s = still ? p.i : go(p.s, n + ease((p.f - n - 0.22) / 0.56), 9, dt);
        let sx = v.view.wide[0], sy = v.view.wide[1], far = v.view.far * Math.max(1, 1.5 / a);
        if (tall) { // fit the subject into the space between the words
          const [top, foot] = p.fit, room = Math.max(0.2, foot - top - 0.03), half = Math.tan(18 * Math.PI / 180), [hw, hh] = v.view.half; sx = 0; sy = (top + foot) / 2 - 0.5; far = Math.max(hh / half / room, hw / half / a) + v.view.front;
          p.fitted = p.fitted === undefined || still ? [sy, far] : [go(p.fitted[0], sy, 5, dt), go(p.fitted[1], far, 5, dt)]; [sy, far] = p.fitted;
        } else p.fitted = undefined;
        v.cam.aspect = a; v.cam.fov = tall ? 36 : 32; v.cam.setViewOffset(w, h, -sx * w, -sy * h, w, h);
        far *= 1 + (still ? 0 : move * 0.55 * (1 - ease(clamp((1 - r.top / H) * 1.12)))); const c = { s: p.s, i: p.i, t: time, dt: still ? 9 : dt, far, tall, mx: lean.x * (still ? 0 : 1), my: lean.y * (still ? 0 : 1), press: time - pressed, inside: clamp(1 - r.top / H), over: -1 };
        if (v.cast && mouse && mouse.clientY > r.top && mouse.clientY < r.bottom) { c.over = v.cast(aim(mouse, r)); p.stage.style.cursor = c.over >= 0 ? "pointer" : ""; } else p.stage.style.cursor = "";
        v.update(c); renderer.setViewport(r.left, H - r.bottom, w, h); renderer.setScissor(r.left, H - r.bottom, w, h); renderer.render(v.scene, v.cam);
      }
      if (!ready) { ready = true; root.classList.add("launched"); }
    }
    requestAnimationFrame(draw);
  }
}
