// Country checker for the home page. Needs checker-data.js first.
// Tiles must be <li class="tk" data-id="..."> with an empty <div class="st"></div>.
(function () {
  const AR = document.documentElement.lang === "ar";
  const T = AR ? {
    pick: "اختر دولة إقامتك", type: "أو اكتب اسم دولتك", all: "كل الدول",
    yes: "متاحة", virtual: "البطاقة الافتراضية فقط", open: "غير محظورة في هذه الدولة",
    check: "تحقّق من التطبيق", eu: "بطاقة Bybit EU منفصلة (رابطي لا ينطبق)",
    count: (n, c) => `البطاقات المتاحة أو التي تستحق التحقق في ${c}: ${n}. كل البطاقات تبقى ظاهرة أدناه مع حالتها.`,
    hidden: (n) => `البطاقات المخفية لأنها غير متاحة: ${n}.`, showAll: "إظهار الكل",
    foot: "حسب قوائم الدول الرسمية في صفحة كل بطاقة. الإتاحة قد تتغير، والتطبيق هو المرجع النهائي.",
    signup: "سجّل", info: "التفاصيل", no: "غير متاحة"
  } : {
    pick: "Pick the country you live in", type: "Or type your country", all: "All countries",
    yes: "Available", virtual: "Virtual card only", open: "Not blocked in this country",
    check: "Check in the app", eu: "Separate Bybit EU card (my link doesn't apply)",
    count: (n, c) => `${n} cards to consider in ${c}. All cards stay listed below with their status.`,
    hidden: (n) => `${n} cards not available there are hidden.`, showAll: "Show all",
    foot: "Based on the official country lists on each card's page. Availability can change; the app has the final say.",
    signup: "Sign up", info: "Details", no: "Not available"
  };
  const R = window.KRULES, C = window.KCOUNTRIES;
  const has = (r, k, cc) => Array.isArray(r[k]) && r[k].includes(cc);

  function status(id, cc) {
    const r = R[id];
    if (!r) return "check";
    if (has(r, "block", cc)) return "no";
    if (has(r, "eu", cc)) return "eu";
    if (r.type === "allow") {
      if (has(r, "allow", cc)) {
        if (has(r, "virtual", cc) || (r.physical && !r.physical.includes(cc))) return "virtual";
        return "yes";
      }
      if (has(r, "virtual", cc)) return "virtual";
      return has(r, "check", cc) ? "check" : "no";
    }
    if (r.type === "block") {
      if (has(r, "allow", cc)) return "yes";
      if (has(r, "check", cc)) return "check";
      if (has(r, "virtual", cc)) return "virtual";
      return r.unsure ? "check" : "open";
    }
    return "check";
  }

  const box = document.getElementById("checker");
  if (!box) return;
  const li = AR ? 1 : 0;
  const coll = new Intl.Collator(AR ? "ar" : "en");
  const opts = Object.keys(C).sort((a, b) => coll.compare(C[a][li], C[b][li]))
    .map(cc => `<option value="${cc}">${C[cc][li]}</option>`).join("");
  window.kStatus = status;
  box.innerHTML = `
    <div class="globe" id="globe"></div>
    <input class="ck-in" id="ck-in" type="search" list="ck-dl" placeholder="${T.type}" aria-label="${T.type}" autocomplete="off">
    <datalist id="ck-dl">${Object.keys(C).map(cc => `<option value="${C[cc][li]}">`).join("")}</datalist>
    <label class="ck-l" for="ck-sel">${T.pick}</label>
    <select id="ck-sel"><option value="">${T.all}</option>${opts}</select>
    <p class="ck-r" id="ck-r" aria-live="polite"></p>
    <ul class="ck-list" id="ck-list"></ul>
    <p class="src">${T.foot}</p>`;
  const inp = box.querySelector("#ck-in");
  inp.addEventListener("input", () => {
    const q = inp.value.trim().toLowerCase(); if (!q) return;
    const cc = Object.keys(C).find(k => C[k][li].toLowerCase() === q || C[k][0].toLowerCase() === q);
    if (cc) { window.kSelect(cc); inp.blur(); }
  });
  const sel = box.querySelector("select"), out = box.querySelector("#ck-r"), list = box.querySelector("#ck-list");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let showAll = false;

  function apply() {
    const cc = sel.value;
    let shown = 0, hid = 0;
    const rows = [];
    document.querySelectorAll(".tk[data-id]").forEach(tile => {
      const st = tile.querySelector(".st");
      if (!cc) { tile.hidden = false; if (st) { st.textContent = ""; st.className = "st"; } return; }
      const s = status(tile.dataset.id, cc);
      const off = s === "no";
      tile.hidden = false;
      if (st) { st.textContent = off ? T.no : T[s]; st.className = "st s-" + s; }
      if (!off) {
        const name = tile.querySelector(".n"), more = tile.querySelector("a.tl"), su = tile.dataset.link ? { href: tile.dataset.link } : null;
        rows.push(`<li><span class="nm" dir="ltr">${esc(name ? name.textContent : "")}</span><span class="st s-${s}">${esc(T[s])}</span>` +
          `<span class="lk">${more ? `<a href="${esc(more.getAttribute("href"))}">${T.info}</a>` : ""}${su ? `<a href="${esc(su.href)}" target="_blank" rel="noopener">${T.signup}</a>` : ""}</span></li>`);
      }
      off ? hid++ : shown++;
    });
    if (window.kGlobeFocus) window.kGlobeFocus(cc);
    list.innerHTML = cc ? rows.join("") : "";
    if (!cc) { out.innerHTML = ""; return; }
    out.innerHTML = T.count(shown, C[cc][li]);
  }
  sel.addEventListener("change", () => {
    showAll = false;
    try { localStorage.setItem("kcountry", sel.value); } catch (e) {}
    apply();
  });
  try { const saved = localStorage.getItem("kcountry"); if (saved && C[saved]) sel.value = saved; } catch (e) {}
  window.kApplyChecker = apply;
  window.kSelect = cc => { sel.value = C[cc] ? cc : ""; sel.dispatchEvent(new Event("change")); };
  apply();
})();
