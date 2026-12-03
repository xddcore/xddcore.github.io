const chapterMenu = document.querySelector(".chapter-menu");
const menuToggle = chapterMenu.querySelector("summary");

function closeMenu() {
  chapterMenu.open = false;
}

chapterMenu.querySelector("nav").addEventListener("click", closeMenu);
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
