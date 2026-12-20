import { pageLoading, pageReady } from "./loading.js";
import { createRouter, normalizeRoute } from "./router.js";
import { pageHooks } from "./page-hooks.js";
import { updateHeader } from "./header.js";
import { mountChatSectionSwitcher } from "./chat-section-switcher.js";
import { createSectionSwitcher } from "./section-switcher.js";

const view = document.querySelector("#app-content");
const status = document.querySelector("#navigation-status");
let mountedController;
let mountedCleanup;
let currentPath;

function unmount() {
  mountedController?.abort();
  mountedController = undefined;
  if (typeof mountedCleanup === "function") {
    try { mountedCleanup(); }
    catch (error) { console.error("Erro ao desmontar página:", error); }
  }
  mountedCleanup = undefined;
}

export function navigate(value) {
  const id = normalizeRoute(value);
  if (window.location.hash === "#" + id) return;
  window.location.hash = id;
}

function updateNavigation(id, route) {
  document.querySelectorAll("[data-nav]").forEach((link) => {
    link.classList.toggle("active", link.dataset.nav === route.nav);
    if (link.dataset.nav === route.nav) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  document.body.classList.toggle("standalone-page", route.nav === "standalone");
  document.title = route.title + " — Starblocky";
  updateHeader(route);
}

function mountMenus(root, route) {
  root.querySelectorAll("[data-menu]").forEach(container => {
    const template = document.getElementById("menu-" + container.dataset.menu);
    if (!template || template.tagName !== "TEMPLATE") return;
    container.replaceChildren(template.content.cloneNode(true));
    container.querySelectorAll("[data-tab]").forEach(link => {
      const active = link.dataset.tab === route.tab;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
    });
  });
}

// Usa o mesmo ícone em todos os links de retorno sem alterar seus destinos.
function mountBackIcons(root) {
  root.querySelectorAll("a[href], button").forEach(control => {
    if (!/^(voltar|back)$/i.test(control.textContent.trim())) return;
    control.classList.add("back-icon");
    control.setAttribute("aria-label", "Voltar");
    control.title = "Voltar";
    const icon = document.createElement("img");
    icon.src = "./assets/icons/back.svg";
    icon.alt = "";
    control.replaceChildren(icon);
  });
}

function mountEventosSectionSwitcher(root, route, signal) {
  if (route.nav !== "eventos") return;

  const slot = root.querySelector('[data-menu="eventos"]');
  if (!slot) return;

  // Só as três listagens têm seletor. As páginas abertas conservam o botão Voltar.
  if (!root.querySelector("[data-publications]")) {
    slot.remove();
    return;
  }

  const logo = document.querySelector(".app-header .logo");
  if (!logo) return;

  const dropdown = createSectionSwitcher(root, route, signal, "eventos");
  if (!dropdown) return;

  const { marker, hide } = dropdown;
  const compact = window.matchMedia("(max-width: 1200px)");

  function relocate() {
    hide();
    if (compact.matches) {
      slot.dataset.placement = "header";
      logo.append(slot);
    } else {
      slot.dataset.placement = "page";
      marker.after(slot);
    }
  }

  compact.addEventListener("change", relocate, {signal});
  relocate();
}

function replacePage(fragment, id, route, context) {
  // Os HTMLs são arquivos locais do protótipo escritos pela equipe, não dados da API.
  // Scripts de página devem ser módulos em js/pages, e não tags script nos fragmentos.
  const doc = new DOMParser().parseFromString(fragment, "text/html");
  const root = doc.body.firstElementChild;
  if (!root || root.dataset.page !== route.page || doc.body.children.length !== 1) {
    throw new Error('A página deve conter uma única raiz com data-page="' + route.page + '".');
  }
  if (root.querySelector("script")) {
    throw new Error("Coloque JavaScript em js/pages, não no HTML da página.");
  }
  const node = document.importNode(root, true);
  unmount();
  mountMenus(node, route);
  mountBackIcons(node);
  view.replaceChildren(node);
  view.scrollTop = 0;
  updateNavigation(id, route);
  const controller = new AbortController();
  mountedController = controller;
  mountChatSectionSwitcher(node, route, controller.signal);
  mountEventosSectionSwitcher(node, route, controller.signal);
  mountedCleanup = pageHooks[route.page]?.(node, {
    signal: controller.signal, navigate, params: context.params, from: currentPath
  });
  currentPath = context.path;
  view.setAttribute("aria-busy", "false");
  status.textContent = route.title + " carregado.";
  pageReady();
  if (!node.querySelector("dialog:modal")) view.focus({ preventScroll: true });
}

const router = createRouter({
  async loadPage(path, signal) {
    // no-store facilita visualizar as alterações durante o desenvolvimento.
    const response = await fetch(path, { signal, cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.text();
  },
  onLoading(id, route) {
    pageLoading(id, currentPath);
    view.setAttribute("aria-busy", "true");
    status.textContent = "Carregando " + route.title + "…";
  },
  onPage: replacePage,
  onError(error, id, route) {
    unmount();
    console.error("Falha ao carregar " + id, error);
    const section = document.createElement("section");
    section.className = "navigation-error";
    const title = document.createElement("h1");
    title.textContent = "Não foi possível carregar " + route.title;
    const message = document.createElement("p");
    message.textContent = "Confira se o servidor local está rodando e tente novamente.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Tentar novamente";
    retry.addEventListener("click", () => router.go(id), { once: true });
    section.append(title, message, retry);
    view.replaceChildren(section);
    updateNavigation(id, route);
    view.setAttribute("aria-busy", "false");
    status.textContent = title.textContent;
    pageReady(true);
    view.focus({ preventScroll: true });
  }
});

function syncLocation() {
  const id = normalizeRoute(window.location.hash);
  if (window.location.hash !== "#" + id) {
    history.replaceState(null, "", "#" + id);
  }
  // A sidebar permanece montada; apenas a área central muda.
  void router.go(id);
}

// Botões também podem usar data-go="rota", sem criar JS em cada HTML.
document.addEventListener("click", event => {
  const button = event.target.closest("button[data-go]");
  if (button && !button.disabled) navigate(button.dataset.go);
});

// Âncoras #rota funcionam com teclado, histórico e link direto.
window.addEventListener("hashchange", syncLocation);
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    router.dispose();
    unmount();
  }
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted && view.getAttribute("aria-busy") === "true") syncLocation();
});
syncLocation();
