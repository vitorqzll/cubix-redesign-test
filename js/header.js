import { loadState as loadClanState, allowed } from "./data/clans.js";
import { refreshWallets } from "./wallet.js";

const header = document.querySelector(".app-header");
const title = header.querySelector("[data-header-title]");
const search = header.querySelector("[data-header-search]");
const toggle = header.querySelector("[data-search-toggle]");
const smallScreen = window.matchMedia("(max-width: 1024px)");
const tabletScreen = window.matchMedia("(max-width: 1200px)");

const sectionTitles = {
  games: "Jogos",
  eventos: "Eventos",
  skins: "Skins",
  chat: "Chat",
  profile: "Perfil"
};

const detailPages = new Set([
  "eventos-evento",
  "eventos-novidade",
  "eventos-torneio",
  "chat-conversations-detail",
  "chat-clans-conversation"
]);

function isCollapsible() {
  return smallScreen.matches || (tabletScreen.matches && header.dataset.section === "skins");
}

function updateSearchMode() {
  const collapsible = isCollapsible();
  if (!collapsible) header.classList.remove("search-open");
  header.dataset.searchMode = collapsible ? "collapsed" : "inline";
  const open = collapsible && header.classList.contains("search-open");
  toggle.setAttribute("aria-expanded", String(!collapsible || open));
  toggle.setAttribute("aria-label", open ? "Fechar pesquisa" : "Abrir pesquisa");
}

function closeSearch() {
  header.classList.remove("search-open");
  search.value = "";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  updateSearchMode();
}

// Os controles globais conservam a mesma identidade; apenas seus destinos mudam.
export function updateClanHeader(state = null) {
  const notification = header.querySelector(".notif");
  const settings = header.querySelector(".settings");
  const owned = !!state?.clan;
  const management = owned && ["Líder", "Admin", "Moderador"].includes(state.role);
  header.dataset.clanHeader = state ? "true" : "false";
  header.dataset.clanOwned = String(owned);
  header.dataset.clanManagement = String(management);
  notification.dataset.go = state ? "chat/clans/inbox" : "profile/inbox";
  notification.setAttribute("aria-label", state ? "Convites e pedidos do clã" : "Caixa de entrada");
  settings.dataset.go = state ? "chat/clans/settings" : "profile";
  settings.setAttribute("aria-label", state ? "Configurações do clã" : "Configurações");
  const count = state ? state.received.length + (owned && allowed(state, "requests") ? state.requests.length : 0) : 0;
  if (count) notification.dataset.clanCount = String(count);
  else delete notification.dataset.clanCount;
  if (owned) header.classList.remove("search-open");
}

export function updateHeader(route) {
  header.dataset.section = route.nav;
  title.textContent = sectionTitles[route.nav] || route.title;

  // Páginas que já têm título e botão Voltar não precisam da header inteira.
  header.dataset.headerVisibility = detailPages.has(route.page) ? "detail" :
    route.nav === "profile" && route.page !== "profile" ? "mobile-detail" : "normal";

  const placeholders = {
    skins: "Pesquisar itens...",
    chat: "Pesquisar conversas...",
    friends: "Pesquisar amigos...",
    "chat-friends-list": "Pesquisar amigos...",
    "chat-friends-add": "Nickname ou ID",
    "chat-friends-requests": "Pesquisar pedidos...",
    "chat-friends-requests-received": "Pesquisar pedidos...",
    "chat-friends-requests-sent": "Pesquisar pedidos...",
    "chat-friends-group": "Pesquisar amigos...",
    "chat-friends-blocked": "Pesquisar jogadores..."
  };

  const placeholder = route.page.startsWith("chat-conversations-")
    ? "Pesquisar conversas..."
    : placeholders[route.page] || "Pesquisar no Starblocky";

  search.placeholder = placeholder;
  search.setAttribute("aria-label", placeholder.replace(/\.\.\.$/, ""));
  closeSearch();
  updateClanHeader(route.tab === "clans" ? loadClanState() : null);
  refreshWallets();
}

toggle.addEventListener("click", () => {
  if (!isCollapsible()) {
    search.focus();
    return;
  }
  if (header.classList.contains("search-open")) {
    closeSearch();
    toggle.focus();
  } else {
    header.classList.add("search-open");
    updateSearchMode();
    search.focus();
  }
});

header.addEventListener("keydown", event => {
  if (event.key === "Escape" && header.classList.contains("search-open")) {
    event.preventDefault();
    closeSearch();
    toggle.focus();
  }
});

smallScreen.addEventListener("change", updateSearchMode);
tabletScreen.addEventListener("change", updateSearchMode);
updateSearchMode();
