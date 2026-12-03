import { sources } from "./jobs-sources.js?v=2";
import { observations } from "./personal-observations.js?v=1";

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
  const collections = [
    { author: "董程森", lang: "zh-CN", title: "董程森手记", entries: observations },
    {
      author: "Steve Jobs",
      lang: "en",
      title: "乔布斯语录",
      entries: sources.flatMap(({ year, notes }) =>
        notes.map(([section, text]) => ({ section, text, year })))
    }
  ].filter(collection => collection.entries.length);
  if (!collections.length) return;
  let nextCollection = 0;

  const finePointer = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const coarsePointer = matchMedia("(any-pointer: coarse)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const storageKey = "xddcore.jobs-notes";
  const controls = 'a, button, input, select, textarea, label, summary, [contenteditable="true"], [role="button"]';
  const protectedAreas = controls + ", details, .project-plate, .field-photo, .catalog-rings, .catalog-tide";
  const header = document.querySelector(".masthead");
  const menu = header.querySelector(".chapter-menu");
  let preference = null;
  let anchor = null;
  let dwellTimer;
  let hideTimer;
  let lastHoverTime = -Infinity;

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

  function chooseNote(section) {
    const collection = collections[nextCollection];
    if (!collection.remaining?.length) collection.remaining = [...collection.entries];
    let candidates = collection.remaining.filter(entry => entry !== collection.last);
    if (!candidates.length) candidates = collection.remaining;
    const themed = candidates.filter(entry => entry.section === section);
    const pool = themed.length ? themed : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function renderNote(entry, fields) {
    const collection = collections[nextCollection];
    fields.text.textContent = entry.text;
    fields.author.textContent = collection.author;
    fields.author.lang = collection.lang;
    fields.detail.textContent = entry.year ? entry.year + " · 意译" : "手记";
  }

  function markRead(entry) {
    const collection = collections[nextCollection];
    collection.remaining.splice(collection.remaining.indexOf(entry), 1);
    collection.last = entry;
    nextCollection = (nextCollection + 1) % collections.length;
    portraitButton.setAttribute("aria-label", "读下一则" + collections[nextCollection].title);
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
  portraitButton.setAttribute("aria-label", "读一则" + collections[nextCollection].title);
  portraitButton.hidden = false;
  coarsePointer.addEventListener("change", updateTouchControl);
  updateTouchControl();

  portraitButton.addEventListener("click", () => {
    cancel();
    note.hidden = true;
    const entry = chooseNote("story");
    renderNote(entry, portraitFields);
    portraitNote.hidden = false;
    portraitButton.setAttribute("aria-expanded", "true");
    if (!reducedMotion.matches) {
      portraitNote.getAnimations().forEach(animation => animation.cancel());
      portraitNote.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    }
    markRead(entry);
  });

  // A completed tap dismisses the note. Starting a swipe or selecting its text does not.
  // WebKit delivers taps on plain text and images to a body click listener.
  document.body.addEventListener("click", event => {
    if (!portraitNote.hidden && !portraitButton.contains(event.target) &&
        !portraitNote.contains(event.target)) closePortraitNote();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !portraitNote.hidden) closePortraitNote();
  });
  window.addEventListener("pagehide", closePortraitNote);

  function skip(target) {
    return !target || document.hidden || !portraitNote.hidden || menu.open || !window.getSelection()?.isCollapsed ||
      target.closest(protectedAreas + ", .masthead, dialog[open]");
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
    const protectedRects = [...document.querySelectorAll(protectedAreas)]
      .filter(el => !el.parentElement.closest("details:not([open])") || el.matches("summary"))
      .map(el => el.getBoundingClientRect())
      .filter(rect => rect.width && rect.height && rect.bottom > 0 && rect.top < window.innerHeight);
    const xOffsets = [gap, -gap - width, -width / 2];
    const yOffsets = [gap, -gap - height, -height / 2];
    const cover = target.closest(".portrait-cover");
    if (cover) {
      const range = document.createRange();
      for (const text of cover.querySelectorAll("h1, #name-en, .portrait-role, .portrait-intro p")) {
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
    // Moving between empty margins should not open a new note after every short pause.
    const readingText = target.closest("p, h1, h2, h3, h4, dt, dd, li, figcaption, .portrait-signature");
    if (!readingText && performance.now() - lastHoverTime < 18000) return;
    const section = target.closest("section[id]")?.id;
    const entry = chooseNote(section);
    renderNote(entry, hoverFields);
    note.toggleAttribute("data-dark", Boolean(target.closest(".portrait-cover, .contact")));
    if (!place(x, y, target)) return;
    markRead(entry);
    lastHoverTime = performance.now();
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
