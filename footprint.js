(async () => {
  const script = document.currentScript;
  const config = script.dataset.api.trim();
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  if (!config && !local) return;
  const origins = [];
  for (const base of [config || "/api", script.dataset.fallbackApi]) {
    if (!base) continue;
    try {
      const url = new URL(base, location.origin);
      if (url.protocol !== "https:" && !(local && url.protocol === "http:")) continue;
      if (!local && !base.startsWith("/") && !base.startsWith("https://")) continue;
      origins.push(url.href.replace(/\/$/, ""));
    } catch { /* Try the other configured address. */ }
  }
  if (!origins.length) return;
  let preferredApi = origins[0];

  const panel = document.querySelector("[data-footprints]");
  const totals = panel?.querySelector("[data-footprint-totals]");
  const button = panel?.querySelector("[data-footprint-button]");
  const status = panel?.querySelector("[data-footprint-status]");
  const trail = document.querySelector("[data-footprint-trail]");
  const storageKey = "xddcore.visitor-id";
  const carryKey = "xddcore.pending-visit";
  const validId = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
  const activityInterval = 3 * 60 * 1000;
  let browserId;
  let mode = "ready";
  let latestVisits = null;
  let latestFootprints = 0;
  let publishedTotals = "";
  let writeGeneration = 0;
  const pending = [];
  let inFlight;
  let lastSent;
  let failedActivity;
  let trailingTimer;

  function loadBrowserId() {
    const existing = localStorage.getItem(storageKey);
    if (existing && validId.test(existing)) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(storageKey, id);
    return id;
  }

  const activityAge = sample => Math.max(0, Math.round(performance.now() - sample.tick), Date.now() - sample.wall);

  const count = value => Number.isSafeInteger(value) && value >= 0;
  const shanghaiDay = time => Math.floor((time + 8 * 3600000) / 86400000);
  const formatTotals = (visits, footprints) =>
    `本站已被访问 ${visits.toLocaleString("zh-CN")} 次 · ${footprints.toLocaleString("zh-CN")} 枚脚印`;

  async function readPublishedTotals() {
    try {
      const url = new URL("counter/snapshot.json", script.src);
      const response = await fetch(url, { mode: "same-origin", credentials: "omit", cache: "no-cache" });
      if (!response.ok) return;
      const { visits, footprints, updatedAt } = await response.json();
      const time = new Date(updatedAt);
      if (!count(visits) || !count(footprints) || typeof updatedAt !== "string" || !Number.isFinite(time.getTime())) return;
      const date = time.toLocaleString("zh-CN", {
        timeZone: "Asia/Shanghai", year: "numeric", month: "numeric", day: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: false,
      });
      publishedTotals = `${formatTotals(visits, footprints)}（截至 ${date}）`;
      if (latestVisits === null) {
        totals.textContent = publishedTotals;
        if (mode === "retryVisit") setMode("retryVisit");
      }
    } catch { /* The live request can still provide the totals. */ }
  }

  async function requestFrom(api, endpoint, sample) {
    const timeoutMs = 10000;
    let signal;
    let timeout;
    if (typeof globalThis.AbortSignal?.timeout === "function") {
      signal = AbortSignal.timeout(timeoutMs);
    } else {
      const controller = new AbortController();
      signal = controller.signal;
      timeout = setTimeout(() => controller.abort(), timeoutMs);
    }
    try {
      const options = endpoint === "/stats" ? {} : {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: Boolean(sample),
        body: JSON.stringify(sample ? { browserId, activityAgeMs: activityAge(sample) } : { browserId }),
      };
      const response = await fetch(api + endpoint, {
        ...options,
        credentials: "omit",
        cache: "no-store",
        signal,
      });
      if (!response.ok) throw new Error("Request unavailable");
      const snapshot = await response.json();
      const { visits, footprints, ordinal } = snapshot;
      const validOrdinal = count(ordinal) && ordinal > 0 && ordinal <= footprints;
      if (!count(visits) || !count(footprints) ||
          !(validOrdinal || (endpoint !== "/footprint" && ordinal === null))) {
        throw new Error("Invalid counter response");
      }
      return snapshot;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function requestCounts(endpoint, sample) {
    const first = preferredApi;
    const day = shanghaiDay(Date.now());
    try {
      return await requestFrom(first, endpoint, sample);
    } catch (error) {
      const alternate = origins.find(api => api !== first);
      // A lost footprint acknowledgement can safely be replayed on the same Shanghai day.
      if (!alternate || (endpoint === "/footprint" && day !== shanghaiDay(Date.now()))) throw error;
      const snapshot = await requestFrom(alternate, endpoint, sample);
      preferredApi = alternate;
      return snapshot;
    }
  }

  function setMode(next, ordinal) {
    mode = next;
    if (!panel) return;
    button.hidden = mode === "saved";
    button.disabled = mode === "saving";
    button.textContent = {
      ready: "留下一个脚印", saving: "正在留下脚印…", saved: "留下一个脚印",
      retryVisit: publishedTotals ? "重连实时计数" : "重新加载", retryFootprint: "再试一次",
    }[mode];
    status.textContent = {
      ready: "", saving: "", saved: `你留下了第 ${ordinal} 枚脚印`,
      retryVisit: publishedTotals ? "" : "暂时无法读取访问数。", retryFootprint: "脚印尚未确认。",
    }[mode];
  }

  function showSnapshot({ visits, footprints, ordinal }, updateReceipt = true) {
    // Visits and footprints are lifetime totals. Independent responses can
    // arrive in either order when a returning visitor clicks the button.
    latestVisits = Math.max(latestVisits ?? 0, visits);
    latestFootprints = Math.max(latestFootprints, footprints);
    if (panel) {
      totals.textContent = formatTotals(latestVisits, latestFootprints);
    }
    if (!updateReceipt) return;
    if (ordinal !== null) setMode("saved", ordinal);
    else if (mode !== "retryFootprint") setMode("ready");
  }

  async function flush() {
    if (inFlight || !pending.length) return;
    const sample = pending[0];
    const wait = lastSent ? activityInterval - activityAge(lastSent) : 0;
    if (wait > 0 && !sample.urgent && pending.length === 1 &&
        shanghaiDay(sample.wall) === shanghaiDay(lastSent.wall)) {
      trailingTimer ??= setTimeout(() => { trailingTimer = undefined; flush(); }, wait);
      return;
    }
    clearTimeout(trailingTimer);
    trailingTimer = undefined;
    inFlight = pending.shift();
    lastSent = sample;
    failedActivity = undefined;
    const generation = writeGeneration;
    const canUpdateReceipt = mode !== "saving";
    if (button && latestVisits === null) button.disabled = true;
    try {
      const snapshot = await requestCounts("/visit", sample);
      showSnapshot(snapshot, canUpdateReceipt && generation === writeGeneration);
    } catch {
      failedActivity = sample;
      if (panel && generation === writeGeneration && latestVisits === null) {
        totals.textContent = publishedTotals;
        setMode("retryVisit");
      }
    } finally {
      inFlight = undefined;
      flush();
    }
  }

  function visit(urgent = false) {
    if (document.visibilityState !== "visible") return;
    const sample = { wall: Date.now(), tick: performance.now(), urgent };
    const tail = pending.at(-1);
    // A suspended timer may wake after the next input. Keep its earlier
    // observation ahead of the new one so the server can see both in order.
    if (tail && !tail.urgent && activityAge(tail) < activityInterval) pending.pop();
    pending.push(sample);
    flush();
  }

  function flushOnHide() {
    for (const sample of pending) sample.urgent = true;
    flush();
  }

  function carryAcrossNavigation() {
    // keepalive requests survive navigation. If an earlier one is still
    // pending, replay the ordered observations before the next page's visit.
    const samples = inFlight ? [inFlight, ...pending] : pending;
    try {
      if (samples.length) sessionStorage.setItem(carryKey, JSON.stringify(samples.map(sample => sample.wall)));
      else sessionStorage.removeItem(carryKey);
    } catch { /* Storage may be disabled. */ }
    flushOnHide();
  }

  if (panel) {
    panel.hidden = false;
    readPublishedTotals();
  }
  try {
    // Serialize first use when two tabs open at once.
    browserId = navigator.locks
      ? await navigator.locks.request(storageKey, loadBrowserId)
      : loadBrowserId();
  } catch {
    // Browsers that block site storage can still read the public totals.
    if (!panel) return;
    async function readTotals() {
      button.hidden = true;
      try {
        showSnapshot(await requestCounts("/stats"), false);
        status.textContent = "允许浏览器保存站点数据后，可留下脚印。";
      } catch {
        totals.textContent = publishedTotals;
        setMode("retryVisit");
      }
    }
    button.addEventListener("click", readTotals);
    await readTotals();
    return;
  }

  try {
    const carried = JSON.parse(sessionStorage.getItem(carryKey) || "[]");
    sessionStorage.removeItem(carryKey);
    for (const wall of carried) {
      const age = Date.now() - wall;
      if (Number.isSafeInteger(wall) && age >= 0 && age <= 30 * 60 * 1000) {
        pending.push({ wall, tick: performance.now() - age, urgent: true });
      }
    }
  } catch { /* A fresh page visit still works without session storage. */ }

  button?.addEventListener("click", async () => {
    if (mode === "retryVisit") { visit(true); return; }
    if (latestVisits === null || mode === "saving" || mode === "saved") return;
    writeGeneration++;
    setMode("saving");
    try {
      showSnapshot(await requestCounts("/footprint"));
      trail.classList.add("is-marked");
      setTimeout(() => trail.classList.remove("is-marked"), 2000);
    } catch {
      setMode("retryFootprint");
    }
  });

  // Only observed activity is sent, including the last input in each batch.
  const active = () => visit();
  for (const event of ["pointerdown", "keydown", "scroll", "focus"]) {
    window.addEventListener(event, active, { passive: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushOnHide();
    else visit();
  });
  window.addEventListener("pagehide", carryAcrossNavigation);
  window.addEventListener("pageshow", event => { if (event.persisted) visit(true); });
  window.addEventListener("online", () => {
    if (failedActivity && document.visibilityState === "visible") {
      failedActivity.urgent = true;
      pending.unshift(failedActivity);
      flush();
    }
  });
  visit(true);
})();
