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
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuToggle.focus();
  }
});
matchMedia("(max-width: 640px)").addEventListener("change", closeMenu);

const filters = document.querySelector(".award-filters");
const awards = [...document.querySelectorAll(".award-list li")];
const awardStatus = document.getElementById("award-status");
filters.hidden = false;
for (const button of filters.querySelectorAll("button")) {
  button.addEventListener("click", () => {
    const category = button.dataset.filter;
    for (const award of awards) {
      award.hidden = category !== "all" && category !== award.dataset.kind;
    }
    for (const option of filters.querySelectorAll("button")) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    awardStatus.textContent = button.textContent + "，共 " + awards.filter(award => !award.hidden).length + " 项";
  });
}

const photo = document.getElementById("feature-photo");
const viewSwitch = document.querySelector(".view-switch");
const views = {
  handheld: { src: "assets/zero-exhibit.webp", alt: "双手握住透明外壳的 Zero Linux Board 掌上电脑，屏幕正在运行横版游戏" },
  case: { src: "assets/zero-hero.webp", alt: "透明外壳的 Zero Linux Board 放在键盘上，壳内的电路板清晰可见" },
  board: { src: "assets/zero-board.webp", alt: "蓝色 Zero Linux Board 核心板与一枚硬币的大小对比" }
};

viewSwitch.hidden = false;
for (const button of viewSwitch.querySelectorAll("button")) {
  button.addEventListener("click", () => {
    const view = views[button.dataset.view];
    photo.src = view.src;
    photo.alt = view.alt;
    for (const choice of viewSwitch.querySelectorAll("button")) {
      choice.setAttribute("aria-pressed", String(choice === button));
    }
  });
}

const copyButton = document.getElementById("copy-qq");
const status = document.getElementById("copy-status");
if (navigator.clipboard && window.isSecureContext) {
  copyButton.hidden = false;
  let reset;
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById("qq-number").textContent);
      copyButton.textContent = "已复制";
      status.textContent = "QQ群号已复制";
      clearTimeout(reset);
      reset = setTimeout(() => {
        copyButton.textContent = "复制群号";
        status.textContent = "";
      }, 2200);
    } catch {
      copyButton.textContent = "请手动复制";
      status.textContent = "请选中页面上的群号复制";
    }
  });
}
