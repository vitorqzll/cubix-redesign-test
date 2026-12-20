/* Interações do protótipo, sem chamadas de produção. */
export function mount(root, { signal, navigate }) {
  const dialog = root.querySelector(".profile-recharge-dialog");
  const open = root.querySelector("[data-recharge-open]");
  if (dialog && open) {
    open.addEventListener("click", () => dialog.showModal(), { signal });
    root.querySelector("[data-recharge-cancel]").addEventListener("click", () => dialog.close(), { signal });
    root.querySelector("[data-recharge-confirm]").addEventListener("click", () => {
      dialog.close(); navigate("recharge");
    }, { signal });
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); }, { signal });
  }
  root.querySelector("[data-signout]")?.addEventListener("click", () => navigate("auth"), { signal });
}
