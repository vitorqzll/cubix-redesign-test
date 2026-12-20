import { games, getGame } from "../data/games.js";

const number = new Intl.NumberFormat("pt-BR");
const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const detailRoute = game => "#games/game/" + game.id;
const stateKey = "starblocky-game-preferences";
let homeScroll = 0;
let lastGame = "";

function loadPreferences() {
  try {
    const value = JSON.parse(localStorage.getItem(stateKey) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

function savePreferences(value) {
  try { localStorage.setItem(stateKey, JSON.stringify(value)); } catch { /* sessão local */ }
}

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

function image(src, alt = "") {
  const img = element("img");
  img.src = src;
  img.alt = alt;
  return img;
}

function preview(container, src) {
  container.replaceChildren();
  if (src) container.append(image(src));
}

function cardLink(game) {
  const link = element("a", "game-related-card");
  link.href = detailRoute(game);
  link.dataset.relatedGame = game.id;
  const art = element("div", "related-art");
  preview(art, game.cover);
  link.append(art, element("strong", "", game.title),
    element("small", "", compact.format(game.online) + " jogando · " + game.rating + "%"));
  return link;
}

export function mount(root, { signal, params = {}, from }) {
  const main = root.closest("main");
  const detail = root.querySelector("[data-game-detail]");
  const home = [...root.children].filter(node => node !== detail);
  const $ = selector => detail.querySelector(selector);
  const on = (node, type, callback, options = {}) =>
    node.addEventListener(type, callback, { ...options, signal });
  const set = (selector, text) => { $(selector).textContent = text; };

  root.querySelectorAll("[data-game-card]").forEach(card => {
    const game = getGame(card.dataset.gameCard);
    if (!game) return;
    card.querySelector("h1").textContent = game.title;
    card.querySelector("[data-game-online]").textContent = compact.format(game.online);
    card.querySelector("[data-game-rating]").textContent = game.rating + "%";
    if (game.cover) card.querySelector("[data-game-cover]").src = game.cover;
  });

  if (!params.id) {
    if (from?.startsWith("games/game/")) {
      main.scrollTop = homeScroll;
      const previousCard = [...root.querySelectorAll("[data-game-card]")].find(card => card.dataset.gameCard === lastGame);
      requestAnimationFrame(() => previousCard?.isConnected && previousCard.focus({ preventScroll: true }));
    } else {
      homeScroll = 0;
    }
    on(main, "scroll", () => { homeScroll = main.scrollTop; }, { passive: true });
    on(root, "click", event => {
      if (event.target.closest("[data-game-card], [data-go='games/game/sky-block']")) {
        homeScroll = main.scrollTop;
      }
    });
    return;
  }

  const game = getGame(params.id);
  const screen = matchMedia("(max-width: 1200px)");
  const actions = $("[data-game-actions]");
  const actionSlot = $(".game-action-placeholder");
  const scroll = $("[data-detail-scroll]");
  const handle = $("[data-sheet-handle]");
  const close = () => {
    // Evita que o botão Voltar insira o mesmo detalhe outra vez no histórico.
    location.replace("#games");
  };

  function expand(value) {
    detail.dataset.expanded = String(value);
    handle.setAttribute("aria-expanded", String(value));
    handle.setAttribute("aria-label", value ? "Recolher detalhes" : "Expandir detalhes");
  }

  function layout() {
    if (detail.open) detail.close();
    detail.style.removeProperty("height");
    delete detail.dataset.dragging;
    if (screen.matches) {
      home.forEach(node => node.removeAttribute("data-game-home-hidden"));
      detail.append(actions);
      actions.querySelector(".game-launch-row").append(actions.querySelector(".game-launch"));
      actionSlot.setAttribute("aria-hidden", "true");
      main.scrollTop = homeScroll;
      detail.showModal();
    } else {
      home.forEach(node => node.setAttribute("data-game-home-hidden", ""));
      actionSlot.append(actions);
      actions.querySelector(".game-launch-row").prepend(actions.querySelector(".game-launch"));
      actionSlot.removeAttribute("aria-hidden");
      main.scrollTop = 0;
      detail.show();
    }
    expand(false);
    if (!game) actions.hidden = true;
  }

  on(screen, "change", layout);
  on($("[data-game-close]"), "click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    close();
  });
  on(detail, "cancel", event => {
    event.preventDefault();
    if ($("[data-game-more]") && !$("[data-game-more]").hidden) {
      closeMore();
      return;
    }
    close();
  });
  on(detail, "click", event => {
    if (!screen.matches || event.target !== detail) return;
    const bounds = detail.getBoundingClientRect();
    if (event.clientY < bounds.top || event.clientX < bounds.left ||
        event.clientX > bounds.right || event.clientY > bounds.bottom) close();
  });

  // A alça aceita toque, mouse e teclado sem interferir no scroll do conteúdo.
  let drag = null;
  let suppressClick = false;
  on(handle, "pointerdown", event => {
    if (!screen.matches || event.button !== 0) return;
    drag = { y: event.clientY, height: detail.getBoundingClientRect().height };
    handle.setPointerCapture(event.pointerId);
    detail.dataset.dragging = "true";
  });
  on(handle, "pointermove", event => {
    if (!drag) return;
    const dy = drag.y - event.clientY;
    const height = Math.max(innerHeight * 0.40, Math.min(innerHeight, drag.height + dy));
    detail.style.height = height + "px";
  });
  on(handle, "pointerup", event => {
    if (!drag) return;
    const delta = drag.y - event.clientY;
    drag = null;
    delete detail.dataset.dragging;
    detail.style.removeProperty("height");
    if (Math.abs(delta) < 14) return;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    if (delta < -100 && detail.dataset.expanded !== "true") close();
    else expand(delta > 0);
  });
  on(handle, "pointercancel", () => {
    drag = null;
    delete detail.dataset.dragging;
    detail.style.removeProperty("height");
  });
  on(handle, "click", () => {
    if (suppressClick) { suppressClick = false; return; }
    expand(detail.dataset.expanded !== "true");
  });

  function closeMore() {
    $("[data-game-more]").hidden = true;
    $("[data-game-action='more']").setAttribute("aria-expanded", "false");
  }

  if (!game) {
    $("[data-game-body]").hidden = true;
    $("[data-game-missing]").hidden = false;
    $("[data-game-missing] h1").id = "game-missing-title";
    detail.setAttribute("aria-labelledby", "game-missing-title");
    actions.hidden = true;
    layout();
    return () => { if (detail.open) detail.close(); };
  }

  lastGame = game.id;
  set("[data-detail-title]", game.title);
  set("[data-detail-creator]", game.creator);
  set("[data-detail-genres]", game.genre);
  set("[data-detail-online]", number.format(game.online));
  set("[data-detail-rating]", game.rating + "%");
  document.title = game.title + " — Starblocky";
  preview($("[data-game-avatar]"), game.cover);

  const preferences = loadPreferences();
  const previous = preferences[game.id];
  const preference = previous && typeof previous === "object" ? {
    vote: ["like", "dislike"].includes(previous.vote) ? previous.vote : null,
    favorite: previous.favorite === true,
    notify: previous.notify === true
  } : { vote: null, favorite: false, notify: false };

  function renderReactions() {
    for (const type of ["like", "dislike", "favorite", "notify"]) {
      const pressed = type === "like" || type === "dislike" ? preference.vote === type : !!preference[type];
      $("[data-game-action='" + type + "']").setAttribute("aria-pressed", String(pressed));
    }
    $("[data-game-action='favorite']").title = preference.favorite ? "Remover dos favoritos" : "Favoritar";
    $("[data-game-action='notify']").title = preference.notify ? "Deixar de acompanhar" : "Acompanhar atualizações";
  }
  renderReactions();

  const media = game.media?.length ? game.media : [{ src: "", type: "image", alt: "Imagem do jogo" }];
  let slide = 0;
  const dots = $("[data-gallery-dots]");
  const thumbs = $("[data-gallery-thumbnails]");
  const mediaBox = $("[data-gallery-media]");
  function selectSlide(index) {
    slide = (index + media.length) % media.length;
    const item = media[slide];
    mediaBox.replaceChildren();
    mediaBox.setAttribute("aria-label", item.alt);
    if (item.src && item.type === "video") {
      const video = element("video");
      video.src = item.src;
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      mediaBox.append(video);
    } else if (item.src) {
      mediaBox.append(image(item.src, item.alt));
    }
    for (const group of [dots, thumbs]) {
      [...group.children].forEach((button, i) => button.setAttribute("aria-pressed", String(i === slide)));
    }
  }
  media.forEach((item, i) => {
    const dot = element("button");
    dot.type = "button";
    dot.setAttribute("aria-label", "Imagem " + (i + 1));
    dot.append(element("span"));
    const thumb = element("button");
    thumb.type = "button";
    thumb.setAttribute("aria-label", "Selecionar imagem " + (i + 1));
    if (item.src && item.type !== "video") thumb.append(image(item.src));
    on(dot, "click", () => selectSlide(i));
    on(thumb, "click", () => selectSlide(i));
    dots.append(dot);
    thumbs.append(thumb);
  });
  detail.querySelectorAll("[data-gallery-step]").forEach(button => {
    button.hidden = media.length < 2;
    on(button, "click", () => selectSlide(slide + Number(button.dataset.galleryStep)));
  });
  let swipe = null;
  const gallery = $("[data-gallery-preview]");
  on(gallery, "pointerdown", event => {
    if (event.target.closest("button, video") || event.pointerType !== "touch") return;
    swipe = { x: event.clientX, y: event.clientY, id: event.pointerId };
    gallery.setPointerCapture(event.pointerId);
  });
  on(gallery, "pointerup", event => {
    if (!swipe || event.pointerId !== swipe.id) return;
    const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) selectSlide(slide + (dx < 0 ? 1 : -1));
  });
  on(gallery, "pointercancel", () => { swipe = null; });
  selectSlide(0);

  const describe = $("[data-game-description]");
  const toggle = $("[data-description-toggle]");
  const paragraphs = game.description.map(text => element("p", "", text));
  describe.append(...paragraphs);
  if (paragraphs.length > 1) {
    paragraphs.slice(1).forEach(p => p.hidden = true);
    toggle.hidden = false;
    on(toggle, "click", () => {
      const expanded = toggle.getAttribute("aria-expanded") !== "true";
      paragraphs.slice(1).forEach(p => p.hidden = !expanded);
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.textContent = expanded ? "Ver menos" : "Ver mais";
    });
  }

  function section(selector, items, create) {
    const container = $(selector);
    container.append(...items.map(create));
    container.closest("section").hidden = items.length === 0;
  }
  function status(message, target) {
    const el = $("[data-game-status]");
    el.hidden = false;
    el.textContent = message;
    if (target) {
      let feedback = target.querySelector(".game-inline-status");
      if (!feedback) {
        feedback = element("p", "game-inline-status");
        feedback.setAttribute("role", "status");
        target.append(feedback);
      }
      feedback.textContent = message;
    }
  }

  section("[data-game-friends]", game.friends, name => {
    const button = element("button", "game-friend");
    button.type = "button";
    button.setAttribute("aria-label", "Jogar com " + name);
    button.append(element("span", "friend-avatar"), element("span", "", name), element("small", "", "Entrar"));
    on(button, "click", () => status("Partidas com amigos serão conectadas futuramente.", $("[data-game-friends-section]")));
    return button;
  });
  section("[data-game-events]", game.events, event => {
    const link = element("a", "game-publication");
    link.href = event.href;
    const label = element("div", "publication-label");
    label.append(element("strong", "", event.name), element("small", "", event.status));
    link.append(element("div", "publication-art"), label);
    return link;
  });
  section("[data-game-updates]", game.updates, update => {
    const entry = element("div", "game-update");
    entry.append(element("strong", "", update.title), element("small", "", update.date), element("p", "", update.text));
    return entry;
  });

  const serverSection = $("[data-game-server-section]");
  const servers = $("[data-game-servers]");
  serverSection.hidden = !game.servers.length;
  game.servers.forEach(server => {
    const row = element("div", "game-server");
    const label = element("div");
    label.append(element("strong", "", server.name), element("small", "", server.players + "/" + game.capacity + " jogadores"));
    const join = element("button", "", "Entrar");
    join.type = "button";
    join.disabled = server.players >= game.capacity;
    on(join, "click", () => status("Servidor demonstrativo. A conexão real ainda não está disponível.", serverSection));
    row.append(label, join);
    servers.append(row);
  });
  $("[data-game-action='servers']").hidden = serverSection.hidden;

  for (const [label, value] of [
    ["Visitas", number.format(game.visits)], ["Desenvolvedor", game.creator],
    ["Gênero", game.genre], ["Jogadores por servidor", game.capacity],
    ["Criado em", game.created], ["Atualizado em", game.updated],
    ["Classificação indicativa", game.classification], ["Plataformas", game.platforms]
  ]) {
    const row = element("div");
    row.append(element("dt", "", label), element("dd", "", value));
    $("[data-game-information]").append(row);
  }
  section("[data-game-social]", game.social.filter(link => /^https:\/\//i.test(link.url)), social => {
    const link = element("a", "", social.name);
    link.href = social.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  });

  const similar = games.filter(other => other.id !== game.id);
  const category = game.genre.split(" · ");
  similar.sort((a,b) => Number(category.some(c => b.genre.includes(c))) - Number(category.some(c => a.genre.includes(c))));
  section("[data-game-related]", similar.slice(0, 5), cardLink);
  on(detail, "click", event => {
    const link = event.target.closest("[data-related-game]");
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      location.replace(link.getAttribute("href"));
    }
  });

  const more = $("[data-game-more]");
  on(document, "click", event => {
    if (!more.hidden && !event.target.closest(".game-more")) closeMore();
  });
  on(detail, "keydown", event => {
    if (event.key === "Escape" && !more.hidden) {
      event.preventDefault();
      closeMore();
      $("[data-game-action='more']").focus();
    } else if (event.key === "Escape" && !screen.matches) {
      event.preventDefault();
      close();
    }
  });
  on(detail, "click", async event => {
    const control = event.target.closest("[data-game-action]");
    if (!control || control.disabled) return;
    const type = control.dataset.gameAction;
    if (type === "like" || type === "dislike") {
      preference.vote = preference.vote === type ? null : type;
    } else if (type === "favorite" || type === "notify") {
      preference[type] = !preference[type];
    } else if (type === "servers") {
      expand(true);
      $("[data-game-servers-details]").open = true;
      serverSection.scrollIntoView({ block: "start", behavior: "instant" });
      return;
    } else if (type === "more") {
      more.hidden = !more.hidden;
      control.setAttribute("aria-expanded", String(!more.hidden));
      return;
    } else if (type === "share") {
      closeMore();
      try {
        await navigator.clipboard.writeText(location.href);
        status("Link copiado.");
      } catch { status("Não foi possível copiar. Use o endereço do navegador."); }
      return;
    } else if (type === "report") {
      closeMore();
      status("O envio de denúncias ainda não foi conectado.");
      return;
    } else if (type === "play") {
      status("Este jogo é uma demonstração; o início da partida ainda não está conectado.");
      return;
    } else return;
    preferences[game.id] = preference;
    savePreferences(preferences);
    renderReactions();
  });

  layout();
  return () => {
    if (detail.open) detail.close();
  };
}
