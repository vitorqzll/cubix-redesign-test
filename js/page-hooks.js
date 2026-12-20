/* Os hooks cuidam apenas do comportamento. O HTML e o CSS ficam separados. */
import { mount as games } from "./pages/games.js";
import { mount as eventos } from "./pages/eventos.js";
import { mount as skins } from "./pages/skins.js";
import { mount as friends } from "./pages/friends.js";
import { mount as chat } from "./pages/chat.js";
import { routes } from "./routes.js";
import { mount as clans } from "./pages/clans.js";
import { mount as profile } from "./pages/profile.js";
import { mount as player } from "./pages/player.js";
import { mountAuth, mountRecharge } from "./pages/final-pages.js";
import { mount as inbox } from "./pages/inbox.js";

export const pageHooks = {
  games,
  recharge: mountRecharge,
  "auth-login": mountAuth,
  "auth-register": mountAuth,
  "auth-verify": mountAuth,
  "auth-onboarding": mountAuth,
  "auth-recover": mountAuth,
  "auth-redefine": mountAuth,
  "auth-totp": mountAuth,
  "profile-logout": profile,
  skins,
  profile,
  chat,
  friends,
  "chat-friends-list": friends,
  "chat-friends-requests": friends,
  "chat-friends-requests-received": friends,
  "chat-friends-requests-sent": friends,
  "chat-friends-add": friends,
  "chat-friends-group": friends,
  "chat-friends-blocked": friends,
  clans,
  player,
  eventos,
  inbox,
  "eventos-novidades": eventos,
  "eventos-torneios": eventos,
  "eventos-evento": eventos,
  "eventos-novidade": eventos,
  "eventos-torneio": eventos,
  "chat-conversations-direct": chat,
  "chat-conversations-groups": chat,
  "chat-conversations-clan": chat,
  "chat-conversations-detail": chat,
  "profile-inbox": inbox,
  "profile-inbox-message": inbox
};

// As rotas de Clãs compartilham o mesmo estado e os mesmos componentes.
for (const route of Object.values(routes)) {
  if (route.tab === "clans") pageHooks[route.page] = clans;
}
pageHooks["chat-clans-conversation"] = chat;
