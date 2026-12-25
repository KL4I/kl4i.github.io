// Market share section: worldwide crypto card spend (Paymentscan, November 2026) + most-used cards available in a country.
(function () {
  const box = document.getElementById("market");
  if (!box) return;
  const AR = document.documentElement.lang === "ar";
  const TOTAL = 1480; // $M, all tracked card spend in November 2026
  // [name, $M, our card id (if on this site)]
  const D = [["RedotPay", 414, "redotpay"], ["EtherFi", 149.1, "etherfi"], ["KAST", 118.1, "kast"], ["Wirex One", 68.53, "wirex"],
    ["Slash", 62.5], ["Karta", 50.72], ["Plasma One", 37.19, "plasma"], ["Kolo", 22.25, "kolo"], ["Karta.io", 17.67], ["Tria", 13.51],
    ["Coca", 7.507], ["Meru", 7.467], ["Bitget Wallet", 1.786, "bitget"]];
  const RANK = { bitget: 23 };
  const COLORS = ["#e5384f", "#6366f1", "#111827", "#3b3b3b", "#ef4444", "#3b9be8", "#2f5d50", "#4ade80", "#2563eb", "#0e7490", "#93c5fd", "#57534e", "#22c55e"];
  const tiles = {};
  document.querySelectorAll(".tk[data-id]").forEach(t => tiles[t.dataset.id] = { img: t.querySelector("img.face")?.getAttribute("src"), href: t.querySelector("a.tl")?.getAttribute("href") });
  const T = AR ? {
    lead: `عالجت بطاقات الكريبتو ما مجموعه <b>1.48 مليار دولار</b> في نوفمبر 2026، بزيادة 6.9% عن أكتوبر. حصة كل بطاقة من إجمالي الإنفاق المتتبَّع:`,
    others: "بطاقات أخرى وبرامج غير مفصّلة", rank: n => "\u2066#" + n + "\u2069", m: v => "\u2067" + (v >= 1 ? `${v.toFixed(v < 10 ? 2 : 1)} مليون دولار` : `${(v * 1000).toFixed(0)} ألف دولار`) + "\u2069",
    src: 'المصدر: Paymentscan (paymentscan.xyz)، إنفاق البطاقات على البلوكشين في نوفمبر 2026، مع بعض البيانات المقدَّمة من الشركاء (منها RedotPay). الحصص من إجمالي 1.48 مليار دولار.',
    cTitle: "الأكثر استخدامًا المتاحة في دولتك", cPick: "اختر دولتك في مدقّق الدول بالأعلى", cNone: "لا توجد بطاقة من هذه القائمة متاحة مؤكدًا في هذه الدولة.",
    cNote: "مرتّبة حسب الإنفاق العالمي، لأن الإنفاق حسب الدولة غير منشور.", more: "الترتيب الكامل لدولتك ←", world: "عالميًا"
  } : {
    lead: `Crypto cards processed <b>$1.48B</b> in November 2026, up 6.9% from October. Each card's share of all tracked spend:`,
    others: "Other cards & unitemized programs", rank: n => `#${n}`, m: v => v >= 1 ? `$${v.toFixed(v < 10 ? 2 : 1)}M` : `$${(v * 1000).toFixed(0)}K`,
    src: "Source: Paymentscan (paymentscan.xyz), on-chain card spend for November 2026, with some partner-reported feeds (including RedotPay). Shares are of the $1.48B total.",
    cTitle: "Most-used cards available in your country", cPick: "Pick your country in the country checker above", cNone: "None of the cards in this ranking is confirmed available in this country.",
    cNote: "Ranked by worldwide spend, because spend by country isn't published.", more: "Full ranking for your country →", world: "worldwide"
  };
  const sum = D.reduce((a, d) => a + d[1], 0);
  const rows = D.map((d, i) => ({ name: d[0], v: d[1], id: d[2], c: COLORS[i], rank: RANK[d[2]] || i + 1 }));
  rows.push({ name: T.others, v: TOTAL - sum, c: "#cbd5e1", rank: null });

  // donut chart
  const R = 90, C = 2 * Math.PI * R;
  let off = 0;
  const arcs = rows.map((r, i) => {
    const len = r.v / TOTAL * C, a = `<circle class="mk-arc" r="${R}" cx="120" cy="120" fill="none" stroke="${r.c}" stroke-width="44"
      stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" style="--d:${i * .05}s"><title>${r.name}: ${(r.v / TOTAL * 100).toFixed(1)}%</title></circle>`;
    off += len; return a;
  }).join("");
  const top = rows[0];
  const legend = rows.map(r => {
    const t = r.id && tiles[r.id];
    const pic = t && t.img ? `<img src="${t.img}" alt="" loading="lazy">` : `<span class="mk-ph"></span>`;
    const nm = t && t.href ? `<a href="${t.href}">${r.name}</a>` : r.name;
    return `<li><i style="background:${r.c}"></i><span class="mk-rk">${r.rank ? T.rank(r.rank) : ""}</span>${r.rank ? pic : ""}<span class="mk-nm">${nm}</span>
      <span class="mk-v" dir="${AR ? "rtl" : "ltr"}"><b>${T.m(r.v)}</b> <small>(${(r.v / TOTAL * 100).toFixed(1)}%)</small></span></li>`;
  }).join("");
  box.innerHTML = `<p class="mk-lead">${T.lead}</p>
    <div class="mk-g"><div class="mk-chart"><svg viewBox="0 0 240 240" role="img" aria-label="Market share chart">${arcs}
      <text x="120" y="112" text-anchor="middle" class="mk-c1">${top.name}</text><text x="120" y="138" text-anchor="middle" class="mk-c2">${(top.v / TOTAL * 100).toFixed(0)}%</text></svg></div>
    <ol class="mk-list">${legend}</ol></div>
    <div class="mk-country"><h3>${T.cTitle} <span id="mk-cn"></span></h3><div id="mk-cl"></div><p class="src">${T.cNote}</p><a class="mk-more" href="top/">${T.more}</a></div>
    <p class="src">${T.src}</p>`;

  function country() {
    const sel = document.getElementById("ck-sel"), cc = sel ? sel.value : "", out = document.getElementById("mk-cl");
    const C = window.KCOUNTRIES || {};
    document.getElementById("mk-cn").textContent = cc && C[cc] ? `· ${C[cc][AR ? 1 : 0]}` : "";
    if (!cc || !window.kStatus) { out.innerHTML = `<p class="mk-pick">${T.cPick}</p>`; return; }
    const ok = rows.filter(r => r.id && ["yes", "virtual", "open"].includes(window.kStatus(r.id, cc))).slice(0, 3);
    out.innerHTML = ok.length ? `<ol class="mk-top">${ok.map((r, i) => {
      const t = tiles[r.id] || {};
      return `<li><span class="mk-medal">${i + 1}</span>${t.img ? `<img src="${t.img}" alt="">` : ""}<div><a href="${t.href || "#"}">${r.name}</a><small>${T.rank(r.rank)} ${T.world} · ${T.m(r.v)}</small></div></li>`;
    }).join("")}</ol>` : `<p class="mk-pick">${T.cNone}</p>`;
  }
  document.addEventListener("change", e => { if (e.target && e.target.id === "ck-sel") country(); }, true);
  country();
})();
