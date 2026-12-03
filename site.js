const filters = document.querySelector(".award-filters");
const awards = [...document.querySelectorAll(".award-list li")];
const awardStatus = document.getElementById("award-status");
const honorsSection = document.getElementById("honors");
const fixedHeader = document.querySelector(".masthead");
filters.hidden = false;
for (const button of filters.querySelectorAll("button")) {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    const category = button.dataset.filter;
    for (const award of awards) {
      award.hidden = category !== "all" && category !== award.dataset.kind;
    }
    for (const option of filters.querySelectorAll("button")) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    const visibleAwards = awards.filter(award => !award.hidden);
    awardStatus.textContent = button.textContent + "，共 " + visibleAwards.length + " 项";
    if (visibleAwards[0].getBoundingClientRect().top < fixedHeader.getBoundingClientRect().bottom) {
      honorsSection.scrollIntoView({ block: "start", behavior: "instant" });
    }
  });
}

const photo = document.getElementById("feature-photo");
const photoCaption = document.getElementById("feature-caption");
const viewSwitch = document.querySelector(".view-switch");
const views = {
  handheld: { src: "assets/zero-exhibit.webp", alt: "双手握住透明外壳的 Zero Linux Board 掌上电脑，屏幕正在运行横版游戏", caption: "装上屏幕，运行横版游戏。" },
  case: { src: photo.getAttribute("src"), alt: photo.alt, caption: photoCaption.textContent },
  study: { src: "assets/zero-enclosure-study.webp", alt: "透明外壳的设计图，侧前方可见叠层、核心板和 USB 接口。", caption: "亚克力外壳设计，侧前视图。" },
  board: { src: "assets/zero-board.webp", alt: "蓝色 Zero Linux Board 核心板与一枚硬币的大小对比", caption: "49 × 49 mm 核心板，与硬币并排。" }
};

viewSwitch.hidden = false;
let pendingPhoto;
let displayedView = viewSwitch.querySelector('[aria-pressed="true"]').dataset.view;
for (const button of viewSwitch.querySelectorAll("button")) {
  button.addEventListener("click", async () => {
    const name = button.dataset.view;
    const view = views[name];
    if (displayedView === name) {
      pendingPhoto = null;
      photoCaption.textContent = view.caption;
      return;
    }
    const nextPhoto = new Image();
    pendingPhoto = nextPhoto;
    nextPhoto.src = view.src;
    try {
      await nextPhoto.decode();
    } catch {
      if (pendingPhoto === nextPhoto) {
        photoCaption.textContent = views[displayedView].caption + " 新照片加载失败，请再试一次。";
      }
      return;
    }
    if (pendingPhoto !== nextPhoto) return;
    displayedView = name;
    photo.src = view.src;
    photo.alt = view.alt;
    photoCaption.textContent = view.caption;
    for (const choice of viewSwitch.querySelectorAll("button")) {
      choice.setAttribute("aria-pressed", String(choice === button));
    }
  });
}

const copyButton = document.getElementById("copy-qq");
const qqNumber = document.getElementById("qq-number");
const status = document.getElementById("copy-status");
copyButton.hidden = false;
let reset;
copyButton.addEventListener("click", async () => {
  clearTimeout(reset);
  try {
    await navigator.clipboard.writeText(qqNumber.textContent);
    status.classList.add("sr-only");
    copyButton.textContent = "已复制";
    status.textContent = "QQ 群号已复制";
    reset = setTimeout(() => {
      copyButton.textContent = "复制群号";
      status.textContent = "";
    }, 2200);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(qqNumber);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent = "复制群号";
    status.classList.remove("sr-only");
    status.textContent = "群号已选中，可用系统的复制功能保存。";
  }
});
