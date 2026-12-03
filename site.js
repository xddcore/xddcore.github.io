const photo = document.getElementById("feature-photo");
const viewSwitch = document.querySelector(".view-switch");
const views = {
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
