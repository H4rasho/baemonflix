import { isTransitionBeforePreparationEvent } from "astro:transitions/client";
import { ui } from "../i18n";

const saved = new Set<string>();
const storageKey = "baemonflix:saved";
try {
  const ids = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(ids)) ids.forEach(id => saved.add(id));
} catch { /* Browsing without storage still supports an in-memory list. */ }

document.addEventListener("astro:before-preparation", event => {
  if (!isTransitionBeforePreparationEvent(event)) return;
  const link = event.sourceElement;
  if (!link?.hasAttribute("data-video-link")) return;

  const preview = link.closest(".card, .slide")?.querySelector<HTMLElement>("[data-video-preview]");
  if (!preview) return;

  // A video can appear in the carousel, a shelf and the browse dialog.
  preview.style.viewTransitionName = "video-player";
  event.signal.addEventListener("abort", () => preview.style.removeProperty("view-transition-name"), { once: true });
});

document.addEventListener("astro:page-load", () => {
  const panel = document.querySelector("dialog");
  if (!panel) return;

  const listeners = new AbortController();
  document.addEventListener("astro:before-swap", () => listeners.abort(), { once: true });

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
  const series = document.getElementById("series");
  const trigger = document.getElementById("series-toggle");
  const dropdown = document.getElementById("series-list");
  function toggleSeries(open: boolean) {
    if (!dropdown || !trigger) return;
    dropdown.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  }
  if (series && trigger && dropdown) {
    const desktop = matchMedia("(min-width: 941px) and (hover: hover)");
    series.onpointerenter = event => {
      if (desktop.matches && event.pointerType === "mouse") toggleSeries(true);
    };
    series.onpointerleave = event => {
      if (desktop.matches && event.pointerType === "mouse" && !dropdown.contains(document.activeElement)) toggleSeries(false);
    };
    document.addEventListener("focusin", event => {
      if (!series.contains(event.target as Node)) toggleSeries(false);
    }, { signal: listeners.signal });
    trigger.onclick = event => {
      toggleSeries(dropdown.hidden || (desktop.matches && event.detail > 0));
    };
  }
  function toggleMenu(open: boolean) {
    if (!open) toggleSeries(false);
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
  }
  menu.onclick = () => toggleMenu(!nav.classList.contains("open"));
  document.addEventListener("click", e => {
    if (!menu.contains(e.target as Node) && !trigger?.contains(e.target as Node)) toggleMenu(false);
  }, { signal: listeners.signal });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape" || panel.open) return;
    if (dropdown && !dropdown.hidden) {
      toggleSeries(false);
      trigger?.focus();
    } else {
      toggleMenu(false);
    }
  }, { signal: listeners.signal });

  const title = document.getElementById("panel-title")!;
  const search = panel.querySelector("input")!;
  const grid = panel.querySelector(".cards")!;
  const results = Array.from(grid.querySelectorAll<HTMLElement>(".card"));
  const cardsById = new Map(results.map(card => [card.dataset.id!, card]));
  let episodes: HTMLElement[] = [];
  const empty = document.getElementById("empty")!;
  const panelTitles = { ...ui.categories, series: ui.series, search: ui.search, saved: ui.myList, all: ui.allVideos };
  let mode: keyof typeof panelTitles = "all";

  const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const categoryLabels = Object.entries(ui.categories);
  function filter() {
    let count = 0;
    const list = mode === "saved";
    const query = normalize(search.value.trim());
    results.forEach(card => {
      const categories = card.dataset.categories?.split(" ") ?? [];
      const match = mode === "series" ? episodes.includes(card)
        : list ? saved.has(card.dataset.id!)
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
      if (mode === "series") {
        episodes = button.dataset.episodes!.split(" ").map(id => cardsById.get(id)!);
        grid.prepend(...episodes);
        trigger?.focus();
      } else if (episodes.length) {
        grid.append(...results);
        episodes = [];
      }
      title.textContent = mode === "series" ? button.textContent!.trim() : panelTitles[mode];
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
  const refresh = () => {
    buttons.forEach(button => button.setAttribute("aria-pressed", String(saved.has(button.dataset.save!))));
    if (panel.open) filter();
  };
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
});
