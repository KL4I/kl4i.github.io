// Copy buttons: any <button data-code="..."> copies its code.
document.addEventListener("click", async ev => {
  const b = ev.target.closest("button[data-code]");
  if (!b) return;
  const code = b.dataset.code;
  const ar = document.documentElement.lang === "ar";
  try { await navigator.clipboard.writeText(code); b.textContent = ar ? "تم النسخ" : "Copied"; }
  catch (err) { b.textContent = code; }
  b.classList.add("ok");
  setTimeout(() => { b.textContent = ar ? "نسخ" : "Copy"; b.classList.remove("ok"); }, 1800);
});
