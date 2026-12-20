// Comportamento dos seis layouts de evento.
// Os dados e recompensas são fictícios. O estado real deverá vir do servidor.
const find = (root, selector) => root.querySelector(selector);
const number = value => value.toLocaleString("pt-BR");
const localImage = value => typeof value === "string" && /^\.\/assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(png|webp|jpg|jpeg)$/i.test(value);

function checkIcon(alt = "Resgatado") {
    const image = document.createElement("img");
    image.className = "event-check";
    image.src = "./assets/icons/event-check.svg";
    image.alt = alt;
    return image;
}

function rewardStatus(root, selector, status) {
    const element = find(root, selector);
    if (status === "claimed") element.replaceChildren(checkIcon());
    else if (status === "available") element.textContent = "Disponível";
    else {
        const label = document.createElement("span");
        label.className = "sr-only";
        label.textContent = "Bloqueado";
        element.replaceChildren(label);
    }
}

function text(root, selector, value) {
    find(root, selector).textContent = value;
}

function button(root, selector, title, disabled = false, value) {
    const element = find(root, selector);
    if (title.includes("✓")) element.replaceChildren(checkIcon(""), title.replace(" ✓", ""));
    else element.textContent = title;
    element.disabled = disabled;
    if (value !== undefined) element.dataset.value = value;
}

function progress(root, selector, current, total) {
    const element = find(root, selector);
    element.max = total;
    element.value = current;
}

function art(root, selector, reward) {
    const element = find(root, selector);
    element.replaceChildren();

    // Sem desenhos provisórios: mantenha o espaço preparado para o PNG real.
    if (!localImage(reward.image)) return;

    const image = document.createElement("img");
    image.alt = "";
    image.addEventListener("error", () => image.remove(), { once: true });
    image.src = reward.image;
    element.append(image);
}

function collection(root, selector, entryClass, templateSelector, values, fill) {
    const grid = find(root, selector);
    const template = find(grid, templateSelector);
    grid.querySelectorAll(":scope > ." + entryClass).forEach(element => element.remove());

    values.forEach((value, index) => {
        const entry = template.content.cloneNode(true);
        fill(entry, value, index);
        grid.append(entry);
    });
}

function renderWheel(root, item, state, spinning) {
    const featured = item.rewards.find(reward => reward.id === item.featured) || item.rewards[0];
    art(root, "[data-featured-art]", featured);
    text(root, "[data-featured-title]", featured.name);

    // 12 casas ao redor da área central. Ordem usada pela animação.
    const positions = [
        [1, 1], [2, 1], [3, 1], [4, 1],
        [4, 2], [4, 3], [4, 4], [3, 4],
        [2, 4], [1, 4], [1, 3], [1, 2]
    ];
    collection(root, "[data-wheel]", "wheel-item", "[data-wheel-item]", item.rewards, (entry, reward, index) => {
        const tile = find(entry, ".wheel-item");
        const [column, row] = positions[index];
        tile.style.gridColumn = column;
        tile.style.gridRow = row;
        tile.dataset.rewardIndex = index;
        tile.classList.toggle("selected", !spinning && state.reward === index);
        art(entry, "[data-art]", reward);
        text(entry, "[data-reward-name]", reward.name);
    });

    text(root, "[data-spin-count]", state.reward === null ? "1/1 giro" : "0/1 giro");
    button(root, '[data-event-action="spin"]', spinning ? "Girando..." : state.reward === null ? "Girar" : "Concluído ✓", spinning || state.reward !== null);
    find(root, "[data-skip-animation]").disabled = spinning;
    text(root, "[data-wheel-result]", spinning ? "Girando..." :
        state.reward === null ? "" : "Recebido: " + item.rewards[state.reward].name);
}

function renderMissions(root, item, state, selected) {
    const mission = item.missions.find(entry => entry.id === selected) || item.missions[0];

    text(root, "[data-mission-count]", state.claimed.size + "/" + item.missions.length + " etapas");
    progress(root, "[data-mission-overall]", state.claimed.size, item.missions.length);
    collection(root, "[data-missions]", "mission-node", "[data-mission-template]", item.missions, (entry, reward, index) => {
        const node = find(entry, ".mission-node");
        node.dataset.value = reward.id;
        node.setAttribute("aria-pressed", String(mission.id === reward.id));
        const done = state.claimed.has(reward.id);
        node.classList.toggle("done", done);
        find(entry, "[data-node-content]").replaceChildren(done ? checkIcon() : String(index + 1));
        text(entry, "[data-mission-name]", reward.name);
    });

    text(root, "[data-task-title]", mission.name);
    text(root, "[data-task-description]", mission.title);
    text(root, "[data-task-progress]", mission.progress + "/" + mission.total);
    progress(root, "[data-task-bar]", mission.progress, mission.total);
    art(root, "[data-mission-art]", mission);
    text(root, "[data-mission-reward]", mission.reward);

    const claimed = state.claimed.has(mission.id);
    const complete = mission.progress >= mission.total;
    button(root, '[data-event-action="claim-mission"]', claimed ? "Resgatado ✓" : complete ? "Resgatar" : "Em andamento", claimed || !complete, mission.id);
}

function renderDaily(root, item, state) {
    const final = item.rewards.at(-1);
    const last = item.rewards.length - 1;

    function status(index) {
        return index < state.days ? "claimed" : index === state.days && !state.daily ? "available" : "locked";
    }

    text(root, "[data-daily-count]", state.days + "/" + item.rewards.length + " dias");
    progress(root, "[data-daily-bar]", state.days, item.rewards.length);
    collection(root, "[data-days]", "reward-card", "[data-day-template]", item.rewards.slice(0, -1), (entry, reward, index) => {
        const card = find(entry, ".reward-card");
        card.classList.toggle("claimed", index < state.days);
        card.classList.toggle("available", index === state.days && !state.daily);
        card.classList.toggle("locked", index >= state.days && (index !== state.days || state.daily));
        text(entry, "[data-day-number]", "Dia " + (index + 1));
        text(entry, "[data-reward-name]", reward.name);
        rewardStatus(entry, "[data-day-status]", status(index));
        art(entry, "[data-art]", reward);
    });
    const card = find(root, "[data-final-day]");
    card.classList.toggle("claimed", state.days > last);
    card.classList.toggle("locked", state.days < last || (state.days === last && state.daily));
    card.classList.toggle("available", state.days === last && !state.daily);
    art(root, "[data-final-art]", final);
    text(root, "[data-final-label]", "Dia " + item.rewards.length);
    text(root, "[data-final-reward]", final.name);
    rewardStatus(root, "[data-final-status]", status(last));
    button(root, '[data-event-action="claim-daily"]', state.daily || state.days === item.rewards.length ? "Resgatado ✓" : "Resgatar", state.daily || state.days === item.rewards.length);
}

function renderExchange(root, item, state) {
    text(root, "[data-fragments]", number(state.fragments));
    collection(root, "[data-shop]", "shop-item", "[data-shop-template]", item.rewards, (entry, reward) => {
        art(entry, "[data-art]", reward);
        text(entry, "[data-reward-name]", reward.name);
        const exchanged = state.exchanged.has(reward.id);
        button(entry, "[data-event-action]", exchanged ? "Trocado ✓" : "Trocar · " + reward.cost, exchanged || state.fragments < reward.cost, reward.id);
    });
}

function renderCommunity(root, item, state) {
    text(root, "[data-community-score]", number(state.progress));
    text(root, "[data-community-goal]", "/ " + number(item.goal) + " pontos");
    text(root, "[data-community-percent]", Math.floor(state.progress / item.goal * 100) + "%");
    text(root, "[data-community-personal]", number(state.personal) + " pontos");
    progress(root, "[data-community-bar]", state.progress, item.goal);
    button(root, '[data-event-action="contribute"]', state.progress >= item.goal ? "Meta concluída" : "Simular +" + item.contribution, state.progress >= item.goal);

    collection(root, "[data-milestones]", "reward-card", "[data-milestone-template]", item.rewards, (entry, reward) => {
        const reached = state.progress >= reward.points;
        const claimed = state.claimed.has(reward.id);
        const card = find(entry, ".reward-card");
        card.classList.toggle("locked", !reached);
        card.classList.toggle("available", reached && !claimed);
        card.classList.toggle("claimed", claimed);
        text(entry, "[data-milestone-points]", number(reward.points) + " pontos");
        text(entry, "[data-reward-name]", reward.name);
        art(entry, "[data-art]", reward);
        button(entry, "[data-event-action]", claimed ? "Resgatado ✓" : reached ? "Resgatar" : "Bloqueado", claimed || !reached, reward.id);
    });
}

function renderJourney(root, item, state, selected) {
    const reward = item.rewards.find(entry => entry.id === selected) || item.rewards[0];
    text(root, "[data-journey-level]", "Nível " + item.level);
    text(root, "[data-journey-xp]", number(item.xp) + " / " + number(item.nextXp) + " XP");
    progress(root, "[data-journey-bar]", item.xp, item.nextXp);

    collection(root, "[data-journey]", "journey-stage", "[data-journey-template]", item.rewards, (entry, step) => {
        const stage = find(entry, ".journey-stage");
        const card = find(entry, ".reward-card");
        const reached = item.level >= step.level;
        stage.classList.toggle("reached", reached);
        stage.classList.toggle("current", item.level === step.level);
        card.classList.toggle("locked", !reached);
        card.classList.toggle("available", step.id === reward.id);
        card.setAttribute("aria-pressed", String(step.id === reward.id));
        card.dataset.value = step.id;
        text(entry, "[data-level]", step.level);
        text(entry, "[data-reward-name]", step.name);
        card.classList.toggle("claimed", state.claimed.has(step.id));
        rewardStatus(entry, "[data-journey-status]", state.claimed.has(step.id) ? "claimed" : reached ? "available" : "locked");
        art(entry, "[data-art]", step);
    });

    const claimed = state.claimed.has(reward.id);
    const available = item.level >= reward.level;
    button(root, '[data-event-action="claim-journey"]', claimed ? "Resgatado ✓" : available ? "Resgatar nível " + reward.level : "Bloqueado", claimed || !available, reward.id);
}

function setupScene(root, item, signal) {
    text(root, "[data-event-time]", item.time === "Permanente" ? "" : item.time);
    find(root, "[data-event-wallet]").hidden = item.eventType !== "exchange";

    // Arte de fundo opcional, independente da imagem usada na lista de eventos.
    const background = find(root, "[data-event-background]");
    if (localImage(item.background)) {
        background.addEventListener("load", () => {
            background.hidden = false;
            root.classList.add("has-background");
            root.dataset.backgroundTheme = item.backgroundTheme === "dark" ? "dark" : "light";
        }, { once: true, signal });
        background.addEventListener("error", () => {
            background.hidden = true;
            root.classList.remove("has-background");
            delete root.dataset.backgroundTheme;
        }, { once: true, signal });
        background.src = item.background;
    }

    const dialog = find(root, "#event-info-dialog");
    text(dialog, "[data-info-title]", item.title);
    text(dialog, "[data-info-description]", item.summary);
    const rules = find(dialog, "[data-info-rules]");
    for (const rule of item.body || []) {
        const li = document.createElement("li");
        li.textContent = rule;
        rules.append(li);
    }
    find(root, "[data-event-info]").addEventListener("click", () => {
        if (!dialog.open) dialog.showModal();
    }, { signal });
    find(dialog, "[data-close-info]").addEventListener("click", () => dialog.close(), { signal });
    dialog.addEventListener("click", event => {
        const rect = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
    }, { signal });
    return dialog;
}

export function mountActivity(root, item, demo, signal) {
    const state = demo.eventState(item);
    let selectedMission = item.missions?.find(mission => mission.progress >= mission.total && !state.claimed.has(mission.id))?.id;
    let selectedJourney = item.rewards?.find(reward => reward.level === item.level)?.id;
    let spinning = false;
    let timer;

    root.querySelectorAll("[data-event-type]").forEach(panel => {
        panel.hidden = panel.dataset.eventType !== item.eventType;
    });
    const dialog = setupScene(root, item, signal);

    function render() {
        if (item.eventType === "wheel") renderWheel(root, item, state, spinning);
        if (item.eventType === "missions") renderMissions(root, item, state, selectedMission);
        if (item.eventType === "daily") renderDaily(root, item, state);
        if (item.eventType === "exchange") renderExchange(root, item, state);
        if (item.eventType === "community") renderCommunity(root, item, state);
        if (item.eventType === "journey") renderJourney(root, item, state, selectedJourney);
    }

    function animateWheel() {
        const skip = find(root, "[data-skip-animation]").checked;
        if (skip || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            render();
            return;
        }

        spinning = true;
        render();
        const count = item.rewards.length;
        const total = count * 2 + state.reward;
        let step = 0;

        function advance() {
            if (signal?.aborted) return;
            root.querySelectorAll("[data-reward-index]").forEach(tile => {
                tile.classList.toggle("selected", Number(tile.dataset.rewardIndex) === step % count);
            });
            if (step === total) {
                spinning = false;
                render();
                return;
            }
            step += 1;
            timer = setTimeout(advance, 55 + Math.max(0, step - total + 7) * 30);
        }
        advance();
    }

    render();
    root.addEventListener("click", event => {
        const control = event.target.closest("[data-event-action]");
        if (!control || control.disabled || spinning) return;
        const action = control.dataset.eventAction;
        const value = control.dataset.value;
        if (action === "select-mission") {
            selectedMission = value;
            render();
            [...root.querySelectorAll('[data-event-action="select-mission"]')].find(node => node.dataset.value === value)?.focus();
        } else if (action === "select-journey") {
            selectedJourney = value;
            render();
            [...root.querySelectorAll('[data-event-action="select-journey"]')].find(node => node.dataset.value === value)?.focus();
        } else if (demo.eventAction(item, action, value)) {
            if (action === "spin") animateWheel();
            else render();
        }
    }, { signal });

    // Ao sair da página, o resultado permanece no estado de demonstração,
    // mas a animação não continua manipulando os elementos desmontados.
    function cleanup() {
        clearTimeout(timer);
        if (dialog.open) dialog.close();
    }
    signal?.addEventListener("abort", cleanup, { once: true });
    return cleanup;
}
