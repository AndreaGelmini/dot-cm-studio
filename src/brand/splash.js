// Startup is bounded by the actual workspace initialization, not an animation timer.
// An explicit replay can show the complete mark without reloading the workspace.
const splash = () => document.getElementById("startup-splash");
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let hideTimer, replayTimer;

export function dismissSplash() {
  const element = splash();
  if (!element || element.hidden) return;
  clearTimeout(hideTimer);
  clearTimeout(replayTimer);
  element.classList.add("is-hiding");
  element.dataset.mode = "idle";
  if (reducedMotion()) {
    element.hidden = true;
    return;
  }
  hideTimer = setTimeout(() => {
    element.hidden = true;
  }, 180);
}

export function replaySplash() {
  const element = splash();
  if (!element) return;
  clearTimeout(hideTimer);
  clearTimeout(replayTimer);
  element.classList.remove("is-hiding", "is-playing");
  element.dataset.mode = "replay";
  element.hidden = false;
  void element.offsetWidth;
  element.classList.add("is-playing");
  replayTimer = setTimeout(dismissSplash, reducedMotion() ? 900 : 1450);
}

splash()?.addEventListener("click", () => {
  if (splash()?.dataset.mode === "replay") dismissSplash();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && splash()?.dataset.mode === "replay")
    dismissSplash();
});
