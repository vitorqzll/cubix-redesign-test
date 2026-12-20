import { routes } from "./routes.js";
export { routes };

export const defaultRoute = "games";

// Endereços antigos continuam funcionando.
const aliases = Object.freeze({
  "clans": "chat/clans",
  "friends": "chat/friends",
  "chat/conversations": "chat",
  "eventos/eventos": "eventos",
  "profile-edit": "profile/edit",
  "profile-account": "profile/account",
  "profile-appearance": "profile/appearance",
  "profile-storage": "profile/storage",
  "profile-help": "profile/help",
  "profile-notifications": "profile/notifications",
  "profile-language": "profile/language",
  "profile-inbox": "profile/inbox",
  "profile-logout": "profile/logout",
  "player": "player/99"
});

// A URL informa apenas o ID; o HTML sempre vem de um arquivo conhecido.
const playerPage = Object.freeze({
  file: "./pages/player.html", page: "player", title: "Perfil do jogador", nav: "profile", tab: null
});

const conversationPage = Object.freeze({
  file: "./pages/chat/conversations/detail.html",
  page: "chat-conversations-detail", title: "Conversa", nav: "chat", tab: "conversations"
});

const publicationPages = Object.freeze({
  evento: Object.freeze({
    file: "./pages/eventos/evento.html", page: "eventos-evento", title: "Evento", nav: "eventos", tab: "eventos"
  }),
  novidade: Object.freeze({
    file: "./pages/eventos/novidade.html", page: "eventos-novidade", title: "Novidade", nav: "eventos", tab: "novidades"
  }),
  torneio: Object.freeze({
    file: "./pages/eventos/torneio.html", page: "eventos-torneio", title: "Torneio", nav: "eventos", tab: "torneios"
  })
});

export function resolveRoute(value) {
  let path = String(value ?? "").replace(/^#/, "").toLowerCase();
  if (Object.hasOwn(aliases, path)) path = aliases[path];

  if (Object.hasOwn(routes, path)) {
    return { path, route: routes[path], params: {} };
  }

  const clan = /^chat\/clans\/info\/([1-9][0-9]{0,8})$/.exec(path);
  if (clan) return { path, route: routes["chat/clans/info"], params: { id: clan[1] } };

  const game = /^games\/game\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
  if (game && game[1].length <= 80) {
    return { path, route: routes.games, params: { id: game[1] } };
  }

  const player = /^player\/([1-9][0-9]{0,8})$/.exec(path);
  if (player) {
    return { path, route: playerPage, params: { id: player[1] } };
  }

  const conversation = /^chat\/conversations\/(direct|groups|clan)\/([1-9][0-9]{0,8})$/.exec(path);
  if (conversation) {
    return {
      path, route: conversationPage,
      params: { kind: conversation[1], id: conversation[2] }
    };
  }

  const publication = /^eventos\/(evento|novidade|torneio)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
  if (publication && publication[2].length <= 80) {
    return {
      path, route: publicationPages[publication[1]],
      params: { kind: publication[1], id: publication[2] }
    };
  }

  const message = /^profile\/inbox\/([a-z0-9-]+)$/.exec(path);

  if (message) {
    return {
      path,
      route: {
        file: "./pages/profile/inbox/message.html",
        page: "profile-inbox-message",
        title: "Mensagem",
        nav: "profile",
        tab: null
      },
      params: {
        id: message[1]
      }
    };
  }

  return { path: defaultRoute, route: routes[defaultRoute], params: {} };
}

export function normalizeRoute(value) {
  return resolveRoute(value).path;
}

/* O carregamento mais recente sempre vence, mesmo com cliques rápidos. */
export function createRouter({ loadPage, onLoading, onPage, onError }) {
  let activeRequest;
  let sequence = 0;

  async function go(value) {
    const { path, route, params } = resolveRoute(value);
    const context = { path, params };
    const version = ++sequence;
    activeRequest?.abort();
    const controller = new AbortController();
    activeRequest = controller;
    onLoading?.(path, route, context);

    try {
      const content = await loadPage(route.file, controller.signal);
      if (version !== sequence || controller.signal.aborted) return false;
      onPage(content, path, route, context);
      return true;
    } catch (error) {
      if (version !== sequence || controller.signal.aborted) return false;
      onError(error, path, route, context);
      return false;
    }
  }

  function dispose() {
    ++sequence;
    activeRequest?.abort();
  }
  return { go, dispose };
}
