(() => {
  const canvas = document.getElementById("board-field");
  const poster = document.getElementById("field-poster");
  const context = canvas?.getContext("2d");
  if (!context || !poster || !window.ResizeObserver || !window.IntersectionObserver) return;

  // These two polylines match exposed copper traces in the 760 × 514 board illustration.
  function project(x, y) {
    return [302 + 2.44 * x - 1.85 * y, 103 + 1.02 * x + 1.44 * y - 2.68 * 0.2];
  }

  function trace(coordinates) {
    const points = coordinates.map(([x, y]) => project(x, y));
    const path = new Path2D();
    path.moveTo(...points[0]);
    let length = 0;
    for (let index = 1; index < points.length; index++) {
      const [x, y] = points[index];
      const [lastX, lastY] = points[index - 1];
      length += Math.hypot(x - lastX, y - lastY);
      path.lineTo(x, y);
    }
    return {path, length};
  }

  const routes = [
    trace([[93.1, 39.1], [108.078, 39.1], [119.078, 28.1], [140, 28.1]]),
    trace([[37.05, 106], [37.05, 82.18], [53.05, 66.18]])
  ];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const compact = matchMedia("(max-width: 640px) and (pointer: coarse)");
  const connection = navigator.connection;
  let inView = false;
  let timer = 0;
  let routeIndex = 0;
  let startedAt = 0;
  let scale = 1;
  let insetX = 0;
  let insetY = 0;

  function clear() {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  // A short graduated stroke travels at constant speed through the bends.
  function paint() {
    clear();
    const elapsed = performance.now() - startedAt;
    const duration = 2550;
    if (elapsed >= duration) {
      routeIndex = (routeIndex + 1) % routes.length;
      scheduleSweep(2300);
      return;
    }

    const progress = elapsed / duration;
    const {path, length} = routes[routeIndex];
    const head = (length + 21) * progress;
    const fade = Math.min(1, progress / 0.12, (1 - progress) / 0.14);
    context.setTransform(scale, 0, 0, scale, insetX, insetY);
    context.lineCap = "round";
    context.lineJoin = "round";
    context.globalAlpha = 0.62 * fade;
    context.strokeStyle = "#83bd9f";
    context.lineWidth = 1.7;
    context.setLineDash([21, length + 25]);
    context.lineDashOffset = 21 - head;
    context.stroke(path);
    context.globalAlpha = 0.94 * fade;
    context.strokeStyle = "#c2e0cf";
    context.lineWidth = 1.2;
    context.setLineDash([7, length + 25]);
    context.lineDashOffset = 7 - head;
    context.stroke(path);
    timer = window.setTimeout(paint, 1000 / 24);
  }

  function scheduleSweep(delay) {
    timer = window.setTimeout(() => {
      startedAt = performance.now();
      paint();
    }, delay);
  }

  function update() {
    clearTimeout(timer);
    clear();
    if (!inView || document.hidden || !document.hasFocus() || reducedMotion.matches
      || compact.matches || connection?.saveData || !poster.complete || !poster.naturalWidth) return;

    const bounds = canvas.getBoundingClientRect();
    if (bounds.width < 1 || bounds.height < 1) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * dpr);
    canvas.height = Math.round(bounds.height * dpr);
    scale = Math.min(canvas.width / 760, canvas.height / 514);
    insetX = (canvas.width - 760 * scale) / 2;
    insetY = (canvas.height - 514 * scale) / 2;
    scheduleSweep(480);
  }

  new ResizeObserver(update).observe(canvas);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    update();
  }).observe(canvas);
  poster.addEventListener("load", update);
  reducedMotion.addEventListener("change", update);
  compact.addEventListener("change", update);
  connection?.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  window.addEventListener("focus", update);
  window.addEventListener("blur", update);
})();
