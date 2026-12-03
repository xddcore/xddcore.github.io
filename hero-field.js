(() => {
  const canvas = document.getElementById("board-field");
  const context = canvas?.getContext("2d");
  if (!context) return;

  // The drawing lives in one coordinate system so its grain stays consistent at any display size.
  const width = 760;
  const height = 514;
  const drawing = document.createElement("canvas");
  const ink = drawing.getContext("2d");
  if (!ink) return;

  let seed = 47061;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function project(x, y, z = 0) {
    return [302 + 2.44 * x - 1.85 * y, 103 + 1.02 * x + 1.44 * y - 2.68 * z];
  }

  function stipple(x, y, radius, opacity) {
    ink.globalAlpha = opacity;
    ink.fillRect(x - radius * 0.5, y - radius * 0.5, radius, radius);
  }

  function edge(a, b, weight = 0.65, spread = 0.5) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const samples = Math.ceil(length * (1.25 + weight * 0.5));
    for (let i = 0; i < samples; i++) {
      const t = (i + random()) / samples;
      stipple(a[0] + (b[0] - a[0]) * t + (random() - 0.5) * spread,
        a[1] + (b[1] - a[1]) * t + (random() - 0.5) * spread,
        0.6 + random() * 1.05, weight * (0.38 + 0.6 * random()));
    }
  }

  function polyline(points, weight, spread) {
    for (let i = 1; i < points.length; i++) edge(points[i - 1], points[i], weight, spread);
  }

  function face(corners, density, weight, paper = 1) {
    ink.globalAlpha = paper;
    ink.fillStyle = "#fff";
    ink.beginPath();
    corners.forEach(([x, y], i) => i ? ink.lineTo(x, y) : ink.moveTo(x, y));
    ink.closePath();
    ink.fill();
    ink.fillStyle = "#282825";
    const [a, b, , d] = corners;
    const ux = b[0] - a[0], uy = b[1] - a[1];
    const vx = d[0] - a[0], vy = d[1] - a[1];
    const samples = Math.abs(ux * vy - uy * vx) * density;
    for (let i = 0; i < samples; i++) {
      const u = random(), v = random();
      stipple(a[0] + u * ux + v * vx, a[1] + u * uy + v * vy,
        0.48 + random() * 1.18, weight * (0.15 + 0.82 * random()));
    }
    polyline([...corners, a], Math.max(0.38, weight), 0.8);
  }

  function box(x, y, w, d, z, h, top, side) {
    const corners = (level) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]
      .map(([u, v]) => project(u, v, level));
    const low = corners(z), high = corners(z + h);
    face([low[1], low[2], high[2], high[1]], side, 0.93);
    face([low[2], low[3], high[3], high[2]], side * 0.83, 0.84);
    face(high, top, 0.8);
  }

  function rim(x, y, z, outer, inner) {
    const circumference = Math.ceil(24 * outer);
    for (let i = 0; i < circumference * Math.max(1, outer - inner); i++) {
      const angle = random() * Math.PI * 2;
      const r = inner + (outer - inner) * random();
      const [u, v] = project(x + Math.cos(angle) * r, y + Math.sin(angle) * r, z);
      stipple(u, v, 0.62 + random(), 0.45 + random() * 0.45);
    }
  }

  const paths = [];
  function trace(points, intensity = 0.68) {
    const projected = points.map(([x, y]) => project(x, y, 0.2));
    polyline(projected, intensity, 0.38);
    return projected;
  }

  function chip(x, y, w, d, h, pins, marking) {
    const pinWidth = 0.76;
    for (let i = 1; i <= pins; i++) {
      const right = x + w, front = y + d;
      const px = x + i * w / (pins + 1), py = y + i * d / (pins + 1);
      box(px, y - 2.7, pinWidth, 3.25, 0.15, 0.4, 0.55, 0.5);
      box(px, front - 0.4, pinWidth, 3.25, 0.15, 0.4, 0.68, 0.55);
      box(x - 2.7, py, 3.25, pinWidth, 0.15, 0.4, 0.55, 0.5);
      box(right - 0.4, py, 3.25, pinWidth, 0.15, 0.4, 0.7, 0.6);
    }
    box(x, y, w, d, 0.65, h, 1.17, 1.7);
    if (!marking) return;
    // Recessed die and a pin-one marker, with no manufacturer's markings.
    const coordinate = (u, v) => project(x + u, y + v, h + 0.7);
    const inset = 4.3;
    polyline([coordinate(inset, inset), coordinate(w - inset, inset),
      coordinate(w - inset, d - inset), coordinate(inset, d - inset), coordinate(inset, inset)], 0.8);
    rim(x + 2.7, y + 2.7, h + 0.8, 1.1, 0.3);
    for (let j = 0; j < 3; j++) {
      edge(coordinate(9, d / 2 + j * 2.2), coordinate(17 + j * 2.3, d / 2 + j * 2.2), 0.8);
    }
  }

  function socket(x, y, w, d, h) {
    box(x, y, w, d, 0.4, h, 0.24, 0.69);
    const coords = (u, z) => project(x + u, y + d + 0.15, z);
    const opening = [coords(2, 2.1), coords(w - 2, 2.1), coords(w - 2, h - 1.8), coords(2, h - 1.8)];
    face(opening, 2, 0.98);
    edge(coords(4, h * 0.45), coords(w - 4, h * 0.45), 0.85);
    for (let j = 0; j < 2; j++) {
      const x1 = x + 0.27 * w + j * 0.43 * w;
      const top = [[x1, y + d * 0.46], [x1 + 1.8, y + d * 0.46],
        [x1 + 1.8, y + d * 0.69], [x1, y + d * 0.69]].map(([u, v]) => project(u, v, h + 0.5));
      face(top, 1.1, 0.95);
    }
  }

  function drawBoard(pixelRatio) {
    drawing.width = Math.round(width * pixelRatio);
    drawing.height = Math.round(height * pixelRatio);
    ink.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ink.fillStyle = "#282825";
    seed = 47061;
    paths.length = 0;

    // Ink lifting from two board edges records the transition from dust into a solid surface.
    for (let i = 0; i < 8900; i++) {
      const right = i % 4 !== 0;
      const t = random();
      const [sx, sy] = right ? project(150, t * 112, -2) : project(t * 150, 0, -1);
      const distance = Math.pow(random(), 1.76);
      const strand = Math.sin(t * 18.1 + distance * 11.3);
      const offsetX = right ? 77 * distance : 30 * distance;
      const offsetY = right ? -22 * distance : -71 * distance;
      const fuzz = distance * 14;
      stipple(sx + offsetX + (random() - 0.5) * fuzz,
        sy + offsetY + distance * 13 * strand + (random() - 0.5) * fuzz,
        0.45 + random() * (1.04 - distance * 0.42), (0.14 + random() * 0.52) * (1 - 0.7 * distance));
    }
    for (let i = 0; i < 2400; i++) {
      const x = random() * 150, y = random() * 113;
      const [u, v] = project(x, y, -11 - random() * 10);
      stipple(u, v, 0.55 + random(), 0.035 + random() * 0.08);
    }
    box(0, 0, 150, 113, -3.3, 3.3, 0.077, 1.12);

    // Traces fan out along the two via banks, keeping islands clear for the packages.
    for (let i = 0; i < 15; i++) {
      const k = i * 1.55;
      const route = [[20 + k, 106], [20 + k, 89 - k * 0.4], [36 + k, 73 - k * 0.4], [58 + k, 73 - k * 0.4], [67 + k, 64 - k * 0.4]];
      const points = trace(route, 0.55 + random() * 0.25);
      if (i === 2 || i === 11) paths.push(points);
      rim(route[0][0], route[0][1], 0.2, 0.85, 0.48);
    }
    for (let i = 0; i < 13; i++) {
      const k = i * 1.62;
      const points = trace([[81, 31 + k], [105 + k * 0.38, 31 + k], [116 + k * 0.38, 20 + k], [140, 20 + k]], 0.75);
      if (i === 5) paths.push(points);
      rim(140, 20 + k, 0.2, 0.87, 0.5);
    }
    for (let i = 0; i < 10; i++) {
      const k = i * 1.65;
      trace([[12, 39 + k], [29 + k * 0.5, 39 + k], [35 + k * 0.5, 45 + k], [67, 45 + k]], 0.67);
      const points = trace([[84 + k, 64], [84 + k, 75 + k * 0.4], [94 + k, 85 + k * 0.4], [94 + k, 99]], 0.72);
      if (i === 1) paths.push(points);
    }
    for (const [x, y] of [[6, 6], [144, 6], [6, 107], [144, 107]]) {
      rim(x, y, 0.2, 3.55, 2.15);
      rim(x, y, 0.55, 2.02, 0);
    }
    for (let i = 0; i < 25; i++) rim(13 + i * 4.6, 4.3, 0.2, 1.18, 0.67);

    chip(17, 15, 26, 16, 2, 9, false);
    box(58, 9, 26, 13, 0.2, 3.5, 0.18, 0.9);
    for (let i = 0; i < 7; i++) {
      box(93 + 5.1 * i, 10, 2.5, 1.5, 0.2, 0.75, 0.95, 0.85);
      box(92 + 5.1 * i, 15, 3.3, 1.5, 0.2, 0.75, 0.3, 0.85);
    }
    chip(54, 34, 36, 32, 3.5, 17, true);
    chip(19, 58, 17, 19, 2.5, 8, false);
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 4; i++) {
        const x = 111 + 6 * i, y = 56 + 6 * j;
        box(x, y, 3.8, 2.6, 0.2, 1, 0.33, 1);
        box(x + 0.8, y, 2.1, 2.6, 1.2, 0.05, 1.22, 0.5);
      }
    }
    box(50, 84, 24, 7.5, 0.4, 3.3, 1.15, 1.4);
    for (let i = 0; i < 9; i++) rim(52 + 2.52 * i, 87.8, 3.8, 0.8, 0.25);
    socket(84, 94, 23, 20, 8);
    socket(111, 92, 24, 22, 11);
    ink.globalAlpha = 1;
  }

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false, frame = 0, lastFrame = 0, phase = 0;
  let scale = 1, originX = 0, originY = 0, ratio = 0;
  const pointer = { x: 0, y: 0 };

  function paint() {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    const shiftX = motion.matches ? 0 : pointer.x * 2;
    const shiftY = motion.matches ? 0 : pointer.y * 2;
    context.setTransform(scale, 0, 0, scale, originX + shiftX * scale, originY + shiftY * scale);
    context.drawImage(drawing, 0, 0, width, height);
    if (!motion.matches) {
      context.fillStyle = "#403f3c";
      paths.forEach((points, i) => {
        const position = ((phase * 0.095 + i * 0.26) % 1) * (points.length - 1);
        const index = Math.floor(position), fraction = position - index;
        const [x, y] = points[index], next = points[index + 1];
        context.beginPath();
        context.arc(x + (next[0] - x) * fraction, y + (next[1] - y) * fraction, 1.65, 0, Math.PI * 2);
        context.fill();
      });
    }
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const nextRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (nextRatio !== ratio) {
      drawBoard(nextRatio);
      ratio = nextRatio;
    }
    canvas.width = Math.round(bounds.width * ratio);
    canvas.height = Math.round(bounds.height * ratio);
    scale = Math.min(canvas.width / width, canvas.height / height);
    originX = (canvas.width - width * scale) / 2;
    originY = (canvas.height - height * scale) / 2;
    paint();
    canvas.parentElement.dataset.fieldReady = "true";
  }

  function animate(now) {
    if (!frame) return;
    if (now - lastFrame >= 1000 / 16) {
      phase += Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;
      paint();
    }
    frame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (drawing.width && ratio) paint();
    if (visible && !document.hidden && !motion.matches) {
      lastFrame = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  canvas.parentElement.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || motion.matches) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.x = 2 * (event.clientX - bounds.left) / bounds.width - 1;
    pointer.y = 2 * (event.clientY - bounds.top) / bounds.height - 1;
  });
  canvas.parentElement.addEventListener("pointerleave", () => { pointer.x = 0; pointer.y = 0; });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(canvas);
  document.addEventListener("visibilitychange", syncMotion);
  motion.addEventListener("change", syncMotion);
  resize();
})();
