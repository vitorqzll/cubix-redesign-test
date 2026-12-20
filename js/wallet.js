// O saldo de demonstração é compartilhado com as doações de clã.
import { loadState, STORAGE } from "./data/clans.js";
const number = new Intl.NumberFormat("pt-BR");

export function refreshWallets(root = document) {
    const amount = number.format(loadState().cubbies);
    root.querySelectorAll("[data-wallet-balance]").forEach(element => {
        element.textContent = amount;
        element.closest(".sb-wallet,.sb-balance")?.setAttribute("aria-label", amount + " Cubbies" + (element.closest("a")?.classList.contains("sb-header-balance") ? " — recarregar" : ""));
    });
}

if (typeof window !== "undefined") {
    window.addEventListener("storage", event => {
        if (event.key === STORAGE || event.key === null) refreshWallets();
    });
}
