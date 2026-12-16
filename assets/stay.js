(() => {
  const S = window.STAY;
  const $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)];
  const P = {
    share: '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"/>',
    heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 12 5.2 5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.500l7 7z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', minus: '<path d="M5 12h14"/>', plus: '<path d="M5 12h14M12 5v14"/>',
    wifi: '<path d="M5 13a10 10 0 0 1 14 0M8.5 16.5a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 20h.01"/>',
    snow: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9 4l3 3 3-3M9 20l3-3 3 3"/>',
    food: '<path d="M3 2v7a2 2 0 0 0 4 0V2M5 2v20M19 15V2c-2.5 1-4 4-4 7v6h4v7"/>',
    car: '<path d="M5 17H3v-5l2-5h14l2 5v5h-2M9 17h6M3 12h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
    washer: '<rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M8 6h.01M11 6h.01"/>',
    paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.8 1Q6.5 17.500 4.5 16.8A3.5 3.5 0 0 1 5.5 10z"/>',
    laptop: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 20h20"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    door: '<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M3 21h18M15 12h.01"/>',
    bed: '<path d="M2 20V5M2 16h20v4M2 11h18a2 2 0 0 1 2 2v3M6 11V8h6v3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>'
  };
  $$("[data-icon]").forEach(e => e.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${P[e.dataset.icon]}</svg>`);

  /* ---------- State, prefilled from the link ---------- */
  const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  const day = s => new Date(s + "T12:00"), add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const nice = s => day(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const money = n => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const today = iso(new Date()), query = new URLSearchParams(location.search);
  const valid = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && s >= today ? s : null;
  const state = { start: valid(query.get("start")), end: valid(query.get("end")), guests: Math.min(Math.max(+query.get("guests") || 2, 1), S.guests), month: null, quote: null };
  let cal = null, calError = false, ctrl;

  /* ---------- Availability rules from Hostaway ---------- */
  const open = s => cal && cal[s] && cal[s].isAvailable && cal[s].status !== "blocked";
  const canStart = s => s >= today && open(s) && !cal[s].closedOnArrival;
  function canEnd(start, end) {
    if (!start || end <= start || !cal[end] || cal[end].closedOnDeparture) return false;
    let n = 0;
    for (let s = start; s < end; s = add(s, 1), n++) if (!open(s)) return false;
    return n >= (cal[start].minimumStay || 1) && (!cal[start].maximumStay || n <= cal[start].maximumStay);
  }
  const nights = () => Math.round((day(state.end) - day(state.start)) / 864e5);

  function drawCalendar() {
    const box = $("cal");
    if (box.hidden) return;
    if (!cal) { box.innerHTML = `<p class="fine">${calError ? `Availability didn't load. <a href="${S.host}/listings/${S.id}">Check it on the booking page</a>.` : "Loading availability…"}</p>`; return; }
    const y = state.month.getFullYear(), m = state.month.getMonth(), choosingEnd = state.start && !state.end;
    let cells = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => `<span>${d}</span>`).join("") + "<i></i>".repeat(new Date(y, m, 1).getDay());
    for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
      const s = iso(new Date(y, m, d));
      const ok = choosingEnd && s > state.start ? canEnd(state.start, s) : canStart(s);
      const cls = s === state.start || s === state.end ? "end" : state.end && s > state.start && s < state.end ? "in" : "";
      cells += `<button type="button" class="${cls}" data-day="${s}" aria-label="${nice(s)}" ${ok || cls === "end" ? "" : "disabled"}>${d}</button>`;
    }
    const min = choosingEnd && cal[state.start].minimumStay > 1 ? ` (${cal[state.start].minimumStay}-night minimum)` : "";
    box.innerHTML = `<div class="cal-head"><button type="button" data-month="-1" aria-label="Previous month" ${iso(state.month).slice(0, 7) <= today.slice(0, 7) ? "disabled" : ""}>‹</button><span>${state.month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</span><button type="button" data-month="1" aria-label="Next month">›</button></div>
      <div class="cal-grid">${cells}</div><div class="cal-foot"><span>${choosingEnd ? "Choose check-out" + min : "Choose check-in"}</span><button type="button" data-clear>Clear dates</button></div>`;
  }
  function showCalendar(which) {
    if (which === "start" && state.end) state.start = state.end = null;
    const b = day(state.start || today);
    state.month = new Date(b.getFullYear(), b.getMonth(), 1, 12);
    $("cal").hidden = false;
    drawCalendar(); render();
  }
  $("cal").addEventListener("click", e => {
    e.stopPropagation();
    const t = e.target.closest("button");
    if (!t || t.disabled) return;
    if (t.dataset.month) { state.month.setMonth(state.month.getMonth() + +t.dataset.month); return drawCalendar(); }
    if ("clear" in t.dataset) state.start = state.end = null;
    else {
      const s = t.dataset.day;
      if (state.start && !state.end && canEnd(state.start, s)) state.end = s;
      else if (canStart(s)) { state.start = s; state.end = null; }
    }
    if (state.start && state.end) $("cal").hidden = true;
    if ("clear" in t.dataset) state.quote = null;
    drawCalendar(); getQuote();
  });

  /* ---------- Exact totals from Hostaway ----------
     The breakdown always has the same rows. While a new quote loads, the last numbers stay
     visible (dimmed), so nothing below them moves. */
  let timer, tallest = 0;
  addEventListener("resize", () => { tallest = 0; $("quote").style.minHeight = ""; });
  const key = () => `${state.start}|${state.end}|${state.guests}`;
  const fresh = () => state.quote && state.quote.key === key() ? state.quote : null;
  function getQuote(delay = 0) {
    clearTimeout(timer);
    ctrl && ctrl.abort();
    state.error = "";
    state.loading = Boolean(state.start && state.end && !fresh());
    render();
    if (state.loading) timer = setTimeout(fetchQuote, delay);
  }
  async function fetchQuote() {
    const wanted = key(), count = nights();
    ctrl = new AbortController();
    try {
      const r = await fetch(`${S.api}/listings/${S.id}/calendar/priceDetails`, { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ startingDate: state.start, endingDate: state.end, numberOfGuests: state.guests }) });
      const j = await r.json();
      if (j.status !== "success") throw new Error("quote");
      state.quote = { ...j.result, key: wanted, nights: count };
    } catch (e) {
      if (e.name === "AbortError") return;
      state.quote = null;
      state.error = "We couldn't get a total just now. Checkout will show it before you pay.";
    }
    state.loading = false;
    render();
  }
  function rows() {
    const q = state.quote, parts = q ? q.components.filter(c => c.isIncludedInTotalPrice && !c.isDeleted) : [];
    const find = n => parts.find(c => c.name === n);
    const cell = c => c ? money(c.total) : q ? money(0) : null;
    const base = find("baseRate");
    const extra = S.extraGuestFee ? parts.find(c => /extra person/i.test(c.title)) : null; // this home charges above 4 guests
    const known = ["baseRate", "cleaningFee", "cityTax", "salesTax", extra?.name];
    return [
      [base ? `${money(base.total / q.nights)} × ${q.nights} night${q.nights > 1 ? "s" : ""}` : "Base rate × nights", cell(base)],
      ["Cleaning fee", cell(find("cleaningFee"))],
      ["City / Tourism tax", cell(find("cityTax"))],
      ["Sales tax", cell(find("salesTax"))],
      ...(S.extraGuestFee ? [["Extra guest fee", cell(extra)]] : []),
      ...parts.filter(c => !known.includes(c.name)).map(c => [c.title, money(c.total)]),
      ["Third-party service fee", "$0"]
    ];
  }
  const perNight = () => Math.round(state.quote.components.find(c => c.name === "baseRate").total / state.quote.nights);

  function render() {
    const ready = state.start && state.end;
    $("inText").textContent = state.start ? nice(state.start) : "Add date";
    $("outText").textContent = state.end ? nice(state.end) : "Add date";
    $("guestText").textContent = `${state.guests} of ${S.guests}`;
    $$("[data-g]").forEach(b => b.disabled = +b.dataset.g < 0 ? state.guests <= 1 : state.guests >= S.guests);
    let rate = "Choose dates", per = "";
    if (state.quote) { rate = "$" + perNight(); per = "/ night"; }
    else if (cal) { const prices = Object.keys(cal).filter(s => s >= today && s < add(today, 90) && open(s)).map(s => cal[s].price); if (prices.length) { rate = "From $" + Math.round(Math.min(...prices)); per = "/ night"; } }
    $("rate").textContent = rate; $("per").textContent = per;
    $("barRate").textContent = per ? `${rate} / night` : "See rates";
    const unavailable = ready && cal && !canEnd(state.start, state.end);
    const stale = !fresh() || unavailable;
    const skeleton = '<i class="skel" aria-label="Loading"></i>';
    const value = v => v ?? (state.loading ? skeleton : "—");
    const note = unavailable ? "Those dates aren't available. Please choose others." : state.error
      || (ready ? "Pet or other optional fees are not included." : "Pick dates to see your total with cleaning and taxes.");
    $("quote").classList.toggle("stale", Boolean(state.quote && stale));
    $("quote").classList.toggle("loading", Boolean(state.loading));
    $("quote").setAttribute("aria-busy", Boolean(state.loading));
    $("quote").innerHTML = rows().map(([a, b]) => `<div><span>${a}</span><span class="num">${value(b)}</span></div>`).join("") +
      `<div class="tot"><span>Total</span><span class="num">${value(state.quote ? money(state.quote.totalPrice) : null)}</span></div><p class="${unavailable ? "warn" : "fine"} note">${note}</p>`;
    // Never shrink: a one-off discount row won't pull the button up again when it goes away
    tallest = Math.max(tallest, $("quote").offsetHeight);
    $("quote").style.minHeight = tallest + "px";
  }
  $$("[data-open]").forEach(b => b.onclick = e => { e.stopPropagation(); showCalendar(b.dataset.open); });
  $$("[data-g]").forEach(b => b.onclick = () => { state.guests += +b.dataset.g; getQuote(400); });
  document.addEventListener("click", e => { if (!e.target.closest("#book,#barBtn")) $("cal").hidden = true; });
  $("barBtn").onclick = () => { showCalendar("end"); $("book").scrollIntoView({ behavior: "smooth" }); };

  /* ---------- Reserve: contact details, summary, then secure checkout ---------- */
  const req = $("request"), form = $("reqForm");
  const stayLine = () => `${S.title} · ${nice(state.start)} to ${nice(state.end)} · ${state.guests} guest${state.guests > 1 ? "s" : ""}`;
  $("reserve").onclick = e => {
    e.stopPropagation();
    if (!state.start || !state.end) return showCalendar("end");
    if (cal && !canEnd(state.start, state.end)) return showCalendar("start");
    // Hostaway's checkout collects the guest's details, so don't ask for them twice.
    // The form below is only used if on-site payment is ever switched on.
    if (!onSite) return location.assign(`${S.host}/checkout/${S.id}?start=${state.start}&end=${state.end}&numberOfGuests=${state.guests}`);
    form.hidden = false; $("summary").hidden = true;
    $("rStay").textContent = stayLine() + (fresh() ? ` · ${money(fresh().totalPrice)}` : "");
    req.showModal();
  };
  form.addEventListener("submit", e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    const rows = [["Home", S.title], ["Check-in", nice(state.start) + ", from 4 PM"], ["Check-out", nice(state.end) + ", by 10 AM"], ["Guests", state.guests],
      ["Total", fresh() ? money(fresh().totalPrice) : "Shown at checkout"], ["Name", f.name], ["Email", f.email], ["Phone", f.phone]];
    if (f.notes) rows.push(["Arrival notes", f.notes]);
    $("sumList").replaceChildren(...rows.map(([k, v]) => { const d = document.createElement("div"); d.append(Object.assign(document.createElement("dt"), { textContent: k }), Object.assign(document.createElement("dd"), { textContent: v })); return d; }));
    const text = rows.map(r => r.join(": ")).join("\n");
    $("pay").href = `${S.host}/checkout/${S.id}?start=${state.start}&end=${state.end}&numberOfGuests=${state.guests}`;
    $("mailHost").hidden = !S.email.includes("@");
    $("mailHost").href = `mailto:${S.email}?subject=${encodeURIComponent("Booking request: " + S.title)}&body=${encodeURIComponent(text)}`;
    $("copySum").textContent = "Copy summary";
    $("copySum").onclick = () => navigator.clipboard.writeText(text).then(() => $("copySum").textContent = "✓ Copied!");
    guest = f;
    if (onSite) resetPayment();
    $("payBox").hidden = !onSite; $("pay").hidden = onSite;
    form.hidden = true; $("summary").hidden = false;
  });
  $("editReq").onclick = () => { form.hidden = false; $("summary").hidden = true; };

  /* ---------- Pay on this page (only when a checkout server and Stripe key are set) ---------- */
  const onSite = Boolean(S.checkoutApi && S.stripeKey);
  let guest, stripeJs, elements, payment;
  const loadStripe = () => window.Stripe ? Promise.resolve() : stripeJs ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://js.stripe.com/v3/"; s.onload = ok; s.onerror = () => { stripeJs = null; no(new Error("The card form didn't load.")); }; document.head.append(s); });
  function resetPayment() {
    elements = payment = null;
    $("card").replaceChildren(); $("payError").textContent = "";
    $("payNow").disabled = false; $("payNow").hidden = false; $("payNow").textContent = "Continue to card details";
    $("summary").querySelector("h3").textContent = "Not booked yet";
  }
  async function openCardForm() {
    const [firstName, ...rest] = guest.name.trim().split(/\s+/);
    const r = await fetch(S.checkoutApi + "/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
      listing: S.id, start: state.start, end: state.end, guests: state.guests, firstName, lastName: rest.join(" "), email: guest.email, phone: guest.phone, notes: guest.notes, agreed: $("agree").checked }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    await loadStripe();
    const stripe = Stripe(S.stripeKey);
    elements = stripe.elements({ clientSecret: j.clientSecret });
    // Card only: Stripe's Link is what adds the Bank and Klarna tabs
    elements.create("payment", { wallets: { link: "never" } }).mount("#card");
    payment = { ...j, stripe };
    $("payNow").textContent = "Pay " + money(j.total);
  }
  async function confirmPayment() {
    const { error } = await payment.stripe.confirmPayment({ elements, redirect: "if_required", confirmParams: { return_url: location.href } });
    if (error) throw new Error(error.message);
    $("payNow").hidden = true; $("card").replaceChildren();
    $("summary").querySelector("h3").textContent = "Confirming your booking…";
    for (let i = 0; i < 20; i++) {
      const s = await (await fetch(`${S.checkoutApi}/status?id=${payment.id}&secret=${encodeURIComponent(payment.clientSecret)}`)).json().catch(() => ({}));
      if (s.state === "booked") return $("summary").querySelector("h3").textContent = s.dryRun ? "Test complete — no real booking made" : "You're booked";
      if (s.state === "released") { $("summary").querySelector("h3").textContent = "Not booked"; return $("payError").textContent = "We couldn't reserve those dates, so your card was not charged."; }
      await new Promise(ok => setTimeout(ok, 1500));
    }
    $("summary").querySelector("h3").textContent = "Still confirming";
    $("payError").textContent = "Please don't pay again. Contact your hosts to check on this booking.";
  }
  $("payNow").onclick = async () => {
    if (!$("agree").checked) return $("payError").textContent = "Please accept the house rules and cancellation policy.";
    if (!guest.name.trim().includes(" ")) return $("payError").textContent = "Please edit your details and add your last name.";
    $("payNow").disabled = true; $("payError").textContent = "";
    try { await (payment ? confirmPayment() : openCardForm()); }
    catch (e) { $("payError").textContent = e.message; }
    $("payNow").disabled = false;
  };

  /* ---------- Photos ---------- */
  $("all").innerHTML = S.photos.map((p, i) => `<figure id="ph${i}"><img src="${p.src}" loading="lazy" alt=""><figcaption></figcaption></figure>`).join("");
  S.photos.forEach((p, i) => { const f = $("ph" + i); f.querySelector("img").alt = p.alt || `${S.title}, photo ${i + 1}`; f.querySelector("figcaption").textContent = p.alt; });
  $$("[data-photo]").forEach(b => b.onclick = () => { $("lightbox").showModal(); $("ph" + b.dataset.photo).scrollIntoView(); });
  $("shots").addEventListener("scroll", () => { const s = $("shots"); $("count").textContent = `${Math.round(s.scrollLeft / s.clientWidth) + 1} / ${s.children.length}`; }, { passive: true });
  $$("#lightbox,#request").forEach(d => d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-close]")) d.close(); }));

  /* ---------- Share, save, menu ---------- */
  $("shareBtn").onclick = () => openShare(S.title, location.origin + location.pathname);
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem("ccb-saved")) || []; } catch (e) {}
  const paintSave = () => { const on = saved.includes(S.id); $("saveBtn").setAttribute("aria-pressed", on); $("saveBtn").querySelector("span").textContent = on ? "Saved" : "Save"; };
  $("saveBtn").onclick = () => { saved = saved.includes(S.id) ? saved.filter(x => x !== S.id) : [...saved, S.id]; try { localStorage.setItem("ccb-saved", JSON.stringify(saved)); } catch (e) {} paintSave(); };
  $("menuBtn").onclick = () => $("menuBtn").setAttribute("aria-expanded", $("links").classList.toggle("open"));

  paintSave(); render();
  fetch(`${S.api}/listings/${S.id}/calendar?startingDate=${today}`).then(r => r.json()).then(j => {
    cal = j.result;
    drawCalendar(); render(); if (state.start && state.end && canEnd(state.start, state.end)) getQuote();
  }).catch(() => { calError = true; drawCalendar(); render(); });
})();
