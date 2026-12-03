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
      <div class="viewer-info">
        <div class="viewer-caption" aria-live="polite" aria-atomic="true">
          <span class="viewer-title"></span>
          <span class="viewer-count"></span>
        </div>
        <div class="viewer-recovery" hidden>
          <span role="status"></span>
          <button class="viewer-retry" type="button">重试原图</button>
        </div>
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
  const recovery = viewer.querySelector(".viewer-recovery");
  const status = recovery.querySelector('[role="status"]');
  const retry = recovery.querySelector("button");
  const closeButton = viewer.querySelector(".viewer-close");
  const title = viewer.querySelector(".viewer-title");
  const count = viewer.querySelector(".viewer-count");
  const [previous, next] = viewer.querySelectorAll(".viewer-controls button");
  let current = 0;
  let opener;
  let pendingImage;
  let returningToSpread = false;

  function clearRecovery() {
    if (document.activeElement === retry) closeButton.focus({ preventScroll: true });
    recovery.hidden = true;
    status.textContent = "";
    retry.removeAttribute("aria-disabled");
  }

  function loadOriginal() {
    const link = links[current];
    const original = new Image();
    pendingImage = original;
    original.alt = image.alt;
    original.onload = () => {
      if (pendingImage !== original || !viewer.open) return;
      // Keep the touch target attached while the preview upgrades mid-swipe.
      image.src = original.src;
      image.hidden = false;
      clearRecovery();
    };
    original.onerror = () => {
      if (pendingImage !== original || !viewer.open) return;
      const thumbnail = link.querySelector("img");
      // The first srcset candidate is the small rendition, even when a high-DPI
      // browser chose the full-size file for its thumbnail.
      const small = thumbnail?.srcset.trim().split(/[\s,]+/)[0] || thumbnail?.src;
      if (small && new URL(small, document.baseURI).href !== link.href &&
          (image.hidden || image.src === link.href)) {
        image.src = small;
        image.hidden = false;
      }
      recovery.hidden = false;
      status.textContent = "原图未载入";
      retry.removeAttribute("aria-disabled");
    };
    if (!recovery.hidden) {
      status.textContent = "正在重新载入…";
      retry.setAttribute("aria-disabled", "true");
    }
    original.src = link.href;
  }

  function show(index) {
    current = (index + links.length) % links.length;
    const link = links[current];
    const thumbnail = link.querySelector("img");
    clearRecovery();
    image.alt = thumbnail?.alt || "";
    const preview = thumbnail?.currentSrc || thumbnail?.src;
    image.hidden = !preview || preview === link.href;
    if (!image.hidden) image.src = preview;
    title.textContent = link.closest("figure")?.querySelector("figcaption")?.textContent.trim() || image.alt;
    count.textContent = `${current + 1} / ${links.length}`;
    loadOriginal();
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
    // Close on popstate so history traversal finishes before returning focus.
    if (returningToSpread) return;
    if (history.state?.folioViewer) {
      returningToSpread = true;
      history.back();
    } else viewer.close();
  }

  function restore() {
    returningToSpread = false;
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
  closeButton.addEventListener("click", dismiss);
  retry.addEventListener("click", () => {
    if (!retry.hasAttribute("aria-disabled")) loadOriginal();
  });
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
  window.addEventListener("pageshow", () => {
    // Fragment restoration can move focus out of the restored dialog on reload.
    if (viewer.open && !viewer.contains(document.activeElement)) {
      closeButton.focus({ preventScroll: true });
    }
  });
  viewer.addEventListener("close", () => opener?.focus({ preventScroll: true }));
})();
