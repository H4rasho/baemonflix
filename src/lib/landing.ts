import { ui } from "../i18n";

const slides = document.querySelectorAll<HTMLElement>(".slide");
const steps = document.querySelectorAll<HTMLButtonElement>("[data-step]");
const counter = document.querySelector(".counter strong");
let current = 0;
function show(index: number) {
  current = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => {
    slide.hidden = i !== current;
    steps[i].setAttribute("aria-pressed", String(i === current));
  });
  if (counter) counter.textContent = String(current + 1).padStart(2, "0");
}
steps.forEach((step, i) => step.onclick = () => show(i));
document.getElementById("prev")?.addEventListener("click", () => show(current - 1));
document.getElementById("next")?.addEventListener("click", () => show(current + 1));

const menu = document.getElementById("menu")!;
const nav = document.querySelector("nav")!;
function toggleMenu(open: boolean) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.onclick = () => toggleMenu(!nav.classList.contains("open"));
document.addEventListener("click", e => {
  if (!menu.contains(e.target as Node)) toggleMenu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") toggleMenu(false);
});

const panel = document.querySelector("dialog")!;
const title = document.getElementById("panel-title")!;
const search = panel.querySelector("input")!;
const results = panel.querySelectorAll<HTMLElement>(".card");
const empty = document.getElementById("empty")!;
const panelTitles = { ...ui.categories, search: ui.search, saved: ui.myList, all: ui.allVideos };
let mode: keyof typeof panelTitles = "all";
const saved = new Set<string>();
const storageKey = "baemonflix:saved";
try {
  const ids = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(ids)) ids.forEach(id => saved.add(id));
} catch { /* Browsing without storage still supports an in-memory list. */ }

const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const categoryLabels = Object.entries(ui.categories);
function filter() {
  let count = 0;
  const list = mode === "saved";
  const query = normalize(search.value.trim());
  results.forEach(card => {
    const categories = card.dataset.categories?.split(" ") ?? [];
    const match = list ? saved.has(card.dataset.id!)
      : search.hidden ? categories.includes(mode)
      : normalize(card.textContent ?? "").includes(query) ||
        categoryLabels.some(([id, label]) => categories.includes(id) && normalize(label).includes(query));
    card.hidden = !match;
    if (match) count++;
  });
  empty.textContent = count ? "" : list
    ? ui.emptyList
    : ui.noResults;
}
document.querySelectorAll<HTMLElement>("[data-browse]").forEach(button => {
  button.onclick = () => {
    mode = button.dataset.browse as keyof typeof panelTitles;
    title.textContent = panelTitles[mode];
    search.hidden = mode !== "search" && mode !== "all";
    search.value = "";
    filter();
    panel.showModal();
    if (!search.hidden) search.focus();
  };
});
search.oninput = filter;
document.getElementById("close")!.onclick = () => panel.close();
panel.onclick = e => {
  if (e.target !== panel) return;
  const { left, right, top, bottom } = panel.getBoundingClientRect();
  if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) panel.close();
};

const buttons = document.querySelectorAll<HTMLButtonElement>("[data-save]");
function refresh() {
  buttons.forEach(button => button.setAttribute("aria-pressed", String(saved.has(button.dataset.save!))));
  if (panel.open) filter();
}
buttons.forEach(button => {
  button.onclick = () => {
    const id = button.dataset.save!;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    try { localStorage.setItem(storageKey, JSON.stringify([...saved])); } catch {}
    refresh();
  };
});
refresh();
