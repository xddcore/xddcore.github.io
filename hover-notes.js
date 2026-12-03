import { sources } from "./jobs-sources.js?v=3";
import { observations } from "./personal-observations.js?v=3";

(() => {
  const toggle = document.getElementById("hover-toggle");
  const note = document.getElementById("hover-note");
  const portraitButton = document.getElementById("portrait-note-toggle");
  const portraitNote = document.getElementById("portrait-note");
  const hoverFields = {
    text: note.querySelector(".hover-note-quote"),
    author: note.querySelector(".hover-note-author"),
    detail: note.querySelector(".hover-note-detail")
  };
  const portraitFields = {
    text: portraitNote.querySelector(".portrait-note-text"),
    author: portraitNote.querySelector(".portrait-note-author"),
    detail: portraitNote.querySelector(".portrait-note-detail")
  };
  const entries = [
    ...observations.map(({ text, underline }) => ({
      text, underline, voice: "personal", author: "董程森", lang: "zh-CN", detail: "手记 · 据公开作品整理"
    })),
    ...sources.flatMap(({ year, notes }) => notes.map(([, text]) => ({
      text, voice: "jobs", author: "Steve Jobs", lang: "en", detail: year + " · 意译"
    })))
  ];
  if (!entries.length) return;
  let deck = [];
  let lastRead;

  const finePointer = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const coarsePointer = matchMedia("(any-pointer: coarse)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const storageKey = "xddcore.jobs-notes";
  // Large linked pictures also serve as reading surfaces. A floating note
  // never takes pointer events, so clicking one still follows the link.
  const controls = 'a:not(.project, .field-photo-link, .pinecone-film), button, input, select, textarea, label, summary, [contenteditable="true"], [role="button"]';
  const protectedAreas = controls + ", details, .feature-image:has(#study-marks:not([hidden])), #study-details, .dune-title";
  const header = document.querySelector(".masthead");
  const menu = header.querySelector(".chapter-menu");
  let preference = null;
  let anchor = null;
  let dwellTimer;
  let hideTimer;
  const dwellMs = 550;

  try { preference = localStorage.getItem(storageKey); } catch { /* Storage is optional. */ }

  function enabled() {
    return preference === null ? !reducedMotion.matches : preference === "on";
  }

  function dismiss() {
    clearTimeout(dwellTimer);
    dwellTimer = undefined;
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

  function chooseNote() {
    if (!deck.length) {
      deck = entries.slice();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      const next = deck.length - 1;
      if (next > 0 && deck[next] === lastRead) {
        [deck[0], deck[next]] = [deck[next], deck[0]];
      }
    }
    return deck[deck.length - 1];
  }

  function renderNote(entry, fields) {
    fields.text.dataset.voice = entry.voice;
    const start = entry.underline ? entry.text.indexOf(entry.underline) : -1;
    if (start >= 0) {
      const phrase = document.createElement("span");
      phrase.className = "note-underline";
      phrase.textContent = entry.underline;
      fields.text.replaceChildren(entry.text.slice(0, start), phrase, entry.text.slice(start + entry.underline.length));
    } else {
      fields.text.textContent = entry.text;
    }
    fields.author.textContent = entry.author;
    fields.author.lang = entry.lang;
    fields.detail.textContent = entry.detail;
  }

  function markRead() {
    lastRead = deck.pop();
    portraitButton.setAttribute("aria-label", "读下一则手记或乔布斯摘录");
  }

  function closePortraitNote() {
    portraitNote.hidden = true;
    portraitButton.setAttribute("aria-expanded", "false");
    note.hidden = false;
  }

  function updateTouchControl() {
    const hasTouch = coarsePointer.matches || navigator.maxTouchPoints > 0;
    portraitButton.closest(".portrait-name").toggleAttribute("data-touch-notes", hasTouch);
  }
  portraitButton.hidden = false;
  coarsePointer.addEventListener("change", updateTouchControl);
  updateTouchControl();

  portraitButton.addEventListener("click", () => {
    cancel();
    note.hidden = true;
    const entry = chooseNote();
    renderNote(entry, portraitFields);
    portraitNote.hidden = false;
    portraitButton.setAttribute("aria-expanded", "true");
    if (!reducedMotion.matches) {
      portraitNote.getAnimations().forEach(animation => animation.cancel());
      portraitNote.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    }
    markRead();
  });

  // A completed tap dismisses the note. Starting a swipe or selecting its text does not.
  // WebKit delivers taps on plain text and images to a body click listener.
  document.body.addEventListener("click", event => {
    if (!portraitNote.hidden && !portraitButton.contains(event.target) &&
        !portraitNote.contains(event.target)) closePortraitNote();
  });
  portraitButton.addEventListener("focusout", event => {
    if (!portraitNote.hidden && event.relatedTarget && !portraitNote.contains(event.relatedTarget)) {
      closePortraitNote();
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !portraitNote.hidden) closePortraitNote();
  });
  window.addEventListener("pagehide", closePortraitNote);

  function skip(target) {
    return !target || document.hidden || !portraitNote.hidden || menu.open || !window.getSelection()?.isCollapsed ||
      target.closest(protectedAreas + ", .masthead, dialog[open]");
  }

  function placementRects(target, minTop, viewportHeight) {
    const actions = controls + ", details[open], #study-marks:not([hidden]), #study-details, .dune-title";
    const headings = "h1, h2, h3, h4, #name-en";
    const text = headings + ", p, dt, dd, figcaption, time, .dates, .dune-title, .pinecone-film > span";
    const reading = target.closest(text);
    const rects = [];
    const lines = document.createRange();

    for (const el of document.querySelectorAll(actions + ", " + text + ", main img, .portrait-cover")) {
      if (el.closest("[hidden], .masthead") || (el.closest("details:not([open])") && !el.closest("summary"))) continue;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom <= minTop || rect.top >= viewportHeight) continue;
      if (el.matches(".portrait-image img")) continue;
      if (el.matches(".portrait-cover")) {
        const wide = matchMedia("(min-width: 701px)").matches;
        rects.push({ important: true,
          left: rect.left + rect.width * (wide ? 0.67 : 0.32),
          right: rect.left + rect.width * (wide ? 0.82 : 0.68),
          top: rect.top + rect.height * 0.39, bottom: rect.top + rect.height * 0.70 });
      } else if (el.matches(actions) || el.tagName === "IMG") {
        rects.push({ ...rect.toJSON(), hard: el.tagName !== "IMG" });
      } else {
        // Use the actual line boxes so the empty end of a short line remains available.
        lines.selectNodeContents(el);
        for (const line of lines.getClientRects()) {
          if (line.width && line.height && line.bottom > minTop && line.top < viewportHeight) {
            rects.push({ ...line.toJSON(), reading: el === reading, important: el.matches(headings) });
          }
        }
      }
    }
    return rects;
  }

  function place(x, y, target) {
    const margin = 12, gap = 19, clearance = 4;
    const width = note.offsetWidth, height = note.offsetHeight;
    const viewportHeight = window.innerHeight;
    const maxLeft = document.documentElement.clientWidth - width - margin;
    const maxTop = viewportHeight - height - margin;
    const minTop = header.getBoundingClientRect().bottom + margin;
    if (maxLeft < margin || maxTop < minTop) return false;

    const rects = placementRects(target, minTop, viewportHeight);
    rects.unshift({ left: x, right: x, top: y, bottom: y, hard: true });
    const clampX = value => Math.max(margin, Math.min(value, maxLeft));
    const clampY = value => Math.max(minTop, Math.min(value, maxTop));
    const nearX = [x + gap, x - width - gap, x - width / 2].map(clampX);
    const nearY = [y + gap, y - height - gap, y - height / 2].map(clampY);
    let best;

    function consider(left, top) {
      let reading = 0, important = 0, covered = 0;
      for (const rect of rects) {
        const overlapX = Math.min(left + width, rect.right + clearance) - Math.max(left, rect.left - clearance);
        const overlapY = Math.min(top + height, rect.bottom + clearance) - Math.max(top, rect.top - clearance);
        if (overlapX <= 0 || overlapY <= 0) continue;
        if (rect.hard) return;
        if (rect.reading) reading += overlapX * overlapY;
        else if (rect.important) important += overlapX * overlapY;
        else covered += overlapX * overlapY;
      }
      const distance = Math.hypot(x - left - width / 2, y - top - height / 2);
      // Compare the active paragraph first, then headings, other content and proximity.
      const difference = best && (reading - best.reading || important - best.important ||
        covered - best.covered || distance - best.distance);
      if (!best || difference < 0) best = { left, top, reading, important, covered, distance };
    }

    for (const top of nearY) for (const left of nearX) consider(left, top);
    if (!best || best.reading || best.important || best.covered) {
      // Any free gap starts at a viewport or obstacle edge. Work from measured
      // rectangles so trying the other positions requires no further layout reads.
      const xs = new Set([margin, maxLeft, ...nearX]);
      const ys = new Set([minTop, maxTop, ...nearY]);
      for (const rect of rects) {
        xs.add(clampX(rect.left - width - clearance));
        xs.add(clampX(rect.right + clearance));
        ys.add(clampY(rect.top - height - clearance));
        ys.add(clampY(rect.bottom + clearance));
      }
      for (const top of ys) for (const left of xs) consider(left, top);
    }
    if (!best) return false;
    note.style.left = best.left + "px";
    note.style.top = best.top + "px";
    return true;
  }

  function reveal() {
    dwellTimer = undefined;
    if (!anchor || !enabled()) return;
    const { x, y } = anchor;
    const target = document.elementFromPoint(x, y);
    if (skip(target)) return;
    const entry = chooseNote();
    renderNote(entry, hoverFields);
    note.toggleAttribute("data-dark", Boolean(target.closest(".portrait-cover, .contact")));
    if (!place(x, y, target)) return;
    markRead();
    note.setAttribute("data-visible", "");
    // One note per pause; a stationary mouse does not start a slideshow.
    hideTimer = setTimeout(dismiss, 5100);
  }

  function scheduleReveal() {
    dismiss();
    dwellTimer = setTimeout(reveal, dwellMs);
  }

  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || event.buttons || !finePointer.matches || !enabled()) {
      cancel();
      return;
    }
    if (!portraitNote.hidden && !event.target.closest(".portrait-cover")) closePortraitNote();
    if (skip(event.target)) {
      dismiss();
      // A wheel scroll can bring readable content under this same position.
      anchor = { x: event.clientX, y: event.clientY };
      return;
    }
    // Ignore tiny trackpad jitter only during a pending or visible reading.
    if (anchor && (dwellTimer !== undefined || note.hasAttribute("data-visible")) &&
        Math.hypot(event.clientX - anchor.x, event.clientY - anchor.y) < 3) return;
    anchor = { x: event.clientX, y: event.clientY };
    scheduleReveal();
  }, { passive: true });

  document.addEventListener("pointerout", event => { if (!event.relatedTarget) cancel(); });
  for (const type of ["pointerdown", "pointercancel", "keydown", "focusin", "visibilitychange"]) {
    document.addEventListener(type, cancel);
  }
  document.addEventListener("selectionchange", () => {
    if (!window.getSelection()?.isCollapsed) cancel();
  });
  document.addEventListener("scroll", () => {
    // The content under a parked mouse changes when a wheel or trackpad scrolls.
    // Wait for scrolling to settle and hit-test the new content.
    if (anchor) scheduleReveal();
  }, { capture: true, passive: true });
  for (const type of ["blur", "resize", "pagehide"]) window.addEventListener(type, cancel);
})();
