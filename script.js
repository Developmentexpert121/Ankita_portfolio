// Paste the Google Apps Script web app URL between the quotes (it ends in /exec).
// Setup steps: google-sheets/SETUP.md
const SHEET_URL = "https://script.google.com/macros/s/AKfycbyCdWdsdZZMoEL08OpZcabkMNIbH3uZs_EZg6UeJnxY6hedmUYtHAfpW7ay8m41D6p7Qg/exec";

const dialog = document.getElementById("contact-form");
const form = dialog.querySelector("form");
const done = dialog.querySelector(".done");
const statusText = dialog.querySelector(".status");
const submit = form.querySelector("[type=submit]");

for (const button of document.querySelectorAll("[data-open-form]")) {
  button.addEventListener("click", () => {
    form.hidden = false;
    done.hidden = true;
    if (button.dataset.service) form.elements.service.value = button.dataset.service;
    dialog.showModal();
    // On touch screens, let visitors see the form before the keyboard opens
    if (matchMedia("(hover: hover)").matches) form.elements.name.focus();
  });
}

dialog.querySelector(".close").addEventListener("click", () => dialog.close());
done.querySelector("button").addEventListener("click", () => dialog.close());

// The extra answers are also written above the message, so they reach the sheet even before its script has columns for them.
// "note" is the message on its own. ("website" is the hidden trap for bots; the visitor's real address is "site".)
function answers() {
  const data = new URLSearchParams(new FormData(form)), get = (name) => (data.get(name) || "").trim();
  const extra = [["Estimated budget", "budget"], ["Company", "company"], ["Website", "site"]].filter(([, name]) => get(name)).map(([label, name]) => `${label}: ${get(name)}`);
  data.set("note", get("message"));
  data.set("message", [...extra, "", get("message")].join("\n").trim());
  return data;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusText.textContent = "";

  if (!SHEET_URL) {
    statusText.textContent = "This form is not connected yet, so your message was not sent.";
    return;
  }

  submit.disabled = true;
  submit.textContent = "Sending...";
  try {
    const response = await fetch(SHEET_URL, {
      method: "POST",
      body: answers(),
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.error);
    form.reset();
    form.hidden = true;
    done.hidden = false;
    done.querySelector("h2").focus();
  } catch (error) {
    console.error("Contact form:", error);
    statusText.textContent = "Your message could not be sent. Please try again, or call 98759 05950.";
  } finally {
    submit.disabled = false;
    submit.textContent = "Send message";
  }
});

/* ---------- Shared settings and small helpers ---------- */
const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
root.classList.add("js");

/* ---------- Image movement: pictures lean towards the mouse, then settle back to the front ----------
   "lean" is the smoothed direction (-1 to 1). With no mouse movement it sways gently. */
const pointer = { x: 0, y: 0, at: -9999 };
const lean = { x: 0, y: 0 };
const strength = () => still ? 0 : { off: 0, soft: 0.5, full: 1 }[look.move] ?? 1;
const canHover = matchMedia("(hover: hover)").matches;
if (!still) {
  const hero = document.querySelector(".welcome");
  const dust = [...document.querySelectorAll(".dust")].map((canvas, near) => ({
    canvas, near, c: canvas.getContext("2d"),
    dots: Array.from({ length: near ? 12 : 44 }, () => ({ x: Math.random(), y: Math.random(), z: 0.4 + Math.random() * 0.6, p: Math.random() * 6.3 })),
  })).filter((layer) => layer.c);
  const fit = () => { for (const { canvas } of dust) { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; } };
  addEventListener("resize", fit);
  fit();
  let last = 0, drift = 0;
  requestAnimationFrame(function follow(now) {
    requestAnimationFrame(follow);
    const dt = Math.min(now - last, 60) / 1000, k = strength(), rest = now - pointer.at > 1100;
    last = now;
    const sway = canHover ? 0.24 : 0.55;
    const x = k * (rest ? Math.sin(now / 1500) * sway : pointer.x), y = k * (rest ? Math.sin(now / 2100) * sway : pointer.y);
    const soft = 1 - Math.exp(-dt * (rest ? 2.2 : 5));
    lean.x = mix(lean.x, x, soft);
    lean.y = mix(lean.y, y, soft);
    if (scrollY > hero.offsetHeight) return;
    hero.style.setProperty("--px", lean.x.toFixed(4));
    hero.style.setProperty("--py", lean.y.toFixed(4));
    drift += dt * k;
    for (const { canvas, near, c, dots } of dust) {
      const { width: w, height: t } = canvas;
      c.clearRect(0, 0, w, t);
      if (!k) continue;
      for (const d of dots) {
        const px = ((d.x + Math.sin(drift * 0.3 + d.p) * 0.012 - lean.x * d.z * (near ? 0.07 : 0.03) + 1) % 1) * w;
        const py = ((((d.y - drift * 0.014 * d.z * (near ? 2 : 1) - lean.y * d.z * 0.03 - scrollY * 0.0003 * d.z) % 1) + 1) % 1) * t;
        c.globalAlpha = (near ? 0.3 : 0.5) * d.z * (0.65 + 0.35 * Math.sin(drift * 1.3 + d.p * 3));
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(px, py, near ? 2 + d.z * 3 : 0.8 + d.z * 1.4, 0, 7);
        c.fill();
      }
    }
  });
}

/* ---------- Welcome: the name runs sideways and follows the scroll direction ---------- */
const welcome = document.querySelector(".welcome");
const header = document.querySelector("header");
const showHeader = () => header.classList.toggle("clear", scrollY < 40);
addEventListener("scroll", showHeader, { passive: true });
showHeader();

if (!still) {
  const track = welcome.querySelector(".track");
  let shift = 0, way = -1, before = scrollY, then = 0;
  requestAnimationFrame(function run(now) {
    requestAnimationFrame(run);
    const dt = Math.min(now - then, 60) / 1000, moved = scrollY - before;
    then = now;
    before = scrollY;
    if (scrollY > welcome.offsetHeight) return;
    if (moved) way = moved > 0 ? -1 : 1;
    const one = track.firstElementChild.offsetWidth;
    shift = (shift + way * one * 0.07 * dt - moved * 0.35) % one;
    track.style.transform = `translate3d(${shift > 0 ? shift - one : shift}px, 0, 0)`;
    welcome.style.setProperty("--sink", `${(scrollY * 0.16).toFixed(1)}px`);
  });
}

// Drag sideways to spin; returns how far the pointer moved since the last call
function spinner(el) {
  let last = null, moved = 0;
  el.addEventListener("pointerdown", (e) => { last = e.clientX; });
  addEventListener("pointermove", (e) => { if (last !== null) { moved += e.clientX - last; last = e.clientX; } }, { passive: true });
  for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => { last = null; });
  return () => { const m = moved; moved = 0; return m; };
}

/* ---------- What I do: a curved gallery; it rests on each photograph, then glides to the next ---------- */
{
  const ring = document.querySelector(".ring");
  const shots = [...ring.querySelectorAll(".shot")], count = shots.length;
  const drag = spinner(ring);
  const lifts = shots.map(() => 0);
  let held = -1; // the photograph under the mouse comes forward and the gallery waits
  let at = 0, target = 0, rest = 0, travelled = 0, pressed = false, then = 0, near = true;
  const offset = (i) => { const d = ((i - at) % count + count) % count; return d > count / 2 ? d - count : d; };
  function place() {
    const width = shots[0].offsetWidth, radius = Math.max(width * 2.35, ring.clientWidth * 0.62), step = Math.min(0.46, width * 1.05 / radius);
    shots.forEach((shot, i) => {
      const d = offset(i), a = d * step, up = lifts[i];
      shot.style.transform = `translate3d(${(Math.sin(a) * radius + lean.x * 18).toFixed(1)}px, ${(lean.y * 10).toFixed(1)}px, ${((Math.cos(a) - 1) * radius + up * 46).toFixed(1)}px) rotateY(${(a * 57.3 * (1 - up * 0.35) + lean.x * 9).toFixed(2)}deg) rotateX(${(-lean.y * 7).toFixed(2)}deg)`;
      shot.style.zIndex = 9 - Math.round(Math.abs(d) * 2);
      shot.style.opacity = clamp((count / 2 - Math.abs(d)) * 3, 0, 1).toFixed(2);
      shot.style.setProperty("--dim", (clamp(Math.abs(d) * 0.3, 0, 0.6) * (1 - up)).toFixed(2));
    });
  }
  place();
  addEventListener("resize", place);
  ring.addEventListener("pointerdown", () => { travelled = 0; pressed = true; });
  for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => { if (pressed) { pressed = false; target = Math.round(target); rest = 0; } });
  shots.forEach((shot, i) => {
    if (canHover) {
      shot.addEventListener("pointerenter", () => { held = i; });
      shot.addEventListener("pointerleave", () => { if (held === i) held = -1; });
    }
    // Click a photograph at the side to bring it to the middle
    shot.addEventListener("click", () => {
      if (travelled > 8) return;
      target = Math.round(at + offset(i));
      rest = 0;
      if (still) { at = target; place(); }
    });
  });
  if (!still) {
    new IntersectionObserver(([entry]) => { near = entry.isIntersecting; }).observe(ring);
    requestAnimationFrame(function run(now) {
      requestAnimationFrame(run);
      const dt = Math.min(now - then, 60) / 1000, pulled = drag();
      then = now;
      if (!near) return;
      const k = strength();
      lifts.forEach((v, i) => { lifts[i] = mix(v, i === held && k ? 1 : 0, 1 - Math.exp(-dt * 8)); });
      ring.style.setProperty("--tx", lean.x.toFixed(3));
      ring.style.setProperty("--ty", lean.y.toFixed(3));
      travelled += Math.abs(pulled);
      target -= pulled / shots[0].offsetWidth;
      if (held < 0 && !pressed && k) rest += dt;
      if (rest > (k < 1 ? 5 : 3.2)) { rest = 0; target += 1; }
      at = mix(at, target, 1 - Math.exp(-dt * (pressed ? 14 : 3.4)));
      place();
    });
  }
}

/* ---------- My Toolkit: repeat each belt so it can loop without a gap ---------- */
for (const list of document.querySelectorAll(".belt ul")) {
  for (let i = 0; i < 3; i++) {
    const copy = list.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    list.after(copy);
  }
}

const kinds = [...document.querySelectorAll(".kinds button")];
for (const button of kinds) button.addEventListener("click", () => {
  const on = button.getAttribute("aria-pressed") !== "true", belts = document.querySelector(".belts");
  for (const other of kinds) other.setAttribute("aria-pressed", on && other === button);
  if (on) belts.dataset.kind = button.dataset.kind; else delete belts.dataset.kind;
});

/* ---------- Back to top: appears after the first screen, fills as the page is read ---------- */
{
  const button = document.querySelector(".to-top"), ring = button.querySelector(".done-so-far");
  let waiting = false;
  const mark = () => {
    waiting = false;
    button.classList.toggle("seen", scrollY > innerHeight * 0.6);
    ring.style.strokeDashoffset = 1 - clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight));
  };
  const later = () => { if (!waiting) { waiting = true; requestAnimationFrame(mark); } };
  addEventListener("scroll", later, { passive: true }); addEventListener("resize", later); mark();
  button.addEventListener("click", () => scrollTo({ top: 0, behavior: still ? "instant" : "smooth" }));
  // The gentle stops at each section wait for the opening animation to end and for the visitor to scroll
  setTimeout(() => {
    for (const type of ["wheel", "keydown", "touchstart"]) addEventListener(type, () => root.classList.add("stops"), { passive: true, once: true });
  }, 4000);
}

// Tilt with the mouse (not on touch screens)
if (!still && matchMedia("(hover: hover)").matches) {
  addEventListener("pointermove", (e) => {
    pointer.x = e.clientX / innerWidth * 2 - 1;
    pointer.y = e.clientY / innerHeight * 2 - 1;
    pointer.at = performance.now();
  }, { passive: true });
}

/* ---------- Theme colour helpers, used by the 3D scenes ---------- */
// Turn a green into the chosen theme colour; other colours (ivory, coral, skin) stay as they are
const toLinear = Float32Array.from({ length: 256 }, (_, i) => i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4);
const toByte = Uint8ClampedArray.from({ length: 4097 }, (_, i) => 255 * (i / 4096 <= 0.0031308 ? i / 4096 * 12.92 : 1.055 * (i / 4096) ** (1 / 2.4) - 0.055));
function shiftColor(r, g, b) {
  const R = toLinear[r], G = toLinear[g], B = toLinear[b];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const hue = Math.atan2(y, x) * 57.29578, part = clamp((38 - Math.abs(((hue - 162 + 540) % 360) - 180)) / 14);
  if (!part) return [r, g, b];
  const turn = look.hue * part / 57.29578, v = 1 + (look.vivid - 1) * part, c = Math.cos(turn) * v, n = Math.sin(turn) * v, p = x * c - y * n, q = x * n + y * c;
  const a1 = (L + 0.3963377774 * p + 0.2158037573 * q) ** 3, a2 = (L - 0.1055613458 * p - 0.0638541728 * q) ** 3, a3 = (L - 0.0894841775 * p - 1.291485548 * q) ** 3;
  const out = (value) => toByte[clamp(value) * 4096 | 0];
  return [out(4.0767416621 * a1 - 3.3077115913 * a2 + 0.2309699292 * a3), out(-1.2684380046 * a1 + 2.6097574011 * a2 - 0.3413193965 * a3), out(-0.0041960863 * a1 - 0.7034186147 * a2 + 1.707614701 * a3)];
}
const isOriginal = () => look.hue === 0 && look.vivid === 1;
const shiftHex = (hex) => isOriginal() ? `#${hex}` : `rgb(${shiftColor(...[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))).join()})`;

/* ---------- Scroll animation: every part moves with the scroll, in both directions ----------
   Headings turn up word by word, text and buttons rise, pictures grow, and Services opens like a window. */
if (!still) {
  const items = [], ease = (t) => 1 - (1 - t) ** 3;
  // Each look gets a value from 0 (not here yet) to 1 (in place)
  const looks = {
    word: (el, v) => { el.style.transform = `perspective(700px) translateY(${(1 - v) * 1.05}em) rotateX(${(v - 1) * 78}deg)`; el.style.opacity = clamp(v * 1.5); },
    rise: (el, v) => { el.style.transform = `translateY(${(1 - v) * 110}px)`; el.style.opacity = clamp(v * 1.25); },
    grow: (el, v) => { el.style.transform = `translateY(${(1 - v) * 150}px) scale(${0.72 + v * 0.28})`; el.style.opacity = clamp(v * 2); },
    tilt: (el, v) => { el.style.transform = `perspective(1300px) translateY(${(1 - v) * 170}px) rotateX(${(1 - v) * 34}deg) scale(${0.84 + v * 0.16})`; el.style.opacity = clamp(v * 2); },
    window: (el, v) => { const w = 1 - v; el.style.clipPath = `inset(${w * 90}px ${w * 5}% 0 ${w * 5}% round ${26 + w * 60}px)`; },
  };
  const clear = (el) => { el.style.transform = el.style.opacity = el.style.clipPath = el.style.willChange = ""; };
  // "pinned" parts sit in a section that holds still, so they follow the section's own position
  const add = (selector, look, { step = 0, from = 0, pinned = false } = {}) => document.querySelectorAll(selector).forEach((el, i) => items.push({ el, look, pinned, late: from + i * step, section: el.closest("section"), now: 0, shown: -1 }));
  const words = (selector, options) => document.querySelectorAll(selector).forEach((heading) => {
    const walk = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT), texts = []; while (walk.nextNode()) texts.push(walk.currentNode);
    for (const text of texts) { const bits = document.createDocumentFragment(); for (const bit of text.data.split(/(\s+)/)) { if (!bit) continue; if (/^\s/.test(bit)) bits.append(" "); else { const word = document.createElement("span"); word.className = "word"; word.textContent = bit; bits.append(word); } } text.replaceWith(bits); }
    heading.querySelectorAll(".word").forEach((el, i) => items.push({ el, look: "word", pinned: false, late: i * 0.035, section: heading.closest("section"), now: 0, shown: -1, anchor: heading, ...options }));
  });
  words("#intro h1"); add("#intro .brief p", "rise", { step: 0.05, from: 0.05 }); add("#intro .next-step", "rise", { from: 0.08 }); add("#intro .ring", "tilt");
  words("#about h2");
  add("#services .h-stage", "window", { pinned: true }); words("#services .h-intro h2", { pinned: true }); add("#services .h-intro p", "rise", { pinned: true, from: 0.12 });
  for (const id of ["process", "stack", "contact"]) { words(`#${id} h2`, { pinned: true }); add(`#${id} .l-copy p`, "rise", { pinned: true, from: 0.1 }); add(`#${id} :is(.l-list, .l-reach)`, "rise", { pinned: true, from: 0.14 }); add(`#${id} .l-closing`, "rise", { pinned: true, from: 0.2 }); }

  const top = (el) => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
  let H = innerHeight;
  function measure() {
    H = innerHeight; const starts = new Map();
    for (const it of items) {
      if (!starts.has(it.section)) starts.set(it.section, it.section.getBoundingClientRect().top + scrollY);
      const S = starts.get(it.section), T = it.pinned ? S : top(it.anchor || it.el);
      it.from = T - H * (it.pinned ? 0.8 : 0.96); it.to = T - H * (it.pinned ? 0.14 : 0.44);
      // A part that is on screen when its section is in place must have arrived by then
      if (!it.pinned && T - S < H) { it.to = Math.min(it.to, S - H * 0.06); it.from = Math.min(it.from, it.to - H * 0.42); }
      it.from += it.late * H; it.to += Math.min(it.late, it.pinned ? 0.2 : 0.1) * H;
    }
    wake();
  }
  let running = false, last = 0;
  function frame(time) {
    const dt = Math.min(time - last, 50) / 1000, y = scrollY, end = document.documentElement.scrollHeight - H; last = time; let busy = false;
    for (const it of items) {
      const goal = !strength() || y >= end - 2 ? 1 : ease(clamp((y - it.from) / (it.to - it.from)));
      it.now += (goal - it.now) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(goal - it.now) < 0.002) it.now = goal; else busy = true; // glides after the scroll
      if (it.now === it.shown) continue;
      it.shown = it.now; if (it.now === 1) clear(it.el); else { it.el.style.willChange = "transform, opacity"; looks[it.look](it.el, it.now); }
    }
    running = busy; if (busy) requestAnimationFrame(frame);
  }
  function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  addEventListener("scroll", wake, { passive: true }); addEventListener("look", wake); addEventListener("resize", measure);
  new ResizeObserver(measure).observe(document.querySelector("main")); document.fonts?.ready.then(measure); measure();
}
