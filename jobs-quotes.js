import { sources } from "./jobs-sources.js?v=2";

(() => {
  const toggle = document.getElementById("jobs-toggle");
  const note = document.getElementById("jobs-note");
  const quoteText = note.querySelector(".jobs-note-quote");
  const quoteYear = note.querySelector(".jobs-note-year");
  const quotes = sources.flatMap(({ year, notes }) =>
    notes.map(([section, text]) => ({ section, text, year }))
  );
  let remaining = [];

  const finePointer = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const storageKey = "xddcore.jobs-notes";
  const controls = 'a, button, input, select, textarea, label, summary, [contenteditable="true"], [role="button"]';
  const header = document.querySelector(".masthead");
  const menu = header.querySelector(".chapter-menu");
  let preference = null;
  let anchor = null;
  let dwellTimer;
  let hideTimer;
  let lastQuote;
  let lastSection;

  try { preference = localStorage.getItem(storageKey); } catch { /* Storage is optional. */ }

  function enabled() {
    return preference === null ? !reducedMotion.matches : preference === "on";
  }

  function dismiss() {
    clearTimeout(dwellTimer);
    clearTimeout(hideTimer);
    note.removeAttribute("data-visible");
  }

  function cancel() {
    dismiss();
    anchor = null;
  }

  function updatePreference() {
    cancel();
    toggle.hidden = !finePointer.matches;
    toggle.setAttribute("aria-pressed", String(enabled()));
  }

  toggle.addEventListener("click", () => {
    preference = enabled() ? "off" : "on";
    try { localStorage.setItem(storageKey, preference); } catch { /* Keep the choice for this visit. */ }
    updatePreference();
  });
  finePointer.addEventListener("change", updatePreference);
  reducedMotion.addEventListener("change", updatePreference);
  updatePreference();

  function skip(target) {
    return !target || document.hidden || menu.open || !window.getSelection()?.isCollapsed ||
      target.closest(controls + ", .masthead, dialog[open]");
  }

  function place(x, y, target) {
    const margin = 12;
    const gap = 19;
    const width = note.offsetWidth;
    const height = note.offsetHeight;
    const maxLeft = document.documentElement.clientWidth - width - margin;
    const maxTop = window.innerHeight - height - margin;
    const minTop = header.getBoundingClientRect().bottom + margin;
    if (maxLeft < margin || maxTop < minTop) return false;

    // Try each quadrant. Give links and the cover title their own space,
    // then prefer a position outside the paragraph the visitor is reading.
    const protectedRects = [...document.querySelectorAll(controls)]
      .filter(el => !el.parentElement.closest("details:not([open])") || el.matches("summary"))
      .map(el => el.getBoundingClientRect())
      .filter(rect => rect.width && rect.height && rect.bottom > 0 && rect.top < window.innerHeight);
    const xOffsets = [gap, -gap - width, -width / 2];
    const yOffsets = [gap, -gap - height, -height / 2];
    const cover = target.closest(".portrait-cover");
    if (cover) {
      const range = document.createRange();
      for (const text of cover.querySelectorAll("h1, .portrait-role, .portrait-intro p")) {
        const lines = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
        while (lines.nextNode()) {
          range.selectNodeContents(lines.currentNode);
          protectedRects.push(...range.getClientRects());
        }
      }
      // Allow a little extra clearance around the diver in the two cover crops.
      const rect = cover.getBoundingClientRect();
      const wide = matchMedia("(min-width: 701px)").matches;
      const portrait = {
        left: rect.left + rect.width * (wide ? 0.67 : 0.32),
        right: rect.left + rect.width * (wide ? 0.82 : 0.68),
        top: rect.top + rect.height * 0.39,
        bottom: rect.top + rect.height * 0.7
      };
      protectedRects.push(portrait);
      yOffsets.push(portrait.top - height - gap - y, portrait.bottom + gap - y);
    }
    const readingRect = target.closest("p, h2, h3, h4, dt, dd, figcaption")?.getBoundingClientRect();
    let position;
    quadrants: for (const dy of yOffsets) {
      for (const dx of xOffsets) {
        const left = Math.max(margin, Math.min(x + dx, maxLeft));
        const top = Math.max(minTop, Math.min(y + dy, maxTop));
        const overlaps = rect => left < rect.right && left + width > rect.left &&
          top < rect.bottom && top + height > rect.top;
        if ((x >= left && x <= left + width && y >= top && y <= top + height) ||
            protectedRects.some(overlaps)) continue;
        position ??= { left, top };
        if (!readingRect || !overlaps(readingRect)) {
          position = { left, top };
          break quadrants;
        }
      }
    }
    if (!position) return false;
    note.style.left = position.left + "px";
    note.style.top = position.top + "px";
    return true;
  }

  function reveal() {
    const { x, y } = anchor;
    const target = document.elementFromPoint(x, y);
    if (skip(target)) return;
    const section = target.closest("section[id]")?.id;
    if (!remaining.length) remaining = [...quotes];
    const candidates = remaining.filter(quote => quote !== lastQuote);
    const themed = section !== lastSection && section
      ? candidates.filter(quote => quote.section === section) : [];
    const pool = themed.length ? themed : candidates;
    const quote = pool[Math.floor(Math.random() * pool.length)];
    quoteText.textContent = quote.text;
    quoteYear.textContent = quote.year;
    note.toggleAttribute("data-dark", Boolean(target.closest(".portrait-cover, .contact")));
    if (!place(x, y, target)) return;
    remaining.splice(remaining.indexOf(quote), 1);
    lastQuote = quote;
    lastSection = section;
    note.setAttribute("data-visible", "");
    // One note per pause. A stationary pointer never starts a slideshow.
    hideTimer = setTimeout(dismiss, 5100);
  }

  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || event.buttons || !finePointer.matches || !enabled() || skip(event.target)) {
      cancel();
      return;
    }
    if (anchor && Math.hypot(event.clientX - anchor.x, event.clientY - anchor.y) < 7) return;
    dismiss();
    anchor = { x: event.clientX, y: event.clientY };
    dwellTimer = setTimeout(reveal, 900);
  }, { passive: true });

  document.addEventListener("pointerout", event => { if (!event.relatedTarget) cancel(); });
  for (const type of ["pointerdown", "pointercancel", "keydown", "focusin", "visibilitychange"]) {
    document.addEventListener(type, cancel);
  }
  document.addEventListener("selectionchange", () => {
    if (!window.getSelection()?.isCollapsed) cancel();
  });
  document.addEventListener("scroll", cancel, { capture: true, passive: true });
  for (const type of ["blur", "resize", "pagehide"]) window.addEventListener(type, cancel);
})();
