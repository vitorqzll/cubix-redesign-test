import { CHAT_SPLIT_VIEW } from "../chat-section-switcher.js";
import { players, person, friends, requests, blocked, relationship, changeRelationship, createGroup } from "../data/friends.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function button(label, action, id, primary = false) {
    return '<button type="button" class="friends-button' + (primary ? ' primary' : '') +
        '" data-friends-action="' + action + '" data-player="' + id + '">' + label + '</button>';
}

function avatar(player) {
    const initials = escape(player.name.replace("Player ", "").slice(0, 2));
    return '<span class="chat-avatar' + (player.online ? ' is-online' : '') + '" aria-hidden="true">' +
        initials + '</span>';
}

function identity(player) {
    return '<a class="friends-person" href="#player/' + player.id + '">' +
        avatar(player) + '<span class="friends-identity"><strong>' + escape(player.name) +
        '</strong><small>@' + escape(player.nickname) + '</small></span></a>';
}

function message(player) {
    return '<a class="friends-button" href="#chat/conversations/direct/' + player.id + '">Mensagem</a>';
}

function actions(player, status) {
    switch (status) {
        case "friend":
            return message(player) +
                '<details class="friends-more"><summary aria-label="Mais opções de ' + escape(player.name) + '">' +
                '<img src="./assets/icons/game-more.svg" alt=""></summary><div class="friends-more-menu">' +
                button("Remover amigo", "remove", player.id) + '</div></details>';
        case "incoming":
            return button("Aceitar", "accept", player.id, true) + button("Recusar", "decline", player.id);
        case "outgoing":
            return button("Cancelar", "cancel", player.id);
        case "blocked":
            return button("Desbloquear", "unblock", player.id);
        default:
            return button("Enviar pedido", "send", player.id, true);
    }
}

// Adicionar amigo usa cards próprios; as outras telas mantêm a lista.
function discoveryActions(player, status) {
    switch (status) {
        case "friend":
            return '<a class="friends-button" href="#chat/conversations/direct/' + player.id + '">Conversar</a>';
        case "outgoing":
            return '<span class="friends-discovery-sent">Enviado</span>' + button("Cancelar", "cancel", player.id);
        case "incoming":
            return button("Aceitar", "accept", player.id, true) + button("Recusar", "decline", player.id);
        case "blocked":
            return button("Desbloquear", "unblock", player.id);
        default:
            return button("Adicionar", "send", player.id, true);
    }
}

function discoveryCard(player) {
    const status = relationship(player.id);
    const common = player.commonFriends
        ? player.commonFriends + (player.commonFriends === 1 ? " amigo em comum" : " amigos em comum")
        : player.commonGame ? "Joga " + player.commonGame : "";
    const image = player.skinRender
        ? '<img src="' + escape(player.skinRender) + '" alt="" loading="lazy" decoding="async" width="512" height="512">'
        : "";

    return '<article class="friends-discovery-card" data-discovery-player="' + player.id + '">' +
        '<a class="friends-discovery-profile" href="#player/' + player.id + '">' +
        '<div class="friends-discovery-render">' + image + '</div>' +
        '<div class="friends-discovery-identity">' +
        '<strong title="' + escape(player.name) + '">' + escape(player.name) + '</strong>' +
        '<small title="@' + escape(player.nickname) + '">@' + escape(player.nickname) + '</small>' +
        '</div></a>' +
        '<div class="friends-discovery-details">' +
        (player.language ? '<span>' + escape(player.language) + '</span>' : '') +
        (common ? '<span title="' + escape(common) + '">' + escape(common) + '</span>' : '') +
        '</div><div class="friends-discovery-actions">' +
        discoveryActions(player, status) + '</div></article>';
}

// A ordem usa informações fictícias do protótipo; a seleção real virá da API.
function suggestionPool() {
    return players.filter(player => relationship(player.id) === "none").sort((a, b) => {
        const score = player => (player.commonFriends || 0) * 10 +
            (player.commonGame ? 5 : 0) + (player.language === "Português" ? 2 : 0) +
            Number(player.online);
        return score(b) - score(a) || a.id - b.id;
    });
}

function row(player, status) {
    return '<div class="friends-row">' + identity(player) +
        '<div class="friends-actions">' + actions(player, status) + '</div></div>';
}

const empty = message => '<p class="friends-empty">' + message + '</p>';

export function mount(root, { signal, navigate }) {
    const view = root.dataset.friendsView;
    const list = root.querySelector("[data-friends-rows]");
    const count = root.querySelector("[data-friends-requests-count]");
    const total = root.querySelector("[data-friends-total]");
    const status = root.querySelector("[data-friends-status]");
    const dialog = root.querySelector("[data-friends-dialog]");
    const group = root.querySelector("[data-friends-group]");
    const localSearch = root.querySelector("[data-friends-local-search]");
    const search = document.querySelector("[data-header-search]");
    const split = window.matchMedia(CHAT_SPLIT_VIEW);
    const selected = new Set();
    let query = "";
    let pending = null;
    let focus = null;
    const discoveryTitle = root.querySelector("[data-friends-discovery-title]");
    const refresh = root.querySelector("[data-friends-refresh]");
    const suggestionLimit = 12;
    let suggestionOffset = 0;
    let suggestions = [];

    function updateSuggestions(advance = false) {
        const pool = suggestionPool();
        if (advance) suggestionOffset += Math.min(6, Math.max(1, pool.length - 1));
        else suggestionOffset = 0;
        const offset = pool.length ? suggestionOffset % pool.length : 0;
        suggestions = [...pool.slice(offset), ...pool.slice(0, offset)].slice(0, suggestionLimit);
    }

    function renderDiscovery() {
        const q = query.trim().toLowerCase().replace(/^@/, "");
        const isSearch = query.trim() !== "";
        discoveryTitle.textContent = isSearch ? "Resultados da pesquisa" : "Sugestões para você";
        refresh.hidden = isSearch;
        // ID é uma identificação exata; nome e username aceitam correspondência parcial.
        const people = isSearch
            ? players.filter(player => /^\d+$/.test(q) ? String(player.id) === q :
                q && (player.name.toLowerCase().includes(q) || player.nickname.toLowerCase().includes(q)))
            : suggestions;
        list.innerHTML = people.map(discoveryCard).join("") ||
            empty(isSearch ? "Nenhum jogador encontrado." : "Nenhuma sugestão no momento.");
    }

    if (view === "add") {
        updateSuggestions();
        refresh.addEventListener("click", () => {
            updateSuggestions(true);
            renderDiscovery();
        }, { signal });
        // Se o PNG estiver indisponível, preserva o espaço sem ícone de imagem quebrada.
        list.addEventListener("error", event => {
            if (event.target.matches(".friends-discovery-render img")) event.target.hidden = true;
        }, { capture: true, signal });
    }

    function notify(message) {
        status.textContent = message;
        status.hidden = false;
    }

    function filter(items) {
        const q = query.trim().toLowerCase();
        return items.filter(player => !q || player.name.toLowerCase().includes(q) ||
            player.nickname.toLowerCase().includes(q) || String(player.id).includes(q));
    }

    function section(direction, title) {
        const people = filter(requests(direction));
        return '<section class="friends-request-section"><h2>' + title + ' <small>' +
            people.length + '</small></h2>' +
            (people.map(player => row(player, direction)).join("") ||
                empty(query ? "Nenhum pedido encontrado." : "Nenhum pedido pendente.")) +
            '</section>';
    }

    function updateGroupButton() {
        if (!group) return;
        const name = group.elements.name.value.trim();
        group.querySelector("[data-friends-create]").disabled =
            selected.size < 2 || name.length < 3 || name.length > 48;
    }

    function render() {
        const incoming = requests("incoming").length;
        count.textContent = incoming;
        count.hidden = incoming === 0;
        if (total) total.textContent = friends().length;

        if (view === "list") {
            list.innerHTML = filter(friends()).map(player => row(player, "friend")).join("") ||
                empty(query ? "Nenhum amigo encontrado." : "Você ainda não tem amigos.");
        } else if (view === "requests" || view === "received" || view === "sent") {
            list.innerHTML = (view !== "sent" ? section("incoming", "Recebidos") : "") +
                (view !== "received" ? section("outgoing", "Enviados") : "");
        } else if (view === "add") {
            renderDiscovery();
        } else if (view === "blocked") {
            list.innerHTML = filter(blocked()).map(player => row(player, "blocked")).join("") ||
                empty(query ? "Nenhum jogador encontrado." : "Nenhum jogador bloqueado.");
        } else if (view === "group") {
            list.innerHTML = filter(friends()).map(player =>
                '<label class="friends-row friends-choice">' + avatar(player) +
                '<span class="friends-identity"><strong>' + escape(player.name) +
                '</strong><small>@' + escape(player.nickname) + '</small></span>' +
                '<input type="checkbox" name="member" value="' + player.id + '"' +
                (selected.has(player.id) ? ' checked' : '') + '></label>'
            ).join("") || empty(query ? "Nenhum amigo encontrado." : "Você ainda não tem amigos.");
            updateGroupButton();
        }
    }

    function applySearch(value) {
        const wasSearching = query.trim() !== "";
        query = value;
        if (view === "add" && wasSearching && !query.trim()) updateSuggestions();
        // O campo de Adicionar amigo troca de lugar entre PC e celular.
        // Somente um fica visível; o valor acompanha a mudança de tela.
        if (localSearch && localSearch.value !== value) localSearch.value = value;
        if (search.value !== value) search.value = value;
        render();
    }

    search.addEventListener("input", () => applySearch(search.value), { signal });
    localSearch?.addEventListener("input", () => applySearch(localSearch.value), { signal });
    split.addEventListener("change", () => {
        if (!split.matches && root.dataset.detail === "true" && !localSearch) {
            applySearch("");
        }
    }, { signal });

    function confirm(id, action, control) {
        const player = person(id);
        pending = { id, action };
        focus = control;
        dialog.returnValue = "";
        dialog.querySelector("[data-friends-confirm-title]").textContent =
            action === "remove" ? "Remover amigo" : "Desbloquear jogador";
        dialog.querySelector("[data-friends-confirm-text]").textContent =
            (action === "remove" ? "Remover " : "Desbloquear ") + player.name + "?";
        dialog.querySelector("[data-friends-confirm]").textContent =
            action === "remove" ? "Remover" : "Desbloquear";
        dialog.showModal();
    }

    function perform(id, action) {
        if (!changeRelationship(id, action)) return;
        const restoreFocus = view === "add" && list.contains(document.activeElement);
        render();
        if (restoreFocus) {
            list.querySelector('[data-discovery-player="' + id + '"] .friends-discovery-actions button, [data-discovery-player="' + id + '"] .friends-discovery-actions a')?.focus();
        }
        const messages = {
            send: "Pedido enviado.",
            accept: "Pedido aceito.",
            decline: "Pedido recusado.",
            cancel: "Pedido cancelado.",
            remove: "Amigo removido.",
            unblock: "Jogador desbloqueado."
        };
        notify(messages[action]);
    }

    root.addEventListener("click", event => {
        const control = event.target.closest("[data-friends-action]");
        if (!control) return;
        const id = Number(control.dataset.player);
        const action = control.dataset.friendsAction;

        if (action === "remove" || action === "unblock") {
            confirm(id, action, control);
        } else {
            perform(id, action);
        }
    }, { signal });

    document.addEventListener("pointerdown", event => {
        root.querySelectorAll(".friends-more[open]").forEach(menu => {
            if (!menu.contains(event.target)) menu.open = false;
        });
    }, { signal });

    root.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            const menu = event.target.closest(".friends-more[open]");
            if (menu) {
                menu.open = false;
                menu.querySelector("summary").focus();
            }
        }
    }, { signal });

    dialog.addEventListener("close", () => {
        if (dialog.returnValue === "confirm" && pending) {
            perform(pending.id, pending.action);
        }
        pending = null;
        if (focus?.isConnected) {
            const menu = focus.closest("details");
            if (menu) {
                menu.open = false;
                menu.querySelector("summary").focus();
            } else {
                focus.focus();
            }
        }
    }, { signal });

    group?.addEventListener("change", event => {
        if (event.target.name === "member") {
            const id = Number(event.target.value);
            if (event.target.checked) selected.add(id);
            else selected.delete(id);
            updateGroupButton();
        }
    }, { signal });

    group?.addEventListener("input", updateGroupButton, { signal });
    group?.addEventListener("submit", event => {
        event.preventDefault();
        const id = createGroup(group.elements.name.value, [...selected]);
        if (id) navigate("chat/conversations/groups/" + id);
        else notify("Informe um nome válido e selecione pelo menos dois amigos.");
    }, { signal });

    render();
    return () => {
        if (dialog.open) dialog.close();
    };
}
