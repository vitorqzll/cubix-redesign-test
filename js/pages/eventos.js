import { getPublications, getPublication } from "../data/eventos.js";
import { createDemoState, demoFriends } from "../data/eventos-state.js";
import { mountActivity } from "./eventos-activity.js";

// Os estados sobrevivem à navegação entre páginas, mas são reiniciados ao recarregar.
// Nenhuma chamada de backend, compra, inscrição ou convite real ocorre neste protótipo.
const demo = createDemoState();
const find = (root, selector) => root.querySelector(selector);

function text(root, selector, value) {
  const element = find(root, selector);
  if (element) element.textContent = value;
}

function show(root, selector, visible) {
  const element = find(root, selector);
  if (element) element.hidden = !visible;
}

function setButton(root, selector, label, disabled = false) {
  const button = find(root, selector);
  if (button) {
    button.textContent = label;
    button.disabled = disabled;
  }
}

function paragraphs(container, values) {
  container.replaceChildren();
  for (const value of values || []) {
    const p = document.createElement("p");
    p.textContent = value;
    container.append(p);
  }
}

function publicationStatus(kind, item) {
  if (kind === "evento") {
    const state = demo.eventState(item);
    if (item.eventType === "wheel" && state.reward !== null) return "Giro utilizado";
    if (item.eventType === "daily" && state.daily) return "Presente resgatado";
  }
  if (kind === "torneio") {
    const state = demo.tournamentState(item);
    if (state.status === "confirmed") return "Inscrição confirmada";
    if (state.status === "pending") return "Solicitação em análise";
    if (demo.participants(item).length >= item.capacity) return "Inscrições encerradas";
  }
  return item.status;
}

function publicationDate(kind, item, detail = false) {
  if (kind === "torneio") {
    if (detail) return "";
    return demo.participants(item).length + "/" + item.capacity + (item.mode === "duo" ? " duplas" : " jogadores");
  }
  if (kind === "evento" && item.time !== "Permanente") return "Termina em " + item.time;
  return item.time;
}

function fillStatus(root, kind, item, detail = false) {
  const status = publicationStatus(kind, item);
  text(root, "[data-publication-status]", status);
  text(root, "[data-publication-date]", publicationDate(kind, item, detail));
  find(root, "[data-publication-status]")?.classList.toggle("actionable", status.includes("disponível"));
}

function fillBanner(root, item) {
  text(root, "[data-publication-title]", item.title);
  text(root, "[data-publication-type]", item.type);
  const banner = find(root, "[data-banner]");
  const image = find(root, "[data-publication-image]");
  banner.style.setProperty("--banner-color", item.color);

  // Somente imagens locais em assets, com extensão de imagem conhecida.
  // A arte provisória continua aparecendo se o ficheiro ainda não existir.
  if (typeof item.banner !== "string" || !/^\.\/assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(png|webp|jpg|jpeg)$/i.test(item.banner)) return;
  image.addEventListener("load", () => {
    image.hidden = false;
    banner.classList.add("has-art");
  }, { once: true });
  image.addEventListener("error", () => {
    image.hidden = true;
    banner.classList.remove("has-art");
  }, { once: true });
  image.src = item.banner;
}

function mountList(root, list) {
  const kind = list.dataset.publications;
  const template = find(root, "[data-publication-card]");
  const items = getPublications(kind);
  list.replaceChildren();
  show(root, "[data-publication-empty]", !items.length);
  for (const item of items) {
    const card = template.content.cloneNode(true);
    find(card, "[data-publication-link]").href = "#eventos/" + kind + "/" + item.id;
    fillBanner(card, item);
    fillStatus(card, kind, item);
    list.append(card);
  }
}

function renderParticipants(root, item) {
  const participants = demo.participants(item);
  const list = find(root, "[data-participants]");
  const template = find(root, "[data-participant-template]");
  list.replaceChildren();
  show(root, "[data-participants-empty]", participants.length === 0);
  text(root, "[data-participant-count]", participants.length + "/" + item.capacity + (item.mode === "duo" ? " duplas" : " jogadores"));
  for (const row of participants) {
    const entry = template.content.cloneNode(true);
    const avatars = find(entry, "[data-member-avatars]");
    for (const name of row.members) {
      const avatar = document.createElement("span");
      avatar.className = "avatar";
      avatar.textContent = name[0];
      avatar.setAttribute("aria-hidden", "true");
      avatars.append(avatar);
    }
    text(entry, "[data-participant-name]", row.name);
    text(entry, "[data-participant-members]", item.mode === "duo" ? row.members.join(" · ") : "@" + row.name.toLowerCase());
    list.append(entry);
  }
}

function renderTournament(root, item) {
  const state = demo.tournamentState(item);
  const duo = item.mode === "duo";
  const available = demo.participants(item).length < item.capacity;
  const idle = state.status === "idle";
  const pending = state.status === "pending";
  const confirmed = state.status === "confirmed";
  const invited = duo && state.invite === "pending";
  const accepted = duo && state.invite === "accepted";
  const choosing = duo && idle && state.choosing;
  const button = (action, visible) => show(root, '[data-tournament-action="' + action + '"]', visible);

  fillStatus(root, "torneio", item, true);
  text(root, "[data-tournament-start]", item.time);
  text(root, "[data-tournament-deadline]", item.deadline);
  text(root, "[data-tournament-format]", duo ? "Duplas · 2 jogadores" : "Individual");
  text(root, "[data-registration-title]", duo ? "Sua dupla" : "Sua inscrição");
  show(root, "[data-team-leader]", duo);
  show(root, "[data-partner-slot]", duo);
  if (duo) {
    find(root, "[data-partner-slot]").classList.toggle("empty-slot", !state.partner);
    text(root, "[data-partner-avatar]", state.partner ? state.partner[0] : "+");
    text(root, "[data-partner-name]", state.partner || "Vaga disponível");
    text(root, "[data-partner-status]", accepted ? "Convite aceito" : invited ? "Aguardando resposta" : "Convide um amigo");
  }

  button("join-solo", !duo && idle && available);
  button("open-invite", duo && idle && !state.partner && !choosing && available);
  button("request-join", duo && idle && accepted && available);
  button("remove-partner", duo && idle && !!state.partner);
  button("cancel-registration", pending || confirmed);
  button("accept-demo", idle && invited);
  button("approve-demo", pending && available);
  show(root, "[data-await-invite]", idle && invited);
  show(root, "[data-demo-actions]", (idle && invited) || (pending && available));
  show(root, "[data-invite-form]", choosing);
  show(root, "[data-registration-status]", pending || confirmed || !available);

  const status = find(root, "[data-registration-status]");
  status.classList.toggle("confirmed", confirmed);
  status.textContent = confirmed ? "Inscrição confirmada" : pending ? "Solicitação em análise" : !available ? "Não há vagas disponíveis" : "";
  setButton(root, '[data-tournament-action="remove-partner"]', accepted ? "Trocar dupla" : "Cancelar convite");
  setButton(root, '[data-tournament-action="cancel-registration"]', pending ? "Cancelar solicitação" : "Cancelar inscrição");
  text(root, "[data-registration-hint]", confirmed ? "Você já está na lista de participantes." : pending ? "Aguarde a aprovação da organização." : !available ? "A capacidade do torneio foi atingida." : !duo ? "Inscrição gratuita. Confirmação imediata enquanto houver vagas." : accepted ? "Sua dupla está pronta para solicitar a inscrição." : invited ? "Seu amigo precisa aceitar o convite." : choosing ? "Selecione um amigo disponível." : "Depois que seu amigo aceitar, vocês poderão solicitar a inscrição.");

  if (choosing) {
    const select = find(root, "[data-friend-select]");
    select.replaceChildren(new Option("Selecione", ""));
    for (const friend of demoFriends) {
      const registered = item.participants.some(row => row.members.includes(friend));
      if (!registered) select.append(new Option(friend, friend));
    }
    find(root, '[data-tournament-action="send-invite"]').disabled = true;
  }
  renderParticipants(root, item);
}

// O router existente entrega params.kind e params.id e cancela os listeners antigos.
export function mount(root, { params = {}, signal } = {}) {
  const list = find(root, "[data-publications]");
  if (list) {
    mountList(root, list);
    return;
  }

  const detail = find(root, "[data-publication-detail]");
  if (!detail) return;
  const item = getPublication(params.kind, params.id);
  if (!item) {
    detail.hidden = true;
    show(root, "[data-publication-empty]", true);
    return;
  }

  document.title = item.title + " — Starblocky";
  if (params.kind === "evento") return mountActivity(detail, item, demo, signal);

  fillBanner(detail, item);
  fillStatus(detail, params.kind, item, true);
  text(detail, "[data-publication-summary]", item.summary);
  paragraphs(find(detail, "[data-publication-body]"), item.body);
  if (params.kind === "torneio") {
    paragraphs(find(detail, "[data-tournament-rules]"), item.rules);
    renderTournament(detail, item);
    detail.addEventListener("change", event => {
      if (!event.target.matches("[data-friend-select]")) return;
      find(detail, '[data-tournament-action="send-invite"]').disabled = !demoFriends.includes(event.target.value);
    }, { signal });
    detail.addEventListener("click", event => {
      const button = event.target.closest("[data-tournament-action]");
      if (!button || button.disabled) return;
      const action = button.dataset.tournamentAction;
      const friend = find(detail, "[data-friend-select]").value;
      if (demo.tournamentAction(item, action, friend)) renderTournament(detail, item);
    }, { signal });
  }
}
