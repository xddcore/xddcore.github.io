// Tap, click and keyboard activation use the native disclosure. A mouse can
// also preview a note by pausing over its title, then click to keep it open.
const canPreviewNote = matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)");

for (const note of document.querySelectorAll(".making-note")) {
  const title = note.querySelector("summary");
  let dwellTimer;
  let preview = false;

  function endPreview() {
    if (preview) note.open = false;
    preview = false;
  }

  title.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse" || event.buttons || !canPreviewNote.matches || note.open) return;
    dwellTimer = setTimeout(() => {
      preview = true;
      note.open = true;
    }, 300);
  });
  title.addEventListener("pointerleave", () => clearTimeout(dwellTimer));
  title.addEventListener("click", event => {
    clearTimeout(dwellTimer);
    if (preview && event.detail > 0) event.preventDefault();
    preview = false;
  });
  note.addEventListener("pointerleave", () => {
    if (!note.matches(":focus-within")) endPreview();
  });
  note.addEventListener("focusout", event => {
    if (!note.contains(event.relatedTarget) && !note.matches(":hover")) endPreview();
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !note.matches(":hover, :focus-within")) return;
    clearTimeout(dwellTimer);
    if (!note.open) return;
    if (note.contains(document.activeElement)) title.focus();
    preview = false;
    note.open = false;
  });
}
