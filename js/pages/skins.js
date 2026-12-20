/* O catálogo continua demonstrativo. Não há chamadas à API. */
export function mount(root, { signal }) {
  const catalog = root.querySelector(".skin-catalog");
  const tabs = catalog.querySelector(".skin-tabs");
  const slot = document.querySelector("[data-skin-tabs-slot]");
  const search = document.querySelector("[data-header-search]");
  const filter = root.querySelector(".skin-filter-menu");
  const empty = root.querySelector("[data-skin-empty]");
  const items = [...root.querySelectorAll(".skin-item")];
  const tablet = window.matchMedia("(max-width: 1200px)");

  // Movemos os mesmos radios: assim a seleção é preservada ao redimensionar.
  function moveTabs() {
    if (tablet.matches) slot.append(tabs);
    else catalog.prepend(tabs);
  }

  function filterItems() {
    const query = search.value.trim().toLocaleLowerCase("pt-BR");
    const ownership = filter.querySelector("input:checked").value;

    items.forEach(item => {
      const name = item.querySelector("strong").textContent.toLocaleLowerCase("pt-BR");
      const owned = item.hasAttribute("data-owned");
      item.hidden = !name.includes(query) ||
        (ownership === "owned" && !owned) ||
        (ownership === "unowned" && owned);
    });

    // As categorias e lojas continuam filtradas pelo CSS.
    empty.hidden = items.some(item => getComputedStyle(item).display !== "none");
  }

  function closeFilter(event) {
    if (filter.open && !filter.contains(event.target)) filter.open = false;
  }

  moveTabs();
  filterItems();
  tablet.addEventListener("change", moveTabs, { signal });
  search.addEventListener("input", filterItems, { signal });
  root.addEventListener("change", filterItems, { signal });
  tabs.addEventListener("change", filterItems, { signal });
  document.addEventListener("click", closeFilter, { signal });
  filter.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      filter.open = false;
      filter.querySelector("summary").focus();
    }
  }, { signal });

  return () => {
    // A header é permanente, portanto retiramos os radios da página antiga.
    tabs.remove();
  };
}
