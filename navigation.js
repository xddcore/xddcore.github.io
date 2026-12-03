const header = document.querySelector(".masthead");
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.getElementById("main-nav");

menuToggle.hidden = false;
header.classList.add("menu-ready");
function closeMenu() {
  menuToggle.setAttribute("aria-expanded", "false");
}
menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!open));
});
navigation.addEventListener("click", closeMenu);
document.querySelector(".page-nav").addEventListener("click", closeMenu);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuToggle.focus();
  }
});
matchMedia("(max-width: 900px)").addEventListener("change", closeMenu);
