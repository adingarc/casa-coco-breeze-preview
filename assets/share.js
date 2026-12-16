/* Share sheet used by the homepage cards and the property pages */
(() => {
  const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const fill = d => `<svg viewBox="0 0 24 24" fill="currentColor">${d}</svg>`;
  const ICONS = {
    copy: line('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
    check: line('<path d="M20 6 9 17l-5-5"/>'),
    x: fill('<path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L.8 2h6.4l4.4 5.9L18.9 2zm-1.1 18h1.7L6.3 3.9H4.4L17.8 20z"/>'),
    facebook: fill('<path d="M13.6 22v-8.2h2.8l.5-3.4h-3.3V8.2c0-1 .4-1.8 1.9-1.8H17V3.5c-.4-.1-1.3-.2-2.4-.2-2.6 0-4.3 1.5-4.3 4.4v2.7H7.4v3.4h2.9V22h3.3z"/>'),
    whatsapp: line('<path d="M3 21l1.6-4.6A9 9 0 1 1 8 19.6L3 21z"/><path fill="currentColor" stroke="none" d="M8.6 7.6c.3-.5.9-.5 1.2-.1l1.1 2.4-.8 1.1c.7 1.5 1.8 2.5 3.3 3.2l.9-1 2.3 1.1c.2 1.2-.9 2.3-2.2 2.2-3.7-.4-6.700-3.500-6.9-6.900 0-.9.5-1.600 1.100-2z"/>'),
    linkedin: fill('<path d="M5.3 3a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zM3.3 9h4v12h-4V9zm6.4 0h3.8v1.7c.6-1 2-2 3.900-2 3.400 0 4.100 2.200 4.100 5.200V21h-4v-6.300c0-1.500 0-3-1.900-3s-2.100 1.300-2.100 2.900V21h-3.8V9z"/>'),
    sms: fill('<path d="M12 3C6.500 3 2 6.600 2 11c0 2.500 1.400 4.700 3.700 6.200L5 21l4.200-2.300c.9.2 1.800.3 2.8.3 5.500 0 10-3.600 10-8s-4.500-8-10-8z"/>'),
    email: line('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>'),
    more: fill('<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>')
  };
  const d = document.createElement("dialog");
  d.className = "sheet";
  d.setAttribute("aria-labelledby", "shTitle");
  d.innerHTML = `<div class="sh-head"><h3 id="shTitle">Share this stay</h3><button class="sh-close" type="button" aria-label="Close">${line('<path d="M18 6 6 18M6 6l12 12"/>')}</button></div>
    <div class="sh-card"><img id="shImg" alt=""><b id="shName"></b><span id="shUrl"></span></div>
    <div class="sh-row" id="shRow"></div><p class="sh-status" id="shStatus" role="status"></p>`;
  document.body.append(d);
  const q = s => d.querySelector(s);
  let current, timer, closing;
  const close = () => {
    if (!d.open || closing) return;
    d.classList.add("closing");
    closing = setTimeout(() => { d.close(); d.classList.remove("closing"); closing = null; }, 260);
  };

  window.openShare = (title, url, image) => {
    current = { title, url };
    const u = encodeURIComponent(url), t = encodeURIComponent(title), both = encodeURIComponent(`${title}\n${url}`);
    q("#shName").textContent = title;
    q("#shUrl").textContent = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
    q("#shImg").src = image || document.querySelector('meta[property="og:image"]')?.content || "";
    q("#shStatus").textContent = "";
    const items = [
      ["copy", "Copy link"],
      ["x", "X", `https://twitter.com/intent/tweet?url=${u}&text=${t}`],
      ["facebook", "Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
      ["whatsapp", "WhatsApp", `https://wa.me/?text=${both}`],
      ["linkedin", "LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
      ["sms", "Messages", `sms:?&body=${both}`],
      ["email", "Email", `mailto:?subject=${t}&body=${both}`],
      ...(navigator.share ? [["more", "More"]] : [])
    ];
    q("#shRow").innerHTML = items.map(([k, label, href], i) => {
      const tag = href ? "a" : "button";
      const attrs = href ? `href="${href}"${href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}` : `type="button" data-act="${k}"`;
      return `<${tag} class="sh-item sh-${k}" style="--i:${i}" ${attrs}><span class="sh-dot">${ICONS[k]}</span><span class="sh-label">${label}</span></${tag}>`;
    }).join("");
    d.showModal();
    d.tabIndex = -1; d.focus(); // keeps iPhones from drawing a box around the close button
    q("#shRow").scrollLeft = 0;
  };

  async function copy(button) {
    try { await navigator.clipboard.writeText(current.url); }
    catch (e) {
      const t = Object.assign(document.createElement("textarea"), { value: current.url });
      d.append(t); t.select(); document.execCommand("copy"); t.remove();
    }
    button.classList.add("done");
    button.querySelector(".sh-dot").innerHTML = ICONS.check;
    button.querySelector(".sh-label").textContent = "Copied!";
    q("#shStatus").textContent = "Link copied";
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.classList.remove("done");
      button.querySelector(".sh-dot").innerHTML = ICONS.copy;
      button.querySelector(".sh-label").textContent = "Copy link";
    }, 2200);
  }

  d.addEventListener("click", e => {
    if (e.target === d || e.target.closest(".sh-close")) return close();
    const act = e.target.closest("[data-act]");
    if (act?.dataset.act === "copy") copy(act);
    if (act?.dataset.act === "more") navigator.share(current).catch(() => {});
  });
  d.addEventListener("cancel", e => { e.preventDefault(); close(); });
})();
