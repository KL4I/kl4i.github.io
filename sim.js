// Shared cost model for the coffee simulator and the 1-vs-1 page. Uses window.KCARDS from cards-data.js.
(function () {
  // What a payment really costs in USD with a card, as a [low, high] range.
  // amt: price, cur: "EUR" or "USD", rate: USD per 1 EUR, opts.load: include card-load fees.
  function cost(card, amt, cur, rate, opts) {
    const f = card.fee || {};
    if (f.na) return null;
    const base = cur === "USD" ? amt : amt * rate;
    const foreign = cur !== "USD" || !!f.minconv; // Bybit programs bill in local money, so USD is foreign too
    const pct = cur === "USD" && !f.minconv ? f.usd : f.eur;
    let lo = base * (1 + pct[0] / 100), hi = base * (1 + pct[1] / 100);
    if (f.minconv && foreign) hi = Math.max(hi, base * 1.02 + Math.max(base * 0.009, f.minconv));
    if (f.fixed) { lo += f.fixed; hi += f.fixed; }
    if (f.small && base <= 5) { lo += f.small; hi += f.small; }
    if (f.load && (!opts || opts.load !== false)) { lo *= 1 + f.load / 100; hi *= 1 + f.load / 100; }
    return { base, lo, hi };
  }
  const money = v => "$" + (v < 10 ? v.toFixed(2) : v < 1000 ? v.toFixed(2) : Math.round(v).toLocaleString("en-US"));
  function fmt(r) {
    if (!r) return "Not published";
    return Math.abs(r.hi - r.lo) < 0.005 ? money(r.lo) : `${money(r.lo)}–${money(r.hi).slice(1)}`;
  }
  function feeText(r) {
    if (!r) return "";
    const a = r.lo - r.base, b = r.hi - r.base, pa = a / r.base * 100, pb = b / r.base * 100;
    if (a < 0.005 && b < 0.005) return "No fees";
    const same = Math.abs(b - a) < 0.005;
    return same ? `+${money(a)} in fees (${pa.toFixed(1)}%)` : `+${money(a)} to ${money(b)} in fees (${pa.toFixed(1)}% to ${pb.toFixed(1)}%)`;
  }
  // Live ECB reference rate, with a fixed fallback.
  const FALLBACK = { rate: 1.0707, date: "2026-12-21" };
  async function getRate() {
    try {
      const r = await fetch("https://api.frankfurter.dev/v1/latest?from=EUR&to=USD", { cache: "no-store" });
      if (!r.ok) throw 0;
      const j = await r.json();
      if (j && j.rates && j.rates.USD) return { rate: j.rates.USD, date: j.date, live: true };
    } catch (e) {}
    return { ...FALLBACK, live: false };
  }
  window.KSIM = { cost, fmt, feeText, money, getRate, FALLBACK };
})();
