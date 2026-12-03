(() => {
  const links = [...document.querySelectorAll("a.photo-zoom")];
  if (!links.length || typeof HTMLDialogElement === "undefined" ||
      typeof HTMLDialogElement.prototype.showModal !== "function") return;

  const viewer = document.createElement("dialog");
  viewer.className = "photo-viewer";
  viewer.setAttribute("aria-label", "摄影作品大图");
  viewer.innerHTML = `
    <header class="viewer-header">
      <button class="viewer-close" type="button" autofocus>关闭 <span aria-hidden="true">×</span></button>
    </header>
    <div class="viewer-stage"><img alt=""></div>
    <footer class="viewer-footer">
      <div class="viewer-caption" aria-live="polite" aria-atomic="true">
        <span class="viewer-title"></span>
        <span class="viewer-count"></span>
      </div>
      <div class="viewer-controls">
        <button type="button" aria-label="上一张" aria-keyshortcuts="ArrowLeft">←</button>
        <button type="button" aria-label="下一张" aria-keyshortcuts="ArrowRight">→</button>
      </div>
    </footer>
  `;
  document.body.append(viewer);

  const stage = viewer.querySelector(".viewer-stage");
  const image = stage.querySelector("img");
  const title = viewer.querySelector(".viewer-title");
  const count = viewer.querySelector(".viewer-count");
  const [previous, next] = viewer.querySelectorAll(".viewer-controls button");
  let current = 0;
  let opener;

  function show(index) {
    current = (index + links.length) % links.length;
    const link = links[current];
    const thumbnail = link.querySelector("img");
    image.alt = thumbnail?.alt || "";
    image.src = link.href;
    title.textContent = link.closest("figure")?.querySelector("figcaption")?.textContent.trim() || image.alt;
    count.textContent = `${current + 1} / ${links.length}`;
  }

  function open(selection) {
    opener = links[selection.origin];
    show(selection.current);
    if (!viewer.open) viewer.showModal();
  }

  function step(direction) {
    show(current + direction);
    const selection = { ...history.state.folioViewer, current };
    history.replaceState({ ...history.state, folioViewer: selection }, "");
  }

  function dismiss() {
    viewer.close();
    if (history.state?.folioViewer) history.back();
  }

  function restore() {
    const selection = history.state?.folioViewer;
    if (selection && links[selection.origin] && links[selection.current]) {
      open(selection);
    } else if (viewer.open) {
      viewer.close();
    }
  }

  links.forEach((link, index) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      // Stepping replaces this entry so Back always returns to the original spread.
      const selection = { origin: index, current: index };
      history.pushState({ ...history.state, folioViewer: selection }, "");
      open(selection);
    });
  });

  previous.disabled = next.disabled = links.length === 1;
  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  viewer.querySelector(".viewer-close").addEventListener("click", dismiss);
  viewer.addEventListener("keydown", event => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    step(event.key === "ArrowLeft" ? -1 : 1);
  });
  let startTouch;
  stage.addEventListener("touchstart", event => {
    const touch = event.touches[0];
    const insideEdges = touch.clientX > 24 && touch.clientX < window.innerWidth - 24;
    startTouch = event.touches.length === 1 && insideEdges && (window.visualViewport?.scale ?? 1) <= 1
      ? touch : null;
  }, { passive: true });
  stage.addEventListener("touchcancel", () => { startTouch = null; });
  stage.addEventListener("touchend", event => {
    if (!startTouch || event.touches.length || (window.visualViewport?.scale ?? 1) > 1) {
      startTouch = null;
      return;
    }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - startTouch.clientX;
    const dy = touch.clientY - startTouch.clientY;
    startTouch = null;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  viewer.addEventListener("cancel", event => {
    event.preventDefault();
    dismiss();
  });
  window.addEventListener("popstate", restore);
  restore();
  viewer.addEventListener("close", () => opener?.focus({ preventScroll: true }));
})();
