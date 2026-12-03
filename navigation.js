const chapterMenu = document.querySelector(".chapter-menu");
const menuToggle = chapterMenu.querySelector("summary");
const chapters = [...chapterMenu.querySelectorAll('a[href^="#"]')];
const chapterHeader = chapterMenu.closest("header");

function closeMenu() {
  chapterMenu.open = false;
}

function updateCurrentChapter() {
  if (!chapterMenu.open) return;
  const headerBottom = chapterHeader.getBoundingClientRect().bottom;
  const readingLine = headerBottom + 32;
  let current;
  for (const link of chapters) {
    const section = document.getElementById(link.hash.slice(1));
    if (section && section.getBoundingClientRect().top <= readingLine) current = link;
  }
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) {
    // Short final chapters can share the same scroll position after a jump.
    const linked = chapters.find(link => link.hash === location.hash);
    const top = linked && document.getElementById(linked.hash.slice(1))?.getBoundingClientRect().top;
    current = top >= headerBottom - 1 && top < window.innerHeight ? linked : chapters.at(-1);
  }
  const previous = chapters.find(link => link.hasAttribute("aria-current"));
  if (previous === current) return;
  previous?.removeAttribute("aria-current");
  current?.setAttribute("aria-current", "location");
}

chapterMenu.addEventListener("toggle", updateCurrentChapter);
window.addEventListener("scroll", updateCurrentChapter, { passive: true });
window.addEventListener("resize", updateCurrentChapter);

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
