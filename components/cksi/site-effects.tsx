"use client";

/* Port of design-review/assets/site.js for the shared shell and pages.
   SiteEffects binds the shell; PageEffects binds page content once it has hydrated. Both re-bind on every
   route change and tear down listeners, timers and observers.
   Not ported (simulated in the prototype; replaced by real flows): data-local request forms,
   the #giving preview and bank details (DonateForm), demo totals / status switcher, the #retry redirect and contact-form prefill. */
import { useEffect } from "react";
import { usePathname } from "next/navigation";

type Ctx = { root: HTMLElement; signal: AbortSignal; cleanups: Array<() => void> };

const q = <T extends Element = HTMLElement>(scope: ParentNode, selector: string) => scope.querySelector<T>(selector);
const qa = <T extends Element = HTMLElement>(scope: ParentNode, selector: string) => Array.from(scope.querySelectorAll<T>(selector));
const asElement = (target: EventTarget | null) => (target instanceof Element ? target : null);

function setupNavigation({ root, signal, cleanups }: Ctx) {
  const nav = q(root, "#navigation");
  const menu = q(root, ".menu");
  if (!nav || !menu) return;
  const sections = qa<HTMLDetailsElement>(nav, "details");
  const mobile = window.matchMedia("(max-width:1000px)");
  let hoverTimer: number | undefined;
  let preview: HTMLDetailsElement | null = null;
  const active = () => sections.find((item) => item.open);
  const showSection = (next: HTMLDetailsElement | null) => {
    window.clearTimeout(hoverTimer);
    for (const item of sections) item.open = item === next;
    preview = null;
  };
  const toggleMenu = (open: boolean) => {
    showSection(null);
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) q(nav, "summary")?.focus({ preventScroll: true });
  };

  menu.addEventListener("click", () => toggleMenu(!nav.classList.contains("open")), { signal });
  mobile.addEventListener("change", () => toggleMenu(false), { signal });
  for (const section of sections) {
    const trigger = q(section, "summary");
    if (!trigger) continue;
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      const opening = preview === section || !section.open;
      showSection(opening ? section : null);
      if (opening && mobile.matches) nav.scrollTop = section.offsetTop - 6;
    }, { signal });
    trigger.addEventListener("pointerenter", (event) => {
      window.clearTimeout(hoverTimer);
      if (mobile.matches || event.pointerType !== "mouse" || section.open) return;
      hoverTimer = window.setTimeout(() => {
        if (nav.querySelector(".pop :focus-visible")) return;
        showSection(section);
        preview = section;
      }, 145);
    }, { signal });
    trigger.addEventListener("pointerleave", () => window.clearTimeout(hoverTimer), { signal });
    section.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const links = qa<HTMLAnchorElement>(section, "a");
      event.preventDefault();
      showSection(section);
      const step = event.key === "ArrowDown" ? 1 : -1;
      const i = links.indexOf(event.target as HTMLAnchorElement);
      links[i < 0 ? (step > 0 ? 0 : links.length - 1) : (i + step + links.length) % links.length]?.focus();
    }, { signal });
  }
  nav.addEventListener("pointerleave", (event) => {
    window.clearTimeout(hoverTimer);
    if (!mobile.matches && event.pointerType === "mouse" && preview) hoverTimer = window.setTimeout(() => showSection(null), 225);
  }, { signal });
  nav.addEventListener("pointerenter", () => window.clearTimeout(hoverTimer), { signal });
  nav.addEventListener("pointerover", (event) => {
    const target = asElement(event.target);
    if (target?.closest(".pop")) window.clearTimeout(hoverTimer);
    if (target?.closest(".navlink") && preview) showSection(null);
  }, { signal });
  document.addEventListener("focusin", (event) => {
    const target = asElement(event.target);
    if (!target) return;
    if (!nav.contains(target) && !menu.contains(target)) toggleMenu(false);
    else {
      const open = active();
      if (open && !open.contains(target) && target.matches(":focus-visible")) showSection(null);
    }
    if (target.closest(".pop")) preview = null;
  }, { signal });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    window.clearTimeout(hoverTimer);
    const section = active();
    if (section) {
      const restore = section.contains(document.activeElement);
      showSection(null);
      if (restore) q(section, "summary")?.focus();
    } else if (nav.classList.contains("open")) {
      toggleMenu(false);
      menu.focus();
    }
  }, { signal });
  document.addEventListener("click", (event) => {
    const target = asElement(event.target);
    if (target?.closest("nav a") || !target?.closest("nav,.menu")) toggleMenu(false);
  }, { signal });
  cleanups.push(() => {
    window.clearTimeout(hoverTimer);
    if (nav.classList.contains("open") || active()) toggleMenu(false);
  });
}

// data-page -> zero-based index of the header section shown as selected; unlisted pages select nothing.
const NAV_SECTION: Partial<Record<string, number>> = {
  programs: 0, families: 0, testing: 0, counselling: 0, faq: 0,
  lasu: 1, iwaya: 1, campus: 1, unilag: 1, quiz: 1, work: 1, gallery: 1, igando: 1, places: 1, walk: 1, yaba: 1,
  press: 2, about: 2, leadership: 2,
  volunteer: 3, "donate-success": 3, partnerships: 3, "donate-demo": 3, donate: 3,
};

function markSelectedSection({ root, cleanups }: Ctx) {
  const summaries = qa(root, "#navigation details").map((section) => q(section, "summary"));
  const sync = () => {
    const selected = NAV_SECTION[root.dataset.page ?? ""];
    summaries.forEach((summary, i) => summary?.classList.toggle("selected", i === selected));
  };
  // data-page may update after the pathname does on client navigations.
  const observer = new MutationObserver(sync);
  observer.observe(root, { attributes: true, attributeFilter: ["data-page"] });
  sync();
  cleanups.push(() => {
    observer.disconnect();
    for (const summary of summaries) summary?.classList.remove("selected");
  });
}

function markCurrentLinks({ root, cleanups }: Ctx, inPage: boolean) {
  const marked: HTMLAnchorElement[] = [];
  for (const a of qa<HTMLAnchorElement>(root, "nav a, footer a")) {
    // The shell must not touch links in <main>, which may not have hydrated yet.
    if (Boolean(a.closest("main")) !== inPage) continue;
    if (a.pathname === window.location.pathname && !a.hash && !a.hasAttribute("aria-current")) {
      a.setAttribute("aria-current", "page");
      marked.push(a);
    }
  }
  cleanups.push(() => {
    for (const a of marked) a.removeAttribute("aria-current");
  });
}

function setupFaqSearch({ root, signal }: Ctx) {
  const search = q<HTMLInputElement>(root, "#search");
  if (search) {
    search.addEventListener("input", () => {
      const term = search.value.toLowerCase().trim();
      const matches = qa<HTMLDetailsElement>(root, ".topic details").filter((item) => {
        item.hidden = !(item.textContent ?? "").toLowerCase().includes(term);
        return !item.hidden;
      });
      for (const section of qa(root, ".topic")) section.hidden = !section.querySelector("details:not([hidden])");
      const none = q(root, ".no-results");
      if (none) none.hidden = matches.length > 0;
      const anchors = q(root, ".anchors");
      if (anchors) anchors.hidden = Boolean(term);
      if (term && matches.length === 1) matches[0].open = true;
    }, { signal });
  }
  for (const button of qa(root, "[data-term]")) {
    button.addEventListener("click", () => {
      if (!search) return;
      search.value = button.dataset.term ?? "";
      search.dispatchEvent(new Event("input"));
      search.focus();
    }, { signal });
  }
}

function copyImage(target: HTMLImageElement, source: HTMLImageElement) {
  // Same result as the prototype's replaceWith(clone) without detaching a React-owned node.
  for (const { name } of Array.from(target.attributes)) target.removeAttribute(name);
  for (const { name, value } of Array.from(source.attributes)) target.setAttribute(name, value);
}

function setupWorktable({ root, signal }: Ctx) {
  const items = qa<HTMLDetailsElement>(root, ".worktable details");
  for (const item of items) {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      for (const other of items) if (other !== item) other.open = false;
      const target = q<HTMLImageElement>(root, "#work-photo img");
      const source = q<HTMLImageElement>(item, "img");
      if (target && source) copyImage(target, source);
      const caption = q(root, "#work-photo figcaption");
      if (caption) caption.textContent = item.dataset.caption ?? "";
    }, { signal });
    q(item, "summary")?.addEventListener("click", (event) => {
      if (item.open) event.preventDefault();
    }, { signal });
  }
}

function setupViewer({ root, signal, cleanups }: Ctx) {
  const viewer = q<HTMLDialogElement>(root, ".viewer");
  const photos = qa<HTMLImageElement>(root, ".shot img");
  if (!viewer || !photos.length) return;
  const view = q<HTMLImageElement>(root, "#view");
  const caption = q(root, "#caption");
  const count = q(root, "#count");
  let i = 0;
  const show = (to: number) => {
    i = (to + photos.length) % photos.length;
    const photo = photos[i];
    if (view) {
      view.src = photo.dataset.full || photo.src;
      view.alt = photo.alt;
    }
    if (caption) caption.textContent = photo.alt;
    for (const thumb of qa(root, ".filmstrip button")) thumb.setAttribute("aria-pressed", String(Number(thumb.dataset.position) === i));
    if (count) count.textContent = i + 1 + " / " + photos.length;
  };
  const open = (to: number) => {
    show(to);
    if (!viewer.open) viewer.showModal();
  };
  qa(root, ".shot").forEach((button, n) => button.addEventListener("click", () => open(n), { signal }));
  q(root, ".open-viewer")?.addEventListener("click", () => open(0), { signal });
  for (const thumb of qa(root, ".filmstrip button")) thumb.addEventListener("click", () => show(Number(thumb.dataset.position)), { signal });
  q(root, "#close")?.addEventListener("click", () => viewer.close(), { signal });
  for (const arrow of qa(root, "[data-move]")) arrow.addEventListener("click", () => show(i + Number(arrow.dataset.move)), { signal });
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") show(i + 1);
    if (event.key === "ArrowLeft") show(i - 1);
  }, { signal });
  let point: Touch | null = null;
  viewer.addEventListener("touchstart", (event) => {
    point = asElement(event.target)?.closest(".frame") && event.touches.length === 1 ? event.touches[0] : null;
  }, { signal, passive: true });
  viewer.addEventListener("touchend", (event) => {
    if (!point) return;
    const end = event.changedTouches[0];
    const delta = end.clientX - point.clientX;
    const vertical = end.clientY - point.clientY;
    point = null;
    if (Math.abs(delta) > 60 && Math.abs(delta) > Math.abs(vertical)) show(i - Math.sign(delta));
  }, { signal });
  cleanups.push(() => {
    if (viewer.open) viewer.close();
  });
}

function setupScenes({ root, signal }: Ctx) {
  const choices = qa(root, "[data-scene]");
  for (const choice of choices) {
    choice.addEventListener("click", () => {
      for (const button of choices) {
        button.setAttribute("aria-pressed", String(choice === button));
        const panel = document.getElementById(button.getAttribute("aria-controls") ?? "");
        if (panel) panel.hidden = button !== choice;
      }
    }, { signal });
  }
}

function setupPrompts({ root, signal }: Ctx) {
  const prompts = q(root, ".prompts");
  if (!prompts) return;
  const prepare = () => {
    const selected = qa<HTMLInputElement>(root, ".prompts input:checked").map((input) => input.value);
    const action = q<HTMLAnchorElement>(root, ".collect");
    if (action) {
      const dest = new URL(action.href);
      if (selected.length) dest.searchParams.set("q", selected.join(""));
      else dest.searchParams.delete("q");
      dest.hash = selected.length ? "form" : "";
      action.href = dest.href;
    }
    const label = q(root, ".collect span");
    if (label) label.textContent = selected.length ? "Use in contact form" : "Open contact form";
    const tally = q(root, ".tally");
    if (tally) tally.textContent = selected.length ? selected.length + " question" + (selected.length === 1 ? "" : "s") + " selected" : "No questions selected";
  };
  prompts.addEventListener("change", prepare, { signal });
  window.addEventListener("pageshow", prepare, { signal });
  prepare();
}

function setupPortrait({ root, signal, cleanups }: Ctx) {
  const portrait = q(root, ".portrait");
  if (!portrait) return;
  const slides = qa<HTMLImageElement>(portrait, ".crop img");
  const caption = document.getElementById("album");
  const art = portrait.closest("figure");
  const toggle = art?.querySelector<HTMLElement>("[data-cycle]");
  const surface = q(portrait, ".crop");
  if (!slides.length || !caption || !art || !toggle || !surface) return;
  const label = caption.querySelector("span");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;
  let origin: Touch | null = null;
  let timer: number | undefined;
  let playing = !reduce.matches;
  let inView = true;
  let hovered = false;
  const schedule = () => {
    window.clearTimeout(timer);
    label?.setAttribute("aria-live", playing ? "off" : "polite");
    toggle.setAttribute("aria-label", playing ? "Pause slideshow" : "Play slideshow");
    toggle.title = toggle.getAttribute("aria-label") ?? "";
    toggle.dataset.cycle = playing ? "on" : "off";
    if (playing && inView && !document.hidden && !hovered && !origin) timer = window.setTimeout(() => advance(1, true), 6000);
  };
  const advance = (by: number, automatic = false) => {
    if (!automatic) playing = false;
    current = (current + by + slides.length) % slides.length;
    const next = slides[current];
    slides.forEach((slide, i) => {
      slide.classList.toggle("active", current === i);
      slide.setAttribute("aria-hidden", String(current !== i));
    });
    caption.setAttribute("href", next.dataset.route ?? "");
    if (label) label.textContent = next.dataset.caption ?? "";
    schedule();
  };
  toggle.addEventListener("click", () => {
    playing = !playing;
    hovered = false;
    schedule();
  }, { signal });
  for (const button of qa(art, "[data-step]")) button.addEventListener("click", () => advance(Number(button.dataset.step)), { signal });
  art.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    advance(event.key === "ArrowLeft" ? -1 : 1);
  }, { signal });
  art.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") {
      hovered = true;
      schedule();
    }
  }, { signal });
  art.addEventListener("pointerleave", () => {
    hovered = false;
    schedule();
  }, { signal });
  art.addEventListener("focusin", (event) => {
    if (event.target !== toggle) {
      playing = false;
      schedule();
    }
  }, { signal });
  art.addEventListener("focusout", () => schedule(), { signal });
  surface.addEventListener("touchstart", (event) => {
    origin = event.touches.length === 1 ? event.touches[0] : null;
    schedule();
  }, { signal, passive: true });
  surface.addEventListener("touchcancel", () => {
    origin = null;
    schedule();
  }, { signal, passive: true });
  surface.addEventListener("touchend", (event) => {
    if (!origin) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - origin.clientX;
    const dy = end.clientY - origin.clientY;
    origin = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(-Math.sign(dx));
    else schedule();
  }, { signal, passive: true });
  document.addEventListener("visibilitychange", schedule, { signal });
  reduce.addEventListener("change", (event) => {
    if (event.matches) {
      playing = false;
      schedule();
    }
  }, { signal });
  let observer: IntersectionObserver | undefined;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    });
    observer.observe(surface);
  }
  schedule();
  cleanups.push(() => {
    window.clearTimeout(timer);
    observer?.disconnect();
  });
}

function setupJournal({ root, signal, cleanups }: Ctx) {
  const journal = q(root, ".journal");
  if (!journal) return;
  const strip = q(journal, ".filmstrip");
  const panel = q<HTMLDialogElement>(journal, ".viewer");
  const mode = q(journal, ".grid-toggle");
  if (mode) {
    mode.addEventListener("click", () => {
      const grid = journal.classList.toggle("compact-view");
      mode.setAttribute("aria-pressed", String(grid));
      const label = mode.querySelector("span");
      if (label) label.textContent = grid ? "Read photo story" : "Show photo grid";
    }, { signal });
  }
  if (strip && panel) {
    const reveal = () => {
      const current = strip.querySelector<HTMLElement>("[aria-pressed=true]");
      if (current && panel.open) strip.scrollLeft = current.offsetLeft + current.clientWidth / 2 - strip.clientWidth / 2;
    };
    const pressed = new MutationObserver(reveal);
    pressed.observe(strip, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
    const opened = new MutationObserver(() => {
      if (!panel.open) return;
      journal.querySelectorAll("video").forEach((video) => video.pause());
      reveal();
    });
    opened.observe(panel, { attributes: true, attributeFilter: ["open"] });
    cleanups.push(() => {
      pressed.disconnect();
      opened.disconnect();
    });
  }
  q(journal, ".open-viewer")?.setAttribute("aria-haspopup", "dialog");
}

function muteDesignVideos({ root }: Ctx) {
  // React does not serialise the muted attribute; every prototype film is silent.
  for (const video of qa<HTMLVideoElement>(root, "video:not([data-cksi-sound])")) {
    video.defaultMuted = true;
    video.muted = true;
  }
}

type Setup = (ctx: Ctx) => void;

const SHELL_SETUPS: Setup[] = [setupNavigation, markSelectedSection, (ctx) => markCurrentLinks(ctx, false)];
const PAGE_SETUPS: Setup[] = [(ctx) => markCurrentLinks(ctx, true), setupFaqSearch, setupWorktable, setupViewer, setupScenes,
  setupPrompts, setupPortrait, setupJournal, muteDesignVideos];

function useSetups(setups: Setup[]) {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".cksi-site");
    if (!root) return;
    const controller = new AbortController();
    const ctx: Ctx = { root, signal: controller.signal, cleanups: [] };
    for (const setup of setups) {
      try {
        setup(ctx);
      } catch (error) {
        console.error("[cksi] interaction setup failed", error);
      }
    }
    return () => {
      controller.abort();
      for (const cleanup of ctx.cleanups.splice(0)) cleanup();
    };
  }, [pathname, setups]);
}

/** Header and footer behaviour. Render once in MainLayout; never touches page content. */
export function SiteEffects() {
  useSetups(SHELL_SETUPS);
  return null;
}

/** Page behaviour. Render exactly once as the last child of the page's own content, inside the same Suspense
    boundary: its effect then runs only after that content has hydrated or mounted, and cleans up when it leaves. */
export function PageEffects() {
  useSetups(PAGE_SETUPS);
  return null;
}
