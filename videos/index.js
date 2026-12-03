const catalog = document.getElementById("catalog");
const groups = [...catalog.querySelectorAll(".video-year")];
const rows = [...catalog.querySelectorAll(".video-year li")];
const topicButtons = [...catalog.querySelectorAll("[data-filter]")];
const queryField = document.getElementById("video-search");
const status = document.getElementById("catalog-status");
const empty = document.getElementById("catalog-empty");
const pager = document.getElementById("catalog-pager");
const previous = document.getElementById("previous-page");
const next = document.getElementById("next-page");
const pageMark = document.getElementById("page-mark");
const pageSize = 10;
const url = new URL(location.href);
const initialTopic = url.searchParams.get("topic");
let topic = topicButtons.some(button => button.dataset.filter === initialTopic) ? initialTopic : "all";
let pageNumber = Number.parseInt(url.searchParams.get("page"), 10) || 1;
queryField.value = url.searchParams.get("q") || "";

function normalize(value) {
  return value.normalize("NFKC").toLowerCase().trim();
}
const topicNames = new Map(topicButtons.map(button => [button.dataset.filter, button.textContent.trim()]));
const searchText = new Map(rows.map(row => [row, normalize([
  row.querySelector(".video-title").textContent,
  row.querySelector("time").dateTime,
  row.dataset.keywords || "",
  topicNames.get(row.dataset.topic)
].join(" "))]));

function render() {
  const terms = normalize(queryField.value).split(/\s+/).filter(Boolean);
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
  empty.hidden = matches.length !== 0;
  pager.hidden = pages === 1;
  previous.disabled = pageNumber === 1;
  next.disabled = pageNumber === pages;
  pageMark.textContent = pageNumber + " / " + pages;
  const current = new URL(location.href);
  for (const [key, value] of [["topic", topic === "all" ? "" : topic], ["q", queryField.value.trim()], ["page", pageNumber === 1 ? "" : String(pageNumber)]]) {
    if (value) current.searchParams.set(key, value);
    else current.searchParams.delete(key);
  }
  if (current.href !== location.href) history.replaceState(null, "", current);
}

catalog.classList.add("is-interactive");
document.getElementById("catalog-controls").hidden = false;
status.hidden = false;
for (const button of topicButtons) {
  button.addEventListener("click", () => {
    topic = button.dataset.filter;
    pageNumber = 1;
    render();
  });
}
queryField.addEventListener("input", () => {
  pageNumber = 1;
  render();
});
function changePage(step) {
  pageNumber += step;
  render();
  const heading = document.getElementById("catalog-heading");
  heading.focus({preventScroll:true});
  catalog.scrollIntoView({block:"start"});
}
previous.addEventListener("click", () => changePage(-1));
next.addEventListener("click", () => changePage(1));
document.getElementById("reset-catalog").addEventListener("click", () => {
  topic = "all";
  queryField.value = "";
  pageNumber = 1;
  render();
  queryField.focus();
});
render();
