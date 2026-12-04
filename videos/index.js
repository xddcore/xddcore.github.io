const catalog = document.getElementById("catalog");
const groups = [...catalog.querySelectorAll(".video-year")];
const rows = [...catalog.querySelectorAll(".video-year li")];
const topicButtons = [...catalog.querySelectorAll("[data-filter]")];
const queryField = document.getElementById("video-search");
const status = document.getElementById("catalog-status");
const reset = document.getElementById("reset-catalog");
const pager = document.getElementById("catalog-pager");
const previous = document.getElementById("previous-page");
const next = document.getElementById("next-page");
const pageMark = document.getElementById("page-mark");
const pageSize = 10;
let topic;
let pageNumber;
let committedQuery;
let composing = false;

function normalize(value) {
  return value.normalize("NFKC").toLowerCase().trim();
}
const topicNames = new Map(topicButtons.map(button => [button.dataset.filter, button.textContent.trim()]));
function restoreCatalog() {
  const params = new URLSearchParams(location.search);
  const requestedTopic = params.get("topic");
  topic = topicNames.has(requestedTopic) ? requestedTopic : "all";
  pageNumber = Number.parseInt(params.get("page"), 10) || 1;
  queryField.value = params.get("q") || "";
  committedQuery = queryField.value;
  composing = false;
  render();
}
const searchText = new Map(rows.map(row => [row, normalize([
  row.querySelector(".video-title").textContent,
  row.querySelector("time").dateTime,
  row.querySelector("time").textContent,
  row.dataset.keywords || "",
  topicNames.get(row.dataset.topic)
].join(" "))]));

function render(updateAnchor = false) {
  const terms = normalize(committedQuery).split(/\s+/).filter(Boolean);
  const matches = rows.filter(row => (topic === "all" || row.dataset.topic === topic)
    && terms.every(term => searchText.get(row).includes(term)));
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  pageNumber = Math.max(1, Math.min(pageNumber, pages));
  const start = (pageNumber - 1) * pageSize;
  const visible = new Set(matches.slice(start, start + pageSize));
  for (const row of rows) row.hidden = !visible.has(row);
  for (const group of groups) {
    group.open = true;
    group.hidden = !group.querySelector("li:not([hidden])");
  }
  for (const button of topicButtons) button.setAttribute("aria-pressed", String(button.dataset.filter === topic));
  status.textContent = matches.length ? "显示 " + (start + 1) + "–" + (start + visible.size) + " 条，共 " + matches.length + " 条" : "没有匹配的投稿";
  reset.hidden = topic === "all" && !committedQuery;
  pager.hidden = pages === 1;
  previous.disabled = pageNumber === 1;
  next.disabled = pageNumber === pages;
  pageMark.textContent = pageNumber + " / " + pages;
  const current = new URL(location.href);
  if (updateAnchor) current.hash = "catalog";
  for (const [key, value] of [["topic", topic === "all" ? "" : topic], ["q", committedQuery.trim()], ["page", pageNumber === 1 ? "" : String(pageNumber)]]) {
    if (value) current.searchParams.set(key, value);
    else current.searchParams.delete(key);
  }
  if (current.href !== location.href) history.replaceState(null, "", current);
}

catalog.classList.add("is-interactive");
document.getElementById("catalog-controls").hidden = false;
document.getElementById("catalog-results").hidden = false;
for (const button of topicButtons) {
  button.addEventListener("click", () => {
    topic = button.dataset.filter;
    pageNumber = 1;
    render(true);
  });
}
function applyQuery() {
  if (queryField.value === committedQuery) return;
  committedQuery = queryField.value;
  pageNumber = 1;
  render(true);
}
queryField.addEventListener("compositionstart", () => { composing = true; });
queryField.addEventListener("compositionend", () => {
  composing = false;
  applyQuery();
});
queryField.addEventListener("input", event => {
  if (!composing && !event.isComposing) applyQuery();
});
function changePage(step) {
  pageNumber += step;
  render(true);
  const heading = document.getElementById("catalog-heading");
  heading.focus({preventScroll:true});
  catalog.scrollIntoView({block:"start"});
}
previous.addEventListener("click", () => changePage(-1));
next.addEventListener("click", () => changePage(1));
reset.addEventListener("click", () => {
  topic = "all";
  committedQuery = "";
  queryField.value = "";
  composing = false;
  pageNumber = 1;
  render(true);
  topicButtons[0].focus({preventScroll: true});
});
window.addEventListener("popstate", restoreCatalog);
restoreCatalog();
