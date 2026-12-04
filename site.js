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

let photo = document.getElementById("feature-photo");
const photoCaption = document.getElementById("feature-caption");
const viewSwitch = document.querySelector(".view-switch");
const studyDetails = document.getElementById("study-details");
const studyMarks = document.getElementById("study-marks");
const studyLegend = document.getElementById("study-legend");
const studyToggle = document.getElementById("study-toggle");
const views = {
  handheld: {
    src: "assets/zero-exhibit.webp",
    srcset: "assets/zero-exhibit-480.webp 480w, assets/zero-exhibit-800.webp 800w, assets/zero-exhibit-1200.webp 1200w, assets/zero-exhibit.webp 1600w",
    alt: "双手握住透明外壳的 Zero Linux Board 掌上电脑，屏幕正在运行横版游戏",
    caption: "装上屏幕，运行横版游戏。"
  },
  case: { src: photo.getAttribute("src"), srcset: photo.srcset, alt: photo.alt, caption: photoCaption.textContent },
  study: {
    src: "assets/zero-enclosure-study.webp",
    srcset: "assets/zero-enclosure-study-480.webp 480w, assets/zero-enclosure-study.webp 850w",
    alt: "透明外壳的设计图，侧前方可见叠层、核心板和 USB 接口。",
    caption: "亚克力外壳设计，侧前视图。"
  },
  board: {
    src: "assets/zero-board.webp",
    srcset: "assets/zero-board-480.webp 480w, assets/zero-board.webp 960w",
    alt: "蓝色 Zero Linux Board 核心板与一枚硬币的大小对比",
    caption: "49 × 49 mm 核心板，与硬币并排。"
  }
};

viewSwitch.hidden = false;
let pendingPhoto;
let displayedView = viewSwitch.querySelector('[aria-pressed="true"]').dataset.view;
let showStudyMarks = true;

function updateStudyNotes() {
  studyDetails.hidden = displayedView !== "study";
  studyMarks.hidden = studyDetails.hidden || !showStudyMarks;
  studyLegend.hidden = !showStudyMarks;
  studyToggle.setAttribute("aria-expanded", String(showStudyMarks));
  studyToggle.textContent = showStudyMarks ? "隐藏标注" : "显示标注";
}
studyToggle.addEventListener("click", () => {
  showStudyMarks = !showStudyMarks;
  updateStudyNotes();
});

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
    nextPhoto.alt = view.alt;
    nextPhoto.sizes = photo.sizes;
    nextPhoto.srcset = view.srcset;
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
    nextPhoto.id = photo.id;
    nextPhoto.width = nextPhoto.naturalWidth;
    nextPhoto.height = nextPhoto.naturalHeight;
    photo.replaceWith(nextPhoto);
    photo = nextPhoto;
    displayedView = name;
    photoCaption.textContent = view.caption;
    updateStudyNotes();
    for (const choice of viewSwitch.querySelectorAll("button")) {
      choice.setAttribute("aria-pressed", String(choice === button));
    }
  });
}

let latestCopyRequest = 0;
let selectedContact;

function clearSelectionHint() {
  if (!selectedContact) return;
  selectedContact.status.classList.add("sr-only");
  selectedContact.status.textContent = "";
  selectedContact = null;
}

document.addEventListener("selectionchange", () => {
  if (!selectedContact) return;
  const { value } = selectedContact;
  const selection = window.getSelection();
  if (selection && value.contains(selection.anchorNode) && value.contains(selection.focusNode) &&
      selection.toString() === value.textContent) return;
  clearSelectionHint();
});

for (const button of document.querySelectorAll(".contact-row [data-copy]")) {
  const value = document.getElementById(button.dataset.copy);
  const status = document.getElementById(button.getAttribute("aria-describedby"));
  const label = button.textContent;
  const field = value.id === "qq-number" ? "群号" : "邮箱";
  let reset;
  button.hidden = false;

  button.addEventListener("click", async () => {
    const request = ++latestCopyRequest;
    clearSelectionHint();
    clearTimeout(reset);
    button.textContent = label;
    status.textContent = "";
    try {
      await navigator.clipboard.writeText(value.textContent);
      if (request !== latestCopyRequest) return;
      status.textContent = field + "已复制";
      button.textContent = "已复制";
      reset = setTimeout(() => {
        button.textContent = label;
        status.textContent = "";
      }, 2200);
    } catch {
      if (request !== latestCopyRequest) return;
      const range = document.createRange();
      range.selectNodeContents(value);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      selectedContact = { status, value };
      status.classList.remove("sr-only");
      status.textContent = field + "已选中，可用系统的复制功能保存。";
    }
  });
}
