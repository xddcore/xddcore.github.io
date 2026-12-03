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
        <button type="button" aria-label="上一张">←</button>
        <button type="button" aria-label="下一张">→</button>
      </div>
    </footer>
  `;
  document.body.append(viewer);

  const image = viewer.querySelector("img");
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

  links.forEach((link, index) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      show(index);
      viewer.showModal();
    });
  });

  previous.disabled = next.disabled = links.length === 1;
  previous.addEventListener("click", () => show(current - 1));
  next.addEventListener("click", () => show(current + 1));
  viewer.querySelector(".viewer-close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(current + (event.key === "ArrowLeft" ? -1 : 1));
  });
  viewer.addEventListener("close", () => opener?.focus({ preventScroll: true }));
})();
