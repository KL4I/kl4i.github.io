// 3D globe for the country checker: drag to spin, tap a country to see its cards.
// Needs vendor/d3-array.min.js, vendor/d3-geo.min.js, checker-data.js and checker.js first.
(function () {
  const wrap = document.getElementById("globe");
  if (!wrap || !window.d3 || !d3.geoOrthographic) return;
  const AR = document.documentElement.lang === "ar";
  const C = window.KCOUNTRIES, R = window.KRULES, IDS = Object.keys(R);
  const T = AR
    ? { hint: "دوّر الأرض بإصبعك في أي اتجاه، واضغط على دولة لرؤية بطاقاتها.", scatter: "بعثر البطاقات", more: "بطاقات مؤكدة أكثر", fewer: "أقل", zin: "تكبير", zout: "تصغير", cards: (a, b) => `${a} مؤكدة · ${b} للتحقق من التطبيق`, credit: "الخريطة: Natural Earth" }
    : { hint: "Spin the Earth any way with your finger, tap a country to see its cards.", scatter: "Scatter cards", more: "More confirmed cards", fewer: "Fewer", zin: "Zoom in", zout: "Zoom out", cards: (a, b) => `${a} confirmed · ${b} to check in app`, credit: "Map: Natural Earth" };

  wrap.innerHTML = `
    <div class="gl-stage"><canvas aria-label="${T.hint}" role="img"></canvas>
      <div class="gl-tip" hidden></div>
      <div class="gl-float"></div>
      <div class="gl-zoom"><button type="button" class="btn" data-z="1.25" aria-label="${T.zin}">+</button><button type="button" class="btn" data-z="0.8" aria-label="${T.zout}">−</button><button type="button" class="btn gl-sc">${T.scatter}</button></div>
    </div>
    <p class="gl-hint">${T.hint}</p>
    <div class="gl-key"><span>${T.fewer}</span><i></i><span>${T.more}</span></div>
    <p class="gl-credit">${T.credit}</p>`;
  const canvas = wrap.querySelector("canvas"), ctx = canvas.getContext("2d");
  const tip = wrap.querySelector(".gl-tip");
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--globe").trim() || getComputedStyle(document.documentElement).getPropertyValue("--mint").trim() || "#b8f5d0";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const proj = d3.geoOrthographic().clipAngle(90).precision(0.4);
  const path = d3.geoPath(proj, ctx);
  const grat = d3.geoGraticule10();
  let world = null, size = 0, zoom = 1, rot = [-10, -20, 0], selected = "", hover = "", spinning = !reduce, anim = null;
  const counts = {};
  const WIN = /Windows/.test(navigator.userAgent);
  const flag = cc => String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65));
  let marks = [];

  // how many cards are confirmed available (not "check" or "no") in each country
  function countFor(cc) {
    if (counts[cc] != null) return counts[cc];
    let n = 0, m = 0;
    for (const id of IDS) { const s = window.kStatus(id, cc); if (s === "yes" || s === "virtual" || s === "open") n++; else if (s === "check" || s === "eu") m++; }
    return (counts[cc] = [n, m]);
  }
  function hexToRgb(h) {
    h = h.replace("#", ""); if (h.length === 3) h = h.split("").map(c => c + c).join("");
    const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  const A = hexToRgb(accent), LAND = [214, 220, 226];
  const MAX = Math.max(1, IDS.length - 6);
  function fill(cc) {
    if (!C[cc]) return "rgb(150,156,162)";
    const t = Math.min(1, countFor(cc)[0] / MAX);
    const c = LAND.map((v, i) => Math.round(v + (A[i] - v) * t));
    return `rgb(${c})`;
  }

  function resize() {
    const w = Math.min(wrap.clientWidth, 520);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    size = w;
    canvas.style.width = canvas.style.height = w + "px";
    canvas.width = canvas.height = Math.round(w * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function draw() {
    if (!size) return;
    const r = size / 2 * 0.9 * zoom, cx = size / 2, cy = size / 2;
    proj.scale(r).translate([cx, cy]).rotate(rot);
    ctx.clearRect(0, 0, size, size);
    // atmosphere glow
    const glow = ctx.createRadialGradient(cx, cy, r * 0.96, cx, cy, r * 1.12);
    glow.addColorStop(0, "rgba(120,190,255,.45)"); glow.addColorStop(1, "rgba(120,190,255,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, r * 1.12, 0, 2 * Math.PI); ctx.fill();
    // ocean with light from the top left
    const sea = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    sea.addColorStop(0, "#2d6fb0"); sea.addColorStop(0.6, "#123e6e"); sea.addColorStop(1, "#071a33");
    ctx.fillStyle = sea; ctx.beginPath(); path({ type: "Sphere" }); ctx.fill();
    ctx.beginPath(); path(grat); ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 0.6; ctx.stroke();
    if (world) {
      for (const f of world.features) {
        ctx.beginPath(); path(f);
        ctx.fillStyle = f.id === selected ? "#0b0b0b" : fill(f.id); ctx.fill();
        ctx.strokeStyle = "rgba(11,11,11,.55)"; ctx.lineWidth = f.id === hover ? 1.6 : 0.5; ctx.stroke();
      }
      // flags on countries with at least one confirmed card
      const fr = Math.max(7, Math.min(16, size / 46 * Math.sqrt(zoom)));
      const front = [-rot[0], -rot[1]];
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (const m of marks) {
        if (zoom < 1.5 && m.a < 0.002 && m.id !== selected) continue;
        if (d3.geoDistance(m.c, front) > 1.35) continue;
        const pt = proj(m.c); if (!pt) continue;
        ctx.beginPath(); ctx.arc(pt[0], pt[1], fr, 0, 2 * Math.PI);
        ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 4; ctx.fill(); ctx.shadowBlur = 0;
        if (WIN) { ctx.fillStyle = "#0b0b0b"; ctx.font = `700 ${fr * 0.8}px Inter,sans-serif`; ctx.fillText(m.id, pt[0], pt[1] + 0.5); }
        else { ctx.font = `${fr * 1.5}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.fillText(flag(m.id), pt[0], pt[1] + fr * 0.08); }
      }
      const s = world.features.find(f => f.id === selected);
      if (s) { ctx.beginPath(); path(s); ctx.strokeStyle = accent; ctx.lineWidth = 2.2; ctx.stroke(); }
    }
    // shading so it reads as a ball
    const shade = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.05, cx, cy, r * 1.02);
    shade.addColorStop(0, "rgba(255,255,255,.22)"); shade.addColorStop(0.45, "rgba(255,255,255,0)");
    shade.addColorStop(0.85, "rgba(0,0,0,.18)"); shade.addColorStop(1, "rgba(0,0,0,.45)");
    ctx.fillStyle = shade; ctx.beginPath(); path({ type: "Sphere" }); ctx.fill();
    ctx.beginPath(); path({ type: "Sphere" }); ctx.strokeStyle = "rgba(11,11,11,.6)"; ctx.lineWidth = 1; ctx.stroke();
  }

  function pick(x, y) {
    if (!world) return null;
    const p = proj.invert([x, y]);
    if (!p || d3.geoDistance(p, [-rot[0], -rot[1]]) > Math.PI / 2) return null;
    const f = world.features.find(f => C[f.id] && d3.geoContains(f, p));
    return f ? f.id : null;
  }

  function flyTo(cc) {
    const f = world && world.features.find(f => f.id === cc);
    if (!f) return;
    const [lon, lat] = d3.geoCentroid(f);
    const from = rot.slice(), to = [-lon, -Math.max(-60, Math.min(60, lat)), 0];
    let d = to[0] - from[0]; d = ((d + 540) % 360) - 180; to[0] = from[0] + d;
    if (anim) cancelAnimationFrame(anim);
    if (reduce) { rot = to; draw(); return; }
    const t0 = performance.now(), dur = 900;
    const step = now => {
      let t = Math.min(1, (now - t0) / dur); t = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      rot = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, 0];
      draw(); anim = t < 1 ? requestAnimationFrame(step) : null;
    };
    anim = requestAnimationFrame(step);
  }

  // keep spinning after a flick, slowing down
  function fling(v) {
    let [vx, vy] = v, last = performance.now();
    const step = now => {
      const dt = now - last; last = now;
      rot = [rot[0] + vx * dt, Math.max(-80, Math.min(80, rot[1] + vy * dt)), 0];
      const f = Math.pow(0.94, dt / 16); vx *= f; vy *= f;
      draw();
      anim = Math.abs(vx) + Math.abs(vy) > 0.002 ? requestAnimationFrame(step) : null;
    };
    anim = requestAnimationFrame(step);
  }

  // card pictures floating around the globe; "Scatter" tosses new ones
  const floatBox = wrap.querySelector(".gl-float");
  const pool = [...document.querySelectorAll(".tk")].map(t => ({ img: t.querySelector("img.face")?.getAttribute("src"), href: t.querySelector("a.tl")?.getAttribute("href"), name: t.querySelector(".n")?.textContent || "" })).filter(c => c.img && c.href);
  const SLOTS = [[-4, 4, -12], [62, 0, 10], [66, 62, -8], [-2, 66, 9]];
  function scatter(first) {
    if (!pool.length) return;
    const picks = pool.slice().sort(() => Math.random() - .5).slice(0, 4);
    floatBox.innerHTML = picks.map((c, i) => {
      const [x, y, r] = SLOTS[i], j = first ? 0 : (Math.random() * 10 - 5);
      return `<a class="gl-card" href="${c.href}" style="--x:${x + j * .6}%;--y:${y + j}%;--r:${r + j}deg;--d:${i * .08}s" aria-label="${c.name}"><img src="${c.img}" alt="" loading="lazy"></a>`;
    }).join("");
    requestAnimationFrame(() => floatBox.querySelectorAll(".gl-card").forEach(a => a.classList.add("in")));
  }
  wrap.querySelector(".gl-sc").addEventListener("click", () => scatter(false));
  scatter(true);

  window.kGlobeFocus = cc => {
    selected = cc || ""; spinning = false;
    if (cc) { if (zoom < 1.6) zoom = 1.6; flyTo(cc); } else { zoom = 1; draw(); }
  };

  // auto-spin until the visitor touches the globe
  let last = 0;
  function tick(now) {
    if (spinning) { if (last) rot[0] += (now - last) * 0.006; last = now; draw(); requestAnimationFrame(tick); }
  }

  // drag to rotate; a tap with little movement picks a country
  let down = null;
  canvas.addEventListener("pointerdown", e => {
    down = { x: e.clientX, y: e.clientY, r: rot.slice(), moved: false, id: e.pointerId, touch: e.pointerType === "touch" };
    spinning = false; if (anim) { cancelAnimationFrame(anim); anim = null; }
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    const b = canvas.getBoundingClientRect();
    if (down && e.pointerId === down.id) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) down.moved = true;
      const k = 180 / (size * zoom) * 0.9;
      const now = performance.now(), nr = [down.r[0] + dx * k, Math.max(-80, Math.min(80, down.r[1] - dy * k)), 0];
      if (down.lt) { const dt = Math.max(1, now - down.lt); down.v = [(nr[0] - rot[0]) / dt, (nr[1] - rot[1]) / dt]; }
      down.lt = now; rot = nr;
      draw(); tip.hidden = true; return;
    }
    if (e.pointerType !== "mouse") return;
    const cc = pick(e.clientX - b.left, e.clientY - b.top);
    if (cc !== hover) { hover = cc || ""; draw(); }
    if (cc) {
      tip.hidden = false; tip.textContent = `${C[cc][AR ? 1 : 0]} · ${T.cards(...countFor(cc))}`;
      tip.style.left = (e.clientX - b.left) + "px"; tip.style.top = (e.clientY - b.top) + "px";
    } else tip.hidden = true;
  });
  const end = e => {
    if (!down || e.pointerId !== down.id) return;
    const moved = down.moved, v = down.v, lt = down.lt; down = null;
    if (moved && v && performance.now() - lt < 80 && !reduce) fling(v);
    if (!moved && e.type === "pointerup") {
      const b = canvas.getBoundingClientRect();
      const cc = pick(e.clientX - b.left, e.clientY - b.top);
      if (cc && window.kSelect) window.kSelect(cc);
    }
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("pointerleave", () => { if (hover) { hover = ""; draw(); } tip.hidden = true; });
  wrap.querySelectorAll("[data-z]").forEach(b => b.addEventListener("click", () => {
    zoom = Math.max(1, Math.min(4, zoom * +b.dataset.z)); draw();
  }));

  new ResizeObserver(resize).observe(wrap);
  resize();
  fetch(new URL("world.json", document.baseURI)).then(r => r.json()).then(w => {
    world = w;
    marks = w.features.filter(f => C[f.id] && countFor(f.id)[0] > 0).map(f => ({ id: f.id, c: d3.geoCentroid(f), a: d3.geoArea(f) }));
    const cur = document.getElementById("ck-sel");
    if (cur && cur.value) { selected = cur.value; spinning = false; flyTo(cur.value); } else draw();
    if (spinning) requestAnimationFrame(tick);
  }).catch(() => { wrap.hidden = true; });
})();
