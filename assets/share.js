/* Share dialog used by the homepage cards and the property pages */
(() => {
  const d = document.createElement("dialog");
  d.className = "box share";
  d.setAttribute("aria-labelledby", "shTitle");
  d.innerHTML = `<button class="close" aria-label="Close">✕</button><h3 id="shTitle">Share this stay</h3><p class="fine" id="shName"></p>
    <div class="copy-row"><input id="shUrl" readonly aria-label="Property link"><button class="btn" id="shCopy" type="button">Copy Link</button></div>
    <div class="targets"></div><button class="btn light" id="shNative" type="button" hidden>More sharing options</button>`;
  document.body.append(d);
  const q = s => d.querySelector(s);
  let current, timer;
  window.openShare = (title, url) => {
    current = { title, url };
    const u = encodeURIComponent(url), t = encodeURIComponent(title), both = encodeURIComponent(`${title}\n${url}`);
    q("#shName").textContent = title; q("#shUrl").value = url; q("#shCopy").textContent = "Copy Link";
    q(".targets").innerHTML = [
      ["WhatsApp", `https://wa.me/?text=${both}`], ["Text message", `sms:?&body=${both}`],
      ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`], ["X (Twitter)", `https://twitter.com/intent/tweet?url=${u}&text=${t}`],
      ["Email", `mailto:?subject=${t}&body=${both}`]
    ].map(([n, h]) => `<a href="${h}"${h.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${n}</a>`).join("");
    q("#shNative").hidden = !navigator.share;
    d.showModal();
  };
  q("#shCopy").onclick = async () => {
    try { await navigator.clipboard.writeText(current.url); }
    catch (e) { q("#shUrl").select(); document.execCommand("copy"); }
    q("#shCopy").textContent = "✓ Copied!";
    clearTimeout(timer); timer = setTimeout(() => q("#shCopy").textContent = "Copy Link", 2200);
  };
  q("#shNative").onclick = () => navigator.share(current).catch(() => {});
  d.addEventListener("click", e => { if (e.target === d || e.target.closest(".close")) d.close(); });
})();
