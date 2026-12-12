// Copy buttons: any <button data-code="..."> copies its code.
document.addEventListener("click", async ev => {
  const b = ev.target.closest("button[data-code]");
  if (!b) return;
  const code = b.dataset.code;
  try { await navigator.clipboard.writeText(code); b.textContent = "Copied"; }
  catch (err) { b.textContent = code; }
  b.classList.add("ok");
  setTimeout(() => { b.textContent = "Copy"; b.classList.remove("ok"); }, 1800);
});
