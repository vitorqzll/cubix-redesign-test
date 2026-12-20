const loader = document.querySelector("#sb-loader");
const bar = loader.querySelector("[role=progressbar]");
const fill = bar.firstElementChild;
const picture = loader.querySelector("picture");
const img = picture.querySelector("img");
const source = picture.querySelector("source");
let start = performance.now(), revision = 0, timer, show = true;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function progress(value) {
  bar.setAttribute("aria-valuenow", String(value));
  fill.style.width = value + "%";
}
function hide() {
  loader.hidden = true; show = false;
  img.removeAttribute("src"); source.removeAttribute("srcset");
  picture.hidden = true;
  loader.removeAttribute("data-variant");
}
export function pageLoading(path, previous) {
  clearTimeout(timer); ++revision;
  const recharge = path === "recharge";
  const initial = previous == null;
  const entering = previous?.startsWith("auth") && path === "games";
  if (!recharge && !initial && !entering) { hide(); return; }
  start = performance.now(); show = true; loader.hidden = false;
  loader.dataset.variant = recharge ? "recharge" : "global";
  picture.hidden = !recharge;
  if (recharge) { source.srcset = source.dataset.srcset; img.src = img.dataset.src; }
  else { img.removeAttribute("src"); source.removeAttribute("srcset"); }
  loader.querySelector("[data-loading-message]").textContent = recharge ? "Carregando Central de Recargas" : "Carregando Starblocky";
  progress(25);
}
export function pageReady(failed = false) {
  if (!show) return;
  const id = revision;
  const minimum = failed ? 0 : reduced.matches ? 100 : loader.dataset.variant === "recharge" ? 1600 : 300;
  progress(100);
  clearTimeout(timer);
  timer = setTimeout(() => { if (id === revision) hide(); }, Math.max(0, minimum - (performance.now() - start)));
}
