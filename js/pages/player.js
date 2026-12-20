import { person, relationship, changeRelationship } from "../data/friends.js";

export function mount(root, { params, from, signal, navigate }) {
    const isOwnProfile = params.id === "99";

    root.querySelector("[data-player-id]").textContent = "ID: " + params.id;

    const back = root.querySelector("[data-player-back]");

    back.href = from && !from.startsWith("player/")
        ? "#" + from
        : isOwnProfile ? "#profile" : "#chat/friends/list";

    root.querySelectorAll("[data-player-self]").forEach(element => {
        element.hidden = !isOwnProfile;
    });

    root.querySelectorAll("[data-player-other]").forEach(element => {
        element.hidden = isOwnProfile;
    });

    // Os perfis de demonstração usam a mesma identidade da lista e das conversas.
    const player = person(params.id);
    if (!player) return;

    root.querySelector(".player-card .details h1").textContent = player.name;
    root.querySelector(".player-card .identity > span").textContent = "@" + player.nickname;
    root.querySelector(".player-card .avatar span").textContent = player.name.replace("Player ", "");
    root.querySelector(".player-card .bio p").textContent = "Sem biografia.";

    const button = root.querySelector('[data-player-action="add"]');

    function update() {
        const status = relationship(player.id);
        button.textContent = {
            friend: "Mensagem",
            incoming: "Aceitar pedido",
            outgoing: "Pedido enviado",
            blocked: "Jogador bloqueado",
            none: "Adicionar amigo"
        }[status];
        button.disabled = status === "outgoing" || status === "blocked";
    }

    button.addEventListener("click", () => {
        const status = relationship(player.id);
        if (status === "friend") navigate("chat/conversations/direct/" + player.id);
        else if (status === "incoming") changeRelationship(player.id, "accept");
        else if (status === "none") changeRelationship(player.id, "send");
        update();
    }, { signal });

    update();
}
