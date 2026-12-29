/* Services hall.
   Wide screens: a sticky 3D hall. Scrolling flies past the globe to four service screens, turns to the projects
   of the chosen service, then moves from project to project. Everywhere else: the opening scene with cards below it.
   Uses the theme and movement settings from script.js and the standing person from figure.js. */
{
  const hall = document.querySelector(".hall"), stage = hall.querySelector(".h-stage"), $ = (s) => hall.querySelector(s), $$ = (s) => [...hall.querySelectorAll(s)];
  const cards = $$(".h-services .h-card"), tracks = $$(".h-track"), detail = document.querySelector(".h-detail"), D = (s) => detail.querySelector(s);
  const names = tracks.map((t) => t.dataset.title), projects = tracks.map((t) => [...t.children]);
  const SERVICES = 0.36, FIRST = 0.6, STEP = 0.11; // where the stops are along the scroll
  const view = { chosen: 0, project: 0, phase: "intro", open: false, swapped: -9999 };
  const isWall = () => hall.classList.contains("wall"), two = (n) => `0${n + 1}`, smooth = () => (still ? "instant" : "smooth");

  /* ---------- Moving around (works with and without 3D) ---------- */
  const goTo = (stop) => {
    if (isWall()) scrollTo({ top: hall.getBoundingClientRect().top + scrollY + stop * (hall.offsetHeight - innerHeight), behavior: smooth() });
    else (stop === SERVICES ? $(".h-services") : $(".h-projects")).scrollIntoView({ behavior: smooth(), block: "start" });
  };
  const slide = (n) => { const t = tracks[view.chosen], li = t.children[n]; t.scrollTo({ left: li.offsetLeft - (t.clientWidth - li.offsetWidth) / 2, behavior: smooth() }); };
  function label() {
    const inProjects = view.phase === "projects", n = inProjects || !isWall() ? view.project : view.chosen;
    for (const el of $$(".h-count b")) el.textContent = two(n);
    $(".h-name").textContent = inProjects ? projects[view.chosen][n].dataset.name : names[view.chosen];
    $(".h-act span").textContent = inProjects ? "View project" : "See projects";
    $(".h-prev").setAttribute("aria-label", `Previous ${inProjects ? "project" : "service"}`); $(".h-next").setAttribute("aria-label", `Next ${inProjects ? "project" : "service"}`);
    $(".h-tip").classList.toggle("off", inProjects);
    $(".h-left span").textContent = inProjects ? "All services" : "Skip section"; $(".h-left").classList.toggle("up", inProjects);
    $(".h-right").setAttribute("aria-label", `Next service: ${names[(view.chosen + 1) % 4]}`); $(".h-right").classList.toggle("off", !inProjects);
    $(".h-line i").style.transform = `translateX(${view.project * 100}%)`;
  }
  function choose(i) {
    const n = (i + 4) % 4;
    if (n !== view.chosen) view.swapped = performance.now();
    view.chosen = n; view.project = isWall() && view.phase === "projects" ? view.project : 0;
    cards.forEach((c, k) => c.classList.toggle("on", k === n)); tracks.forEach((t, k) => t.classList.toggle("picked", k === n));
    tracks[n].scrollLeft = 0; $(".h-chosen").textContent = names[n];
    $(".h-covers").replaceChildren(...tracks[n].dataset.covers.split("|").map((t) => Object.assign(document.createElement("span"), { textContent: t })));
    label();
  }
  function openProject(i) {
    const n = (i + 4) % 4, li = projects[view.chosen][n];
    view.project = n; view.open = true; label();
    D(".h-body").replaceChildren(...li.querySelector(".h-full").cloneNode(true).children);
    D(".h-body h3").id = "h-detail-title"; D(".h-body").scrollTop = 0; D(".h-photo").src = li.querySelector("img").getAttribute("src");
    D(".h-top b").textContent = two(n); D(".h-top span").textContent = names[view.chosen]; D("[data-open-form]").dataset.service = names[view.chosen];
    if (isWall()) goTo(FIRST + STEP * n); else slide(n);
    if (!detail.open) detail.showModal();
  }
  const pickService = (i) => { choose(i); view.project = 0; goTo(FIRST); };
  const step = (by) => { if (isWall() && view.phase !== "projects") return choose(view.chosen + by); const n = (view.project + by + 4) % 4; if (isWall()) goTo(FIRST + STEP * n); else slide(n); };
  cards.forEach((c, i) => c.addEventListener("click", () => pickService(i)));
  projects.forEach((list) => list.forEach((li, i) => li.querySelector("button").addEventListener("click", () => openProject(i))));
  for (const b of $$(".h-prev, .h-back1")) b.addEventListener("click", () => step(-1));
  for (const b of $$(".h-next, .h-next1")) b.addEventListener("click", () => step(1));
  $(".h-act").addEventListener("click", () => (view.phase === "projects" ? openProject(view.project) : pickService(view.chosen)));
  $(".h-left").addEventListener("click", () => (view.phase === "projects" ? goTo(SERVICES) : document.getElementById("process").scrollIntoView({ behavior: smooth() })));
  $(".h-right").addEventListener("click", () => pickService(view.chosen + 1));
  tracks.forEach((t) => t.addEventListener("scroll", () => { if (isWall() || !t.classList.contains("picked")) return; const mid = t.scrollLeft + t.clientWidth / 2, n = [...t.children].findIndex((li) => li.offsetLeft + li.offsetWidth > mid - 8); if (n >= 0 && n !== view.project && !view.open) { view.project = n; label(); } }, { passive: true }));
  D(".h-before").addEventListener("click", () => openProject(view.project - 1));
  D(".h-after").addEventListener("click", () => openProject(view.project + 1));
  D(".h-close").addEventListener("click", () => detail.close());
  D("[data-open-form]").addEventListener("click", () => detail.close()); // script.js opens the contact form
  detail.addEventListener("click", (e) => { const r = detail.getBoundingClientRect(); if (e.target === detail && (e.clientX < r.left || e.clientY < r.top)) detail.close(); });
  detail.addEventListener("close", () => { view.open = false; if (!dialog.open) projects[view.chosen][view.project].querySelector("button").focus({ preventScroll: true }); });
  choose(0);

  // The menu and side navigation turn dark while the hall, or one of the dark sections after it, is behind them
  const darkParts = [stage, ...document.querySelectorAll("#stack")], cover = () => root.classList.toggle("in-hall", darkParts.some((el) => { const r = el.getBoundingClientRect(); return r.top < 44 && r.bottom > 44; }));
  addEventListener("scroll", cover, { passive: true }); addEventListener("resize", cover); cover();

  /* ---------- Which layout ---------- */
  const has3D = () => { try { const gl = document.createElement("canvas").getContext("webgl2"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; } };
  const roomy = matchMedia("(min-width: 900px) and (min-height: 540px) and (min-aspect-ratio: 11/10)");
  let state = !still && has3D() ? "waiting" : "simple", scene3D = null;
  function layout() {
    const wall = state !== "simple" && roomy.matches;
    if (wall === isWall()) return;
    const below = hall.getBoundingClientRect().bottom < 0, before = hall.offsetHeight;
    hall.classList.toggle("wall", wall); view.phase = wall ? view.phase : "intro"; label();
    if (below) scrollBy({ top: hall.offsetHeight - before, behavior: "instant" });
    scene3D?.measure(); cover();
  }
  const simple = (why) => { if (state !== "waiting") return; state = "simple"; layout(); console.info("Services: simple version shown,", why); };
  // On phones the scene ends where the text band begins
  const sceneHeight = () => { if (isWall()) return; hall.style.setProperty("--scene", `${$(".h-ticker").offsetTop}px`); hall.style.setProperty("--projects", `${$(".h-projects").offsetTop}px`); };
  layout(); sceneHeight(); new ResizeObserver(() => { sceneHeight(); scene3D?.measure(); }).observe(stage); addEventListener("resize", sceneHeight);
  roomy.addEventListener("change", () => { layout(); sceneHeight(); scene3D?.measure(); });
  if (state === "waiting") {
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect(); build().catch((error) => simple(error.message)); setTimeout(() => simple("3D took too long to load"), 15000);
    }, { rootMargin: "2600px 0px" });
    near.observe(hall);
  }

  async function build() {
    const THREE = await import("three"), add = (p) => import(`three/addons/${p}.js`);
    const [{ CSS3DRenderer, CSS3DObject }, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all(["renderers/CSS3DRenderer", "postprocessing/EffectComposer", "postprocessing/RenderPass", "postprocessing/UnrealBloomPass", "postprocessing/OutputPass"].map(add));
    await Promise.race([document.fonts.load('800 80px "Archivo"'), new Promise((r) => setTimeout(r, 2000))]).catch(() => {});
    if (state !== "waiting") return;
    const canvas = $("canvas"), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.1, 90), TAU = Math.PI * 2, R = 11.5, SLOT = TAU / 16, MID = 6.2, W = 4, H = 3;
    scene.background = new THREE.Color();

    /* ---------- Colours and drawn surfaces: remembered, so the Customise panel can repaint them ---------- */
    const inks = [], prints = [], tint = (hex) => shiftHex(hex), rgb = (hex) => { const c = new THREE.Color(shiftHex(hex)); return c.getStyle().match(/\d+/g).slice(0, 3).join(); };
    const ink = (color, hex, power = 1) => { const job = { color, hex, power }; inks.push(job); return job; }, apply = (j) => j.color.set(tint(j.hex)).multiplyScalar(j.power);
    const flat = (hex, power = 1, more = {}) => { const m = new THREE.MeshBasicMaterial(more); m.job = ink(m.color, hex, power); return m; };
    const print = (w, h, draw, repeat) => { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = repeat; } prints.push(() => { const x = c.getContext("2d"); x.clearRect(0, 0, w, h); draw(x, w, h); t.needsUpdate = true; }); return t; };
    const fade = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [at, hex, a = 1] of stops) g.addColorStop(at, a < 1 ? `rgba(${rgb(hex)},${a})` : tint(hex)); return g; };
    const skin = (map, more = {}) => new THREE.MeshBasicMaterial({ map, ...more });
    const put = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
    const spot = (a, r, y) => new THREE.Vector3(Math.sin(a) * r, y, -Math.cos(a) * r);
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    ink(scene.background, "030706");
    const LIT = "2fe39b", HOT = "ff7452", glowLine = flat(LIT, 1.15), hotLine = flat(HOT, 1.1), white = flat("e6fff4", 1.1), dimLine = flat(LIT, 0.5);
    const band = (r, y0, y1, map, r1 = r) => put(scene, new THREE.CylinderGeometry(r1, r, y1 - y0, 192, 1, true), skin(map, { side: THREE.BackSide }), 0, (y0 + y1) / 2, 0);
    const hoop = (r, y, t, mat, parent = scene) => { const m = put(parent, new THREE.TorusGeometry(r, t, 8, 220), mat, 0, y, 0); m.rotation.x = Math.PI / 2; return m; };
    const many = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach(([p, turn = 0, size = 1], i) => { o.position.copy(p); o.rotation.set(0, turn, 0); if (Array.isArray(size)) o.scale.set(...size); else o.scale.setScalar(size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; scene.add(m); return m; };
    const around = (n, r, y, shift = 0) => Array.from({ length: n }, (_, i) => { const a = (i + shift) / n * TAU; return [spot(a, r, y), -a]; });
    const seams = (c, w, h, x, y) => { c.fillStyle = "#0009"; for (const v of x) c.fillRect(v * w - 1, 0, 2.5, h); for (const v of y) c.fillRect(0, v * h - 1, w, 2.5); c.fillStyle = "#ffffff12"; for (const v of x) c.fillRect(v * w + 2, 0, 1.5, h); for (const v of y) c.fillRect(0, v * h + 2, w, 1.5); };

    /* ---------- The hall ---------- */
    // Floor: dark tiles, a pool of light around the podium and a dashed ring
    const floor = put(scene, new THREE.CircleGeometry(R + 1.4, 120), skin(print(2048, 2048, (c, w) => {
      const m = w / 2, u = m / (R + 1.4); c.fillStyle = tint("0b1210"); c.fillRect(0, 0, w, w);
      let g = c.createRadialGradient(m, m, 0, m, m, m); [[0, 0.4], [0.3, 0.27], [0.42, 0.07], [0.7, 0.012], [1, 0]].forEach(([at, a]) => g.addColorStop(at, `rgba(${rgb("1c8a60")},${a})`)); c.fillStyle = g; c.fillRect(0, 0, w, w);
      c.lineWidth = 2; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; c.strokeStyle = i % 2 ? "#00000059" : "#0000008c"; c.beginPath(); c.moveTo(m + Math.cos(a) * 4.3 * u, m + Math.sin(a) * 4.3 * u); c.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m); c.stroke(); }
      for (const r of [5.1, 6.1, 7.2, 8.4, 9.7, 11]) { c.strokeStyle = "#000a"; c.beginPath(); c.arc(m, m, r * u, 0, TAU); c.stroke(); c.strokeStyle = "#ffffff0b"; c.beginPath(); c.arc(m, m, r * u + 2.5, 0, TAU); c.stroke(); }
      c.lineWidth = 5; c.strokeStyle = tint(HOT); c.globalAlpha = 0.85; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(m, m, 7.9 * u, i / 40 * TAU, (i + 0.45) / 40 * TAU); c.stroke(); } c.globalAlpha = 1;
      g = c.createRadialGradient(m, m, m * 0.6, m, m, m); g.addColorStop(0, "#0000"); g.addColorStop(1, "#000b"); c.fillStyle = g; c.fillRect(0, 0, w, w);
    }))); floor.rotation.x = -Math.PI / 2;
    // Ground level: darkness, broad columns and tall thin lights
    band(R + 1.4, 0, 3.4, print(8, 256, (c, w, h) => { c.fillStyle = fade(c, 0, 0, 0, h, [[0, "0c1b15"], [0.5, "060c0a"], [1, "040807"]]); c.fillRect(0, 0, w, h); }));
    const columnSkin = skin(print(128, 512, (c, w, h) => { c.fillStyle = fade(c, 0, 0, w, 0, [[0, "0b1210"], [0.12, "26302d"], [0.5, "1a2320"], [0.9, "0d1412"], [1, "060a09"]]); c.fillRect(0, 0, w, h); c.fillStyle = fade(c, 0, 0, 0, h, [[0, "0b5a3d", 0.45], [0.3, "030706", 0.1], [1, "030706", 0.75]]); c.fillRect(0, 0, w, h); seams(c, w, h, [], [0.2, 0.4, 0.6, 0.8]); }));
    many(new THREE.BoxGeometry(0.62, 3.3, 0.5), columnSkin, around(32, R + 0.75, 1.65, 0.5)); many(new THREE.BoxGeometry(0.035, 2.3, 0.035), dimLine, around(16, R + 0.35, 1.7, 0.5));
    // Lower ledge: a lit rim, the moving band of text, and a shelf under the screens
    const ledge = print(1024, 128, (c, w, h) => { c.fillStyle = fade(c, 0, 0, 0, h, [[0, "11171a"], [0.3, "2b3438"], [0.64, "93a7ab"], [0.76, "3d4d50"], [1, "0d2a20"]]); c.fillRect(0, 0, w, h); seams(c, w, h, [0.25, 0.75], [0.3]); }, 16);
    band(R - 0.5, 3.34, 3.78, ledge); hoop(R - 0.5, 3.32, 0.024, glowLine); hoop(R - 0.52, 3.84, 0.01, glowLine); hoop(R - 0.52, 4.3, 0.01, glowLine);
    const words = print(2048, 128, (c, w, h) => {
      c.fillStyle = tint("050a08"); c.fillRect(0, 0, w, h); c.textBaseline = "middle"; c.fontStretch = "expanded"; let x = 24;
      c.fillStyle = tint(HOT); c.fillRect(x, 32, 13, 64); x += 62; c.fillStyle = tint(LIT); c.font = '800 76px Archivo, sans-serif'; c.fillText("SERVICES", x, 68); x += c.measureText("SERVICES").width + 36;
      c.fillStyle = tint("d5e4dc"); c.font = '650 52px Archivo, sans-serif'; c.letterSpacing = "4px"; c.fillText("SELECTED WORK", x, 69); x += c.measureText("SELECTED WORK").width + 46; c.letterSpacing = "0px";
      c.fillStyle = tint("5a7468"); for (let i = 0; x < w - 40; i++, x += 19) { const t = i % 5 ? 20 : 40; c.fillRect(x, 64 - t / 2, 4, t); }
    }, -9);
    band(R - 0.52, 3.84, 4.3, words);
    band(R - 0.52, 4.3, 4.52, print(1024, 64, (c, w, h) => { c.fillStyle = fade(c, 0, 0, 0, h, [[0, "333d41"], [1, "12181a"]]); c.fillRect(0, 0, w, h); seams(c, w, h, [0.25, 0.75], []); }, 16), R + 0.25);
    // Screen level: dark wall, riveted pillars with a fine light, frames and lamps
    band(R + 0.5, 4.4, 8.1, print(8, 256, (c, w, h) => { c.fillStyle = fade(c, 0, 0, 0, h, [[0, "1d2824"], [0.4, "0b110f"], [1, "141c19"]]); c.fillRect(0, 0, w, h); }));
    const pillarSkin = skin(print(128, 1024, (c, w, h) => {
      c.fillStyle = fade(c, 0, 0, w, 0, [[0, "11171a"], [0.08, "69757b"], [0.16, "3a4449"], [0.55, "2c3539"], [0.86, "20272b"], [0.93, "465157"], [1, "0c1113"]]); c.fillRect(0, 0, w, h);
      c.fillStyle = fade(c, 0, 0, 0, h, [[0, "c5dcd2", 0.28], [0.25, "101614", 0.1], [0.7, "050807", 0.45], [1, "0d3b2a", 0.35]]); c.fillRect(0, 0, w, h); seams(c, w, h, [], [0.13, 0.3, 0.5, 0.7, 0.87]);
      c.fillStyle = "#0008"; for (const y of [0.05, 0.215, 0.4, 0.6, 0.785, 0.94]) for (const x of [0.2, 0.8]) { c.beginPath(); c.arc(x * w, y * h, 3.5, 0, 7); c.fill(); } c.fillStyle = tint("dff5ea"); c.globalAlpha = 0.75; c.fillRect(w * 0.49, h * 0.16, 3, h * 0.66); c.globalAlpha = 1;
    }));
    many(new THREE.BoxGeometry(0.36, 3.6, 0.42), pillarSkin, around(16, R - 0.02, MID + 0.12, 0));
    const bezel = skin(print(640, 512, (c, w, h) => {
      c.fillStyle = fade(c, 0, 0, 0, h, [[0, "7d8a90"], [0.1, "434d52"], [0.5, "262e32"], [1, "181e21"]]); c.fillRect(0, 0, w, h);
      c.strokeStyle = "#ffffff30"; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = "#050807"; c.fillRect(19, 19, w - 38, h - 38); c.strokeStyle = "#000"; c.lineWidth = 5; c.strokeRect(15, 15, w - 30, h - 30); c.fillStyle = "#0009"; for (const x of [10, w - 10]) for (const y of [10, h / 2, h - 10]) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
    }));
    const circuits = skin(print(640, 480, (c, w, h) => { let s = 5; const q = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = tint("060d0a"); c.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) { c.strokeStyle = tint(i % 6 ? "17513a" : i % 12 ? "2a9a6d" : "8a4532"); c.lineWidth = 2; c.beginPath(); let x = q() * w, y = q() * h, d = Math.floor(q() * 4) * 2; c.moveTo(x, y); for (let k = 0; k < 4; k++) { const l = q() * 70 + 16; d += Math.floor(q() * 3) - 1; c.lineTo(x += Math.cos(d * Math.PI / 4) * l, y += Math.sin(d * Math.PI / 4) * l); } c.stroke(); c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); } }));
    const slots = around(16, R, MID, 0.5); // slot i is centred on (i + 0.5) x 22.5 degrees
    many(new THREE.PlaneGeometry(W + 0.26, H + 0.26), bezel, slots.map(([p, t]) => [p.clone().multiply(new THREE.Vector3(0.988, 1, 0.988)), t])); many(new THREE.PlaneGeometry(W, H), circuits, slots.map(([p, t]) => [p.clone().multiply(new THREE.Vector3(0.986, 1, 0.986)), t]));
    const lamps = [], feet = []; for (const [p, t] of slots) for (const s of [-1, 1]) { const o = new THREE.Vector3(s * 1.15, 0, 0.62).applyAxisAngle(new THREE.Vector3(0, 1, 0), t); lamps.push([p.clone().add(o).setY(MID + H / 2 + 0.24), t]); feet.push([p.clone().add(o.clone().multiplyScalar(0.55).add(new THREE.Vector3(s * 0.7, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), t))).setY(MID - H / 2 - 0.19), t]); }
    many(new THREE.BoxGeometry(1.15, 0.05, 0.07), white, lamps); many(new THREE.BoxGeometry(0.2, 0.18, 0.2), flat("232c29"), feet);
    // Upper ledge, balcony, railing and the dark height above
    band(R - 0.45, 8.02, 8.5, print(1024, 128, (c, w, h) => { c.fillStyle = fade(c, 0, 0, 0, h, [[0, "101619"], [0.2, "333d42"], [0.52, "66757b"], [0.8, "2f393d"], [1, "13191b"]]); c.fillRect(0, 0, w, h); seams(c, w, h, [0.5], [0.22]); c.fillStyle = "#000a"; for (const x of [0.46, 0.54]) for (const y of [0.4, 0.8]) { c.beginPath(); c.arc(x * w, y * h, 3, 0, 7); c.fill(); } }, 16), R - 0.3);
    band(R - 0.3, 8.5, 8.74, print(8, 64, (c, w, h) => { c.fillStyle = fade(c, 0, 0, 0, h, [[0, "2fe39b", 0.5], [0.5, "17503a"], [1, "0f1a16"]]); c.fillRect(0, 0, w, h); })); hoop(R - 0.34, 8.62, 0.03, glowLine);
    many(new THREE.BoxGeometry(0.035, 1.05, 0.035), flat("b9cbc3"), around(48, R - 0.1, 9.25, 0)); const rail = flat("55645e"); hoop(R - 0.1, 9.78, 0.022, rail); hoop(R - 0.1, 9.3, 0.014, rail);
    band(R + 3.6, 8.4, 20, print(8, 256, (c, w, h) => { c.fillStyle = fade(c, 0, 0, 0, h, [[0, "020504"], [0.7, "050a08"], [1, "0b1c15"]]); c.fillRect(0, 0, w, h); }));
    many(new THREE.BoxGeometry(0.85, 11, 0.6), skin(print(128, 512, (c, w, h) => { c.fillStyle = fade(c, 0, 0, w, 0, [[0, "0c1113"], [0.1, "667379"], [0.45, "475257"], [0.9, "262e32"], [1, "0a0e10"]]); c.fillRect(0, 0, w, h); c.fillStyle = fade(c, 0, 0, 0, h, [[0, "020504"], [0.45, "020504", 0.7], [1, "020504", 0]]); c.fillRect(0, 0, w, h); seams(c, w, h, [], [0.4, 0.55, 0.7, 0.85]); })), around(24, R + 2.6, 13.6, 0.25));
    const flecks = Array.from({ length: 150 }, () => { const a = rnd() * TAU; return [spot(a, R + 1 + rnd() * 2, 9 + rnd() * 8), -a, 0.6 + rnd()]; }); many(new THREE.PlaneGeometry(0.17, 0.045), flat(LIT, 0.6), flecks.slice(0, 95)); many(new THREE.PlaneGeometry(0.17, 0.045), flat(HOT, 0.7), flecks.slice(95));

    // Podium: three steps, each with its ring of light
    const podium = new THREE.Group(); scene.add(podium);
    const top = skin(print(512, 512, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, tint("1f7a56")); g.addColorStop(0.55, tint("0e2a20")); g.addColorStop(1, tint("0b1512")); c.fillStyle = g; c.fillRect(0, 0, w, w); })), sideSkin = skin(print(8, 64, (c, w, h) => { c.fillStyle = fade(c, 0, 0, 0, h, [[0, "33413c"], [0.3, "17201d"], [1, "060a09"]]); c.fillRect(0, 0, w, h); }));
    const halo = (hex, a) => flat(hex, 1, { transparent: true, opacity: a, depthWrite: false, side: THREE.DoubleSide });
    [[4.05, 0, glowLine, LIT], [3.0, 0.24, hotLine, HOT], [1.45, 0.48, glowLine, LIT]].forEach(([r, y, mat, hex]) => { put(podium, new THREE.CylinderGeometry(r, r + 0.05, 0.24, 120), [sideSkin, top, top], 0, y + 0.12, 0); hoop(r - 0.16, y + 0.26, 0.026, mat, podium); const g = put(podium, new THREE.RingGeometry(r - 0.3, r - 0.01, 120), halo(hex, 0.2), 0, y + 0.248, 0); g.rotation.x = -Math.PI / 2; });

    /* ---------- The globe: glowing points, fine links and a luminous centre ---------- */
    const globe = new THREE.Group(), turning = new THREE.Group(), G = 2.05; scene.add(globe); globe.add(turning);
    const glow = print(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, "d9ffee", 0.95], [0.16, "63f0b6", 0.6], [0.45, "17a873", 0.3], [1, "0b7a4f", 0]].forEach(([at, hex, a]) => g.addColorStop(at, `rgba(${rgb(hex)},${a})`)); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
    const sprite = (size, opacity, z = 0) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); s.position.z = z; globe.add(s); return s; };
    const aura = sprite(8.6, 0.26, -0.6), heart = sprite(4.3, 0.95);
    const bodyInk = { value: new THREE.Color() }, edgeInk = { value: new THREE.Color() }; ink(bodyInk.value, "054a31"); ink(edgeInk.value, "4df0b0");
    put(globe, new THREE.SphereGeometry(G * 0.985, 64, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { body: bodyInk, edge: edgeInk }, vertexShader: "varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}", fragmentShader: "uniform vec3 body,edge;varying vec3 n,v;void main(){float f=clamp(1.-abs(dot(normalize(n),normalize(v))),0.,1.);gl_FragColor=vec4(mix(body,edge,pow(f,3.)*.8),.62+.34*pow(f,3.));}" }));
    const dots = []; for (let i = 0; i < 760; i++) { const y = 1 - 2 * (i + 0.5) / 760, a = i * 2.39996 + (rnd() - 0.5) * 0.35, q = Math.sqrt(1 - y * y), r = G * (1 + (rnd() - 0.3) * 0.02); dots.push(new THREE.Vector3(Math.cos(a) * q * r, y * r, Math.sin(a) * q * r)); }
    const spark = (() => { const c = Object.assign(document.createElement("canvas"), { width: 64, height: 64 }), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "#fff"); g.addColorStop(0.3, "#ffffffb0"); g.addColorStop(1, "#fff0"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const points = (list, hex, size, opacity) => { const m = new THREE.PointsMaterial({ map: spark, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }); ink(m.color, hex); return new THREE.Points(new THREE.BufferGeometry().setFromPoints(list), m); };
    turning.add(points(dots, "d8ffec", 0.085, 1), points(dots.filter((_, i) => i % 9 === 0), "ffffff", 0.16, 1));
    const links = []; dots.forEach((d, i) => { for (const j of [i + 13, i + 21, i + 34]) if (dots[j] && rnd() < 0.62) links.push(d, dots[j]); if (i % 5 === 0) { const e = dots[Math.floor(rnd() * 760)]; if (d.distanceTo(e) < G * 1.25) links.push(d, e); } });
    const linkInk = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }); ink(linkInk.color, "35d697"); turning.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(links), linkInk));
    const threads = new THREE.Group(); globe.add(threads); for (let i = 0; i < 9; i++) put(threads, new THREE.TorusGeometry(G * (1.012 + rnd() * 0.03), 0.008, 5, 120, 2.2 + rnd() * 3.6), i % 3 ? glowLine : hotLine).rotation.set(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3);

    /* ---------- People: one in front of the globe, others around the hall and on the balcony ---------- */
    const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
    const body = (f) => { const g = new THREE.BufferGeometry(), p = new Int16Array(bytes(f.p)), v = new Float32Array(p.length); for (let i = 0; i < v.length; i++) v[i] = p[i] / 16000; g.setAttribute("position", new THREE.BufferAttribute(v, 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(bytes(f.n)), 3, true)); g.setAttribute("color", new THREE.BufferAttribute(new Uint8Array(bytes(f.c)), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(f.i)), 1)); return g; };
    const rim = { value: new THREE.Color() }; ink(rim.value, "4df0b0");
    const cloth = (power, own) => new THREE.ShaderMaterial({ vertexColors: true, uniforms: { rim, power: { value: power }, own: { value: own } }, vertexShader: "varying vec3 c,n,v,w;void main(){vec4 p=vec4(position,1.);vec3 q=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;q=mat3(instanceMatrix)*q;\n#endif\np=modelMatrix*p;w=p.xyz;n=normalize(mat3(modelMatrix)*q);v=normalize(cameraPosition-w);c=color;gl_Position=projectionMatrix*viewMatrix*p;}", fragmentShader: "uniform vec3 rim;uniform float power,own;varying vec3 c,n,v,w;void main(){vec3 N=normalize(n),V=normalize(v),L=normalize(vec3(0.,3.,0.)-w);float f=pow(clamp(1.-dot(N,V),0.,1.),2.6),g=max(dot(N,L),0.),up=N.y*.5+.5;vec3 k=pow(max(c,vec3(0.)),vec3(1.8));gl_FragColor=vec4(k*(own*(.2+.8*up)+g*.5*rim)+rim*(f*(.12+.88*max(dot(N,L)+.45,0.))+g*.035)*power,1.);\n#include <colorspace_fragment>\n}" });
    const guide = put(scene, body(hallFigure.near), cloth(0.7, 1.5), 0, 0, 5.1), crowd = body(hallFigure.far); guide.rotation.y = 0.05;
    const stand = (a, r, y, look) => { const p = spot(a, r, y); return [p, look === undefined ? Math.atan2(p.x, p.z) : look, 0.94 + rnd() * 0.1]; };
    many(crowd, cloth(0.36, 0.34), [-1.0, -1.42, -1.95, 1.02, 1.5, 1.9].map((a) => stand(a, 6.9, 0))); many(crowd, cloth(0.32, 0.22), Array.from({ length: 15 }, (_, i) => stand((i + 0.3 + rnd() * 0.4) / 15 * TAU, R + 0.45, 8.62)));
    const motes = points(Array.from({ length: 260 }, () => new THREE.Vector3((rnd() - 0.5) * 21, rnd() * 11, (rnd() - 0.5) * 21)), "e6fff4", 0.055, 0.75); scene.add(motes);

    /* ---------- The screens: HTML on the wall, so pictures and words stay sharp ---------- */
    const css = new CSS3DRenderer(), cssScene = new THREE.Scene(); $(".h-space").append(css.domElement);
    const underline = new THREE.BoxGeometry(W, 0.055, 0.05), hang = (source, slot, kind) => {
      const el = document.createElement("div"), a = (slot + 0.5) * SLOT; el.className = `h-screen ${kind}`; el.append(...source.querySelector(".h-face").cloneNode(true).children);
      const o = new CSS3DObject(el); o.scale.setScalar(W / 640); o.position.copy(spot(a, R * 0.984, MID)); o.rotation.y = -a; o.visible = false; el.style.pointerEvents = "none"; cssScene.add(o); return Object.assign(o, { el, a, power: 0 });
    };
    const lineAt = (slot) => { const a = (slot + 0.5) * SLOT, m = put(scene, underline, flat(HOT, 1.15)); m.position.copy(spot(a, R * 0.975, MID - H / 2 - 0.02)); m.rotation.y = -a; m.visible = false; return m; };
    const hit = (slot) => { const a = (slot + 0.5) * SLOT, m = put(scene, new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.position.copy(spot(a, R * 0.983, MID)); m.rotation.y = -a; return m; };
    const S = [-2, -1, 0, 1], P = [5, 6, 7, 8], wall = { services: cards.map((c, i) => hang(c, S[i], "s")), projects: projects.map((list) => list.map((li, i) => hang(li, P[i], "p"))) };
    const lines = { services: S.map(lineAt), projects: P.map(lineAt) }, hits = { services: S.map(hit), projects: P.map(hit) }, angle = (n) => (P[0] + 0.5 + n) * SLOT;

    /* ---------- Size ---------- */
    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: innerWidth * innerHeight > 1.4e6 ? 2 : 4 })), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.34, 0.5, 0.78);
    composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
    const fit = {}, cam = {}; let ratio = Math.min(devicePixelRatio, 1.75), w = 1, h = 1;
    function measure() {
      w = canvas.clientWidth; h = canvas.clientHeight; const aspect = w / h, wide = isWall();
      camera.fov = wide ? 46 : clamp(46 + (1.5 - aspect) * 20, 46, 64); camera.aspect = aspect; camera.updateProjectionMatrix();
      renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h); bloom.setSize(w * ratio / 2, h * ratio / 2); css.setSize(w, h);
      const v = Math.tan(camera.fov * Math.PI / 360), edge = 1.5 * SLOT + 0.176, x = Math.sin(edge) * R, z = Math.cos(edge) * R;
      fit.s = clamp(x / (v * aspect * 0.885) - z, -6, 9.5); fit.sy = MID - 0.05 * 2 * v * (R + fit.s) * 0.5;
      fit.p = Math.max(H / (2 * v * 0.465), W / (2 * v * aspect * 0.45)) - R; fit.py = MID - 0.045 * 2 * v * (R + fit.p); fit.v = v;
    }

    /* ---------- Clicks and hover, worked out from the scene so they are exact on turned screens ---------- */
    const ray = new THREE.Raycaster(), at = new THREE.Vector2(); let hovered = null;
    const pick = (e) => { if (!isWall() || e.target.closest("button, a") || !hits[view.phase]) return -1; const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(at, camera); const f = ray.intersectObjects(hits[view.phase])[0]; return f ? hits[view.phase].indexOf(f.object) : -1; };
    const point = (n) => { hovered = n < 0 ? null : n; stage.style.cursor = n < 0 ? "" : "pointer"; };
    stage.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") point(pick(e)); }); stage.addEventListener("pointerleave", () => point(-1));
    stage.addEventListener("click", (e) => { const n = pick(e); if (n < 0) return; point(-1); if (view.phase === "services") pickService(n); else openProject(n); });
    // Keyboard: focusing a card brings its screen into view
    cards.forEach((c, i) => c.addEventListener("focus", () => { if (isWall() && c.matches(":focus-visible")) { choose(i); goTo(SERVICES); } }));
    projects.forEach((list) => list.forEach((li, i) => li.querySelector("button").addEventListener("focus", (e) => { if (isWall() && e.target.matches(":focus-visible")) goTo(FIRST + STEP * i); })));

    const repaint = () => { inks.forEach(apply); prints.forEach((p) => p()); };
    repaint(); measure(); addEventListener("look", repaint); addEventListener("resize", measure);
    let seen = false; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
    let before = performance.now(), time = 0, slow = 0, first = true, shift = 0;
    const part = (a, b, t) => ease(clamp((t - a) / (b - a)));

    function tick(now) {
      requestAnimationFrame(tick);
      const raw = now - before, dt = Math.min(raw, 60) / 1000; before = now;
      if (!first && (!seen || document.hidden)) return;
      slow = raw > 30 && raw < 400 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 80) { slow = 0; if (ratio > 1) ratio = Math.max(1, ratio - 0.4); else if (bloom.enabled) bloom.enabled = false; measure(); } // slower computers: a lighter picture, then no glow
      const move = strength(), wide = isWall(), box = hall.getBoundingClientRect(); time += dt * move;
      const p = wide ? clamp(-box.top / (box.height - innerHeight)) : clamp(-box.top / h) * 0.13, fly = part(0.015, SERVICES - 0.05, p), rise = part(0.09, SERVICES - 0.04, p), turn = part(SERVICES + 0.06, FIRST - 0.015, p);
      const run = clamp((p - FIRST) / STEP, 0, 3), whole = Math.floor(run), along = Math.min(3, whole + part(0.3, 0.7, run - whole));
      const phase = !wide ? "intro" : turn > 0.6 ? "projects" : fly > 0.72 ? "services" : "intro", now3 = phase === "projects" ? Math.round(along) : view.project;
      if (phase !== view.phase || (phase === "projects" && now3 !== view.project && !view.open)) { view.phase = phase; if (wide && !view.open) view.project = now3; point(-1); label(); }
      hall.classList.toggle("arrived", phase !== "intro"); if (wide) $(".h-intro").style.opacity = clamp(1 - (p - 0.02) / 0.06);
      // Camera: towards the globe, up and over it to the screens, then along the wall
      const from = { z: wide ? 10.8 : 11.2, y: wide ? 2.12 : 2.7 }, want = { A: turn * angle(0) + along * SLOT, d: mix(mix(from.z, fit.s, fly), fit.p, turn), y: mix(mix(from.y, fit.sy, rise), fit.py, turn), tip: wide ? 0.02 * (1 - fly) - 0.10 * Math.sin(Math.PI * clamp(fly * 1.15)) : fit.v > 0.5 ? 0.12 : 0.03 };
      const k = first ? 1 : 1 - Math.exp(-dt * 7); for (const n in want) cam[n] = mix(cam[n] ?? want[n], want[n], k);
      const mx = lean.x * move, my = lean.y * move, side = mx * 0.32;
      camera.position.set(-Math.sin(cam.A) * cam.d + Math.cos(cam.A) * side, cam.y - my * 0.14, Math.cos(cam.A) * cam.d + Math.sin(cam.A) * side); camera.rotation.set(cam.tip - my * 0.012, -cam.A - mx * 0.025, 0, "YXZ");
      shift = mix(shift, view.open && wide ? 1 : 0, 1 - Math.exp(-dt * 5)); if (shift > 0.002) camera.setViewOffset(w, h, shift * w * 0.245, 0, w, h); else if (camera.view?.enabled) camera.clearViewOffset(); camera.updateMatrixWorld();
      // The globe sinks out of sight as the screens take over
      const sink = part(0.5, 1, fly), here = turn < 0.98 && sink < 0.995; globe.visible = here; globe.position.y = 3.02 - sink * 4.6; globe.scale.setScalar(1 - sink * 0.25); heart.material.opacity = 0.95 * (1 - sink); aura.material.opacity = 0.26 * (1 - sink); guide.visible = cam.d > 6.2;
      turning.rotation.y = time * 0.09; threads.rotation.set(time * 0.04, -time * 0.07, 0); heart.material.rotation = time * 0.02; words.offset.x = -time * 0.01; motes.rotation.y = time * 0.012; motes.position.y = Math.sin(time * 0.25) * 0.35;
      // Screens light up one after another; the active one is brightest and gets the underline
      const wake = (o, on, power, line, active) => { o.power = mix(o.power, on ? power : 0, 1 - Math.exp(-dt * 6)); o.visible = wide && o.power > 0.01; if (o.visible) { o.el.style.opacity = Math.min(1, o.power * 1.6).toFixed(3); o.el.style.setProperty("--dim", (1 - o.power).toFixed(3)); } if (line) { const s = mix(line.scale.x, active && on ? 1 : 0.001, 1 - Math.exp(-dt * 8)); line.scale.x = s; line.visible = wide && s > 0.01; } };
      wall.services.forEach((o, i) => { const active = i === (hovered !== null && phase === "services" ? hovered : view.chosen); wake(o, fly > 0.42 + i * 0.07 && turn < 0.75, active ? 1 : 0.72, lines.services[i], active && phase === "services"); });
      const since = (now - view.swapped) / 1000; wall.projects.forEach((list, s) => list.forEach((o, i) => { const mine = s === view.chosen, active = i === (hovered !== null && phase === "projects" ? hovered : Math.round(along)); if (!mine) o.power = Math.min(o.power, 0.6); wake(o, mine && turn > 0.12 && since > 0.12 + i * 0.1, active ? 1 : 0.55, mine ? lines.projects[i] : null, active && phase === "projects"); }));
      composer.render(dt); if (wide) css.render(cssScene, camera);
      if (first) { first = false; hall.classList.add("ready"); }
    }
    await renderer.compileAsync(scene, camera);
    if (state !== "waiting") return renderer.dispose();
    state = "3d"; scene3D = { measure }; requestAnimationFrame(tick);
  }
}
