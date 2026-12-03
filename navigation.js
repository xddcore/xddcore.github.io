const chapterMenu = document.querySelector(".chapter-menu");
const menuToggle = chapterMenu.querySelector("summary");
const chapters = [...chapterMenu.querySelectorAll('a[href^="#"]')];
const chapterHeader = chapterMenu.closest("header");

function closeMenu() {
  chapterMenu.open = false;
}

chapterMenu.addEventListener("toggle", () => {
  if (!chapterMenu.open) return;
  const readingLine = chapterHeader.getBoundingClientRect().bottom + 32;
  let current;
  for (const link of chapters) {
    link.removeAttribute("aria-current");
    const section = document.getElementById(link.hash.slice(1));
    if (section && section.getBoundingClientRect().top <= readingLine) current = link;
  }
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) {
    current = chapters.at(-1);
  }
  current?.setAttribute("aria-current", "location");
});

chapterMenu.querySelector("nav").addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!link || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
  closeMenu();
  if (!chapters.includes(link)) return;
  const section = document.getElementById(link.hash.slice(1));
  if (section) {
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }
});
document.addEventListener("pointerdown", event => {
  if (!chapterMenu.contains(event.target)) closeMenu();
});
chapterMenu.addEventListener("focusout", event => {
  if (event.relatedTarget && !chapterMenu.contains(event.relatedTarget)) closeMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && chapterMenu.open) {
    closeMenu();
    menuToggle.focus();
  }
});
window.addEventListener("pagehide", closeMenu);
