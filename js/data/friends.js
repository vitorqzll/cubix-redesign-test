// Dados de demonstração. As relações e os grupos usam o mesmo estado de Conversas.
import { ME, PEOPLE, sharedConversationState, saveState } from "./conversations.js";

const state = sharedConversationState();
const direct = id => state.conversations.find(item => item.kind === "direct" && item.id === id);

function makeDirect(id) {
    return {
        kind: "direct",
        id,
        name: PEOPLE[id].name,
        members: [ME, id],
        messages: [],
        unread: 0
    };
}

if (!Array.isArray(state.friendRequests)) {
    state.friendRequests = [
        { id: 1006, direction: "incoming" },
        { id: 1007, direction: "incoming" },
        { id: 1008, direction: "outgoing" }
    ];

    if (!direct(1010)) {
        state.conversations.push({ ...makeDirect(1010), blocked: true, removed: true });
    }
}

export const players = Object.entries(PEOPLE)
    .filter(([id]) => Number(id) !== ME)
    .map(([id, person]) => ({
        ...person,
        id: Number(id),
        nickname: person.nickname || person.name.toLowerCase().replaceAll(" ", "")
    }));

export function person(id) {
    return players.find(player => player.id === Number(id));
}

function request(id) {
    return state.friendRequests.find(item => item.id === id);
}

export function relationship(id) {
    if (direct(id)?.blocked) return "blocked";
    if (direct(id) && !direct(id).removed) return "friend";
    return request(id)?.direction || "none";
}

export function friends() {
    return players.filter(player => relationship(player.id) === "friend")
        .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
}

export function requests(direction) {
    return players.filter(player => relationship(player.id) === direction);
}

export function blocked() {
    return players.filter(player => relationship(player.id) === "blocked");
}

export function saveFriends() {
    return saveState(state, window.localStorage);
}

export function changeRelationship(id, action) {
    if (!person(id)) return false;
    const status = relationship(id);
    const conversation = direct(id);

    if (action === "send" && status === "none") {
        state.friendRequests.push({ id, direction: "outgoing" });
    } else if (action === "accept" && status === "incoming") {
        state.friendRequests = state.friendRequests.filter(item => item.id !== id);
        if (conversation) {
            conversation.removed = false;
            conversation.blocked = false;
        } else {
            state.conversations.push(makeDirect(id));
        }
    } else if (action === "decline" && status === "incoming" || action === "cancel" && status === "outgoing") {
        state.friendRequests = state.friendRequests.filter(item => item.id !== id);
    } else if (action === "remove" && status === "friend") {
        conversation.removed = true;
    } else if (action === "unblock" && status === "blocked") {
        conversation.blocked = false;
        // Desbloquear não cria automaticamente uma nova amizade.
        conversation.removed = true;
    } else {
        return false;
    }

    saveFriends();
    return true;
}

export function createGroup(name, ids) {
    const title = name.trim();
    const members = [...new Set(ids)].filter(id => relationship(id) === "friend");

    if (title.length < 3 || title.length > 48 || members.length < 2) return null;

    const id = Math.max(0, ...state.conversations
        .filter(item => item.kind === "groups")
        .map(item => item.id)) + 1;

    state.conversations.push({
        kind: "groups",
        id,
        name: title,
        owner: ME,
        members: [ME, ...members],
        messages: [],
        unread: 0
    });
    saveFriends();
    return id;
}
