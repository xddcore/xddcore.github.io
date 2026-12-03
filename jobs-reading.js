import { sources } from "./jobs-sources.js?v=2";

const reader = document.querySelector(".jobs-reading");
const selection = [
  ["#launching-apple", "projects"],
  ["#interview-michael-moritz-1984", "interests"],
  ["#interview-newsweek-1985", "now"],
];

const excerpts = [];
for (const [chapter, section] of selection) {
  const source = sources.find(entry => entry.url.endsWith(chapter));
  const note = source?.notes.find(([topic]) => topic === section);
  if (note) excerpts.push({ source, text: note[1] });
}

if (reader && excerpts.length > 1) {
  const quote = reader.querySelector("blockquote p");
  const link = reader.querySelector("figcaption a");
  const attribution = link.querySelector("span");
  const next = reader.querySelector("button");
  let index = 0;

  function showExcerpt() {
    const { source, text } = excerpts[index];
    quote.textContent = text;
    attribution.textContent = `${source.year} · ${source.title}`;
    link.href = source.url;
    next.textContent = index === excerpts.length - 1 ? "回到第一则" : "下一则";
  }

  next.addEventListener("click", () => {
    index = (index + 1) % excerpts.length;
    showExcerpt();
  });
  showExcerpt();
  next.hidden = false;
}
