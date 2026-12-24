import { ui } from "../i18n";

const batchSize = 12;

export function initCatalog(main: HTMLElement, cards: HTMLElement[], signal: AbortSignal) {
  const form = main.querySelector("form")!;
  const search = form.querySelector<HTMLInputElement>('[type="search"]')!;
  const menus = Array.from(form.querySelectorAll("details"));
  const reset = form.querySelector("button")!;
  const count = main.querySelector('[role="status"]')!;
  const empty = main.querySelector<HTMLElement>(":scope > p")!;
  const more = main.querySelector<HTMLButtonElement>("#load-more")!;
  const grid = main.querySelector<HTMLElement>(".cards")!;
  const url = new URL(location.href);
  search.value = url.searchParams.get("q") ?? "";
  for (const menu of menus) {
    const radios = Array.from(menu.querySelectorAll("input"));
    const selected = radios.find(input => input.value === url.searchParams.get(input.name));
    if (selected) selected.checked = true;
    const summary = menu.querySelector("summary")!;
    const close = () => {
      menu.open = false;
      summary.focus({ preventScroll: true });
    };
    let navigating = false;
    menu.onkeydown = event => {
      navigating = event.key.startsWith("Arrow");
      if (event.key === "Escape" || (event.key === "Enter" && event.target !== summary)) {
        event.preventDefault();
        close();
      }
    };
    menu.addEventListener("focusout", event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget as Node)) menu.open = false;
    });
    menu.onpointerdown = () => navigating = false;
    for (const radio of radios) {
      radio.onclick = () => {
        if (!navigating) close();
      };
    }
  }
  document.addEventListener("pointerdown", event => {
    for (const menu of menus) {
      if (!menu.contains(event.target as Node)) menu.open = false;
    }
  }, { signal });

  const values = () => Object.fromEntries(new FormData(form)) as Record<string, string>;
  const page = Number(url.searchParams.get("page"));
  let limit = Number.isSafeInteger(page) && page > 0 && page <= Math.ceil(cards.length / batchSize)
    ? page * batchSize : batchSize;

  function render() {
    const filters = values();
    const { q, category, year, era, member, sort } = filters;
    for (const menu of menus) {
      const radio = menu.querySelector<HTMLInputElement>("input:checked")!;
      const summary = menu.querySelector("summary")!;
      summary.toggleAttribute("data-active", !!radio.value);
      summary.querySelector("span")!.textContent = radio.value || radio.name === "sort"
        ? radio.labels![0].textContent!.trim()
        : ui.catalog.filters[radio.name as keyof typeof ui.catalog.filters];
    }
    const query = q.trim().toLowerCase();
    const matches = cards.filter(card =>
      (!category || card.dataset.categories?.split(" ").includes(category)) &&
      (!year || card.dataset.year === year) &&
      (!era || card.dataset.era === era) &&
      (!member || card.dataset.member?.split(" ").includes(member)) &&
      (!query || card.querySelector("h3")!.textContent!.toLowerCase().includes(query))
    );
    if (sort === "oldest") matches.reverse();
    grid.replaceChildren(...matches.slice(0, limit));
    count.textContent = ui.catalog.count(matches.length);
    reset.hidden = !Object.values(filters).some(Boolean);
    empty.hidden = matches.length > 0;
    more.hidden = limit >= matches.length;
  }

  function update() {
    for (const [name, value] of Object.entries(values())) {
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    if (limit > batchSize) url.searchParams.set("page", String(limit / batchSize));
    else url.searchParams.delete("page");
    history.replaceState(history.state, "", url);
    render();
  }

  form.onsubmit = event => event.preventDefault();
  form.oninput = () => {
    limit = batchSize;
    update();
  };
  form.onreset = event => {
    event.preventDefault();
    search.value = "";
    menus.forEach(menu => menu.querySelector("input")!.checked = true);
    search.focus();
    limit = batchSize;
    update();
  };
  more.onclick = () => {
    const firstNew = limit;
    limit += batchSize;
    update();
    grid.children[firstNew]?.querySelector("a")?.focus({ preventScroll: true });
  };
  render();
}
