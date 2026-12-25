// "Most used cards in your country": detects the visitor's country from their IP (or lets them pick),
// keeps the cards available there, and ranks them by public figures: card spend and number of users.
// Needs cards-data.js, checker-data.js and checker.js first.
(function () {
  const AR = document.documentElement.lang === "ar";
  const $ = id => document.getElementById(id);
  const C = window.KCOUNTRIES, CARDS = window.KCARDS || [];
  // Card spend in November 2026, $ millions (Paymentscan, paymentscan.xyz). Only cards that Paymentscan tracks.
  const SPEND = { redotpay: 414, etherfi: 149.1, kast: 118.1, wirex: 68.53, plasma: 37.19, kolo: 22.25, bitget: 1.786 };
  const SPEND_RANK = { redotpay: 1, etherfi: 2, kast: 3, wirex: 4, plasma: 7, kolo: 8, bitget: 23 };
  // Users: only published figures. [number, kind]
  const USERS = {
    wirex: [7e6, AR ? "مستخدم (حسب Wirex، كل التطبيق)" : "users (Wirex, whole app)"],
    redotpay: [5e6, AR ? "تنزيل على Google Play" : "Google Play downloads"],
    kast: [5e5, AR ? "تنزيل على Google Play" : "Google Play downloads"]
  };
  const T = AR ? {
    detecting: "جارٍ تحديد دولتك…", detected: "تم تحديدها من عنوان IP", picked: "اخترتها أنت", guess: "حسب لغة جهازك",
    pick: "غيّر الدولة", none: "لا توجد بطاقة من هذا الموقع متاحة مؤكدًا في هذه الدولة.",
    bySpend: "حسب حجم الإنفاق", byUsers: "حسب عدد المستخدمين",
    spend: v => `\u2067${v >= 1 ? v.toFixed(v < 10 ? 2 : 1) + " مليون" : (v * 1000).toFixed(0) + " ألف"} دولار\u2069`,
    spendL: "إنفاق نوفمبر 2026", world: n => `\u2066#${n}\u2069 عالميًا`,
    users: n => `\u2066${n >= 1e6 ? n / 1e6 + "M+" : n / 1e3 + "K+"}\u2069`,
    noData: "لا توجد أرقام منشورة", more: "متاحة أيضًا في دولتك (لا توجد أرقام عامة)",
    st: { yes: "متاحة", virtual: "افتراضية فقط", open: "غير محظورة", check: "تحقّق من التطبيق" },
    count: (n, c) => `عدد البطاقات المتاحة في ${c}: \u2066${n}\u2069`, det: "التفاصيل"
  } : {
    detecting: "Finding your country…", detected: "detected from your IP", picked: "your choice", guess: "from your device language",
    pick: "Change country", none: "None of the cards on this site is confirmed available in this country.",
    bySpend: "By spending volume", byUsers: "By number of users",
    spend: v => v >= 1 ? `$${v.toFixed(v < 10 ? 2 : 1)}M` : `$${(v * 1000).toFixed(0)}K`,
    spendL: "spent in Nov 2026", world: n => `#${n} worldwide`,
    users: n => n >= 1e6 ? `${n / 1e6}M+` : `${n / 1e3}K+`,
    noData: "No published figures", more: "Also available in your country (no public figures)",
    st: { yes: "Available", virtual: "Virtual only", open: "Not blocked", check: "Check in the app" },
    count: (n, c) => `${n} cards available in ${c}`, det: "Details"
  };
  const flag = cc => cc.replace(/./g, ch => String.fromCodePoint(127397 + ch.charCodeAt(0)));
  const li = AR ? 1 : 0;
  const coll = new Intl.Collator(AR ? "ar" : "en");
  const sel = $("tp-sel");
  sel.innerHTML = Object.keys(C).sort((a, b) => coll.compare(C[a][li], C[b][li]))
    .map(cc => `<option value="${cc}">${flag(cc)} ${C[cc][li]}</option>`).join("");
  let mode = "spend", cc = "", how = "";
  const store = { get() { try { return localStorage.getItem("kl-country"); } catch (e) { return null; } },
                  set(v) { try { localStorage.setItem("kl-country", v); } catch (e) {} } };

  function card(c, i, ok) {
    const sp = SPEND[c.id], us = USERS[c.id];
    return `<li class="tp-it" style="animation-delay:${Math.min(i, 8) * .05}s">
      <span class="tp-rk">${i + 1}</span>
      <a class="tp-img" href="../${c.page}"><img src="../${c.img}" alt="${c.name}" loading="lazy"></a>
      <div class="tp-b"><a class="tp-n" href="../${c.page}">${c.name}</a>
        <span class="tp-st s-${ok}">${T.st[ok] || ""}</span>
        <div class="tp-m">
          <div class="${mode === "spend" ? "on" : ""}"><b>${sp ? T.spend(sp) : "—"}</b><small>${sp ? `${T.spendL} · ${T.world(SPEND_RANK[c.id])}` : T.noData}</small></div>
          <div class="${mode === "users" ? "on" : ""}"><b>${us ? T.users(us[0]) : "—"}</b><small>${us ? us[1] : T.noData}</small></div>
        </div></div></li>`;
  }
  function render() {
    if (!cc || !C[cc]) return;
    $("tp-flag").textContent = flag(cc);
    $("tp-cn").textContent = C[cc][li];
    $("tp-how").textContent = how;
    sel.value = cc;
    const avail = CARDS.map(c => [c, window.kStatus(c.id, cc)]).filter(([, s]) => ["yes", "virtual", "open", "check"].includes(s));
    const key = mode === "spend" ? (c => SPEND[c.id] || 0) : (c => (USERS[c.id] || [0])[0]);
    const ranked = avail.filter(([c]) => key(c) > 0).sort((a, b) => key(b[0]) - key(a[0]));
    const rest = avail.filter(([c]) => key(c) === 0);
    $("tp-count").textContent = T.count(avail.length, C[cc][li]);
    $("tp-list").innerHTML = ranked.length ? ranked.map(([c, s], i) => card(c, i, s)).join("") : `<li class="tp-none">${T.none}</li>`;
    $("tp-rest").innerHTML = rest.length ? `<h3>${T.more}</h3><div class="tp-chips">${rest.map(([c, s]) =>
      `<a href="../${c.page}"><img src="../${c.img}" alt="" loading="lazy"><span>${c.name}</span></a>`).join("")}</div>` : "";
  }
  function setCountry(v, h) { cc = v; how = h; render(); }
  sel.addEventListener("change", () => { store.set(sel.value); setCountry(sel.value, T.picked); });
  document.querySelectorAll(".tp-seg button").forEach(b => b.addEventListener("click", () => {
    mode = b.dataset.m;
    document.querySelectorAll(".tp-seg button").forEach(x => x.classList.toggle("on", x === b));
    render();
  }));

  const saved = store.get();
  if (saved && C[saved]) { setCountry(saved, T.picked); return; }
  const fromLang = () => { const m = (navigator.language || "").match(/-([A-Z]{2})$/i); return m && C[m[1].toUpperCase()] ? m[1].toUpperCase() : (AR ? "SA" : "US"); };
  $("tp-how").textContent = T.detecting;
  const timeout = ms => new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms));
  const ask = (url, pick) => Promise.race([fetch(url).then(r => r.ok ? r.text() : Promise.reject()).then(pick), timeout(4000)]);
  ask("https://api.country.is/", t => JSON.parse(t).country)
    .catch(() => ask("https://ipapi.co/country/", t => t.trim()))
    .then(v => { v = (v || "").toUpperCase(); if (!C[v]) throw 0; setCountry(v, T.detected); })
    .catch(() => setCountry(fromLang(), T.guess));
})();
