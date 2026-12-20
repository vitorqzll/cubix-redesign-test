// Redimensionamento de painéis internos no desktop.
// Cada painel recebe uma chave própria para guardar suas preferências.
const DESKTOP = "(min-width: 1201px)";
const MIN_WIDTH = 260;
const MAX_WIDTH = 480;
const STEP = 16;

function limitWidth(width) {
    return Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.round(width)));
}

function readPreference(key) {
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        return {
            width: typeof saved?.width === "number" && Number.isFinite(saved.width)
                ? limitWidth(saved.width) : null
        };
    } catch {
        return { width: null };
    }
}

export function mountResizableSidebar({ sidebar, key, signal, onChange }) {
    const layout = sidebar.parentElement;
    const desktop = window.matchMedia(DESKTOP);
    const storageKey = "starblocky:subsidebar:" + key + ":v1";
    const preference = readPreference(storageKey);
    let drag = null;

    layout.classList.add("resizable-sidebar-layout");
    sidebar.classList.add("resizable-sidebar");
    if (!sidebar.id) sidebar.id = "subsidebar-" + key;

    const handle = document.createElement("div");
    handle.className = "resizable-sidebar-handle";
    handle.tabIndex = 0;
    handle.setAttribute("role", "separator");
    handle.setAttribute("aria-label", "Largura da sidebar");
    handle.setAttribute("aria-orientation", "vertical");
    handle.setAttribute("aria-controls", sidebar.id);
    handle.setAttribute("aria-valuemin", String(MIN_WIDTH));
    handle.setAttribute("aria-valuemax", String(MAX_WIDTH));
    handle.title = "Arraste para ajustar a largura";
    sidebar.after(handle);

    function save() {
        try {
            localStorage.setItem(storageKey, JSON.stringify(preference));
        } catch {
            // O painel continua funcionando mesmo sem armazenamento local.
        }
    }

    function updateValue() {
        const width = sidebar.getBoundingClientRect().width;
        if (!desktop.matches || !width) return;
        handle.setAttribute("aria-valuenow", String(limitWidth(width)));
    }

    function applyWidth() {
        if (preference.width === null) {
            layout.style.removeProperty("--subsidebar-width");
            delete layout.dataset.sidebarCustomWidth;
        } else {
            layout.style.setProperty("--subsidebar-width", preference.width + "px");
            layout.dataset.sidebarCustomWidth = "true";
        }
        updateValue();
    }

    function apply() {
        delete layout.dataset.sidebarCollapsed;
        handle.hidden = !desktop.matches;
        applyWidth();
    }

    function finishDrag(event) {
        if (!drag || (event && drag.id !== event.pointerId)) return;
        const pointer = drag.id;
        drag = null;
        delete layout.dataset.sidebarResizing;
        if (handle.hasPointerCapture(pointer)) handle.releasePointerCapture(pointer);
        save();
    }

    handle.addEventListener("pointerdown", event => {
        if (!desktop.matches || event.button !== 0 || !event.isPrimary) return;
        event.preventDefault();
        drag = { id: event.pointerId, x: event.clientX, width: sidebar.getBoundingClientRect().width };
        handle.setPointerCapture(event.pointerId);
        layout.dataset.sidebarResizing = "true";
        handle.focus({ preventScroll: true });
    }, { signal });

    handle.addEventListener("pointermove", event => {
        if (!drag || drag.id !== event.pointerId) return;
        preference.width = limitWidth(drag.width + event.clientX - drag.x);
        applyWidth();
    }, { signal });

    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
        handle.addEventListener(event, finishDrag, { signal });
    }

    // O separador também pode ser ajustado pelo teclado.
    handle.addEventListener("keydown", event => {
        if (!desktop.matches) return;
        const width = sidebar.getBoundingClientRect().width;
        let next;
        switch (event.key) {
            case "ArrowLeft": next = width - STEP; break;
            case "ArrowRight": next = width + STEP; break;
            case "Home": next = MIN_WIDTH; break;
            case "End": next = MAX_WIDTH; break;
            default: return;
        }
        event.preventDefault();
        preference.width = limitWidth(next);
        applyWidth();
        save();
    }, { signal });

    handle.addEventListener("dblclick", () => {
        if (!desktop.matches) return;
        preference.width = null;
        applyWidth();
        save();
    }, { signal });

    desktop.addEventListener("change", () => {
        finishDrag();
        apply();
        onChange();
    }, { signal });

    const observer = new ResizeObserver(updateValue);
    observer.observe(sidebar);

    signal.addEventListener("abort", () => {
        finishDrag();
        observer.disconnect();
        handle.remove();
        layout.classList.remove("resizable-sidebar-layout");
        sidebar.classList.remove("resizable-sidebar");
        layout.style.removeProperty("--subsidebar-width");
        delete layout.dataset.sidebarCollapsed;
        delete layout.dataset.sidebarCustomWidth;
    }, { once: true });

    apply();
}
