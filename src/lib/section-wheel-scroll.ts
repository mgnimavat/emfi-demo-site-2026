/** One mouse-wheel step → one page section, matching the home WhyFlow snap. */

export const SECTION_WHEEL_COOLDOWN_MS = 860;

export function headerOffset(): number {
  const header = document.querySelector("header");
  if (header) {
    const position = getComputedStyle(header).position;
    if (position === "fixed" || position === "sticky") return header.getBoundingClientRect().height;
  }
  const raw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--home-12-header-h"));
  return Number.isFinite(raw) ? raw : 0;
}

/** Top-level page sections inside main (not nested inside another section). */
export function getMainPageSections(): HTMLElement[] {
  const main = document.querySelector("main");
  if (!main) return [];
  return [...main.querySelectorAll<HTMLElement>("section")].filter(
    (section) => !section.parentElement?.closest("section"),
  );
}

export function isInsideScrollable(target: EventTarget | null, boundary: ParentNode = document.body): boolean {
  if (!(target instanceof Element)) return false;
  let node: Element | null = target;
  while (node && node !== boundary) {
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight + 1) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

export type SectionWheelLock = { coolUntil: number };

export function createSectionWheelHandler(
  getSections: () => HTMLElement[],
  lock: SectionWheelLock,
  options?: { cooldownMs?: number },
) {
  const cooldownMs = options?.cooldownMs ?? SECTION_WHEEL_COOLDOWN_MS;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  return (event: WheelEvent) => {
    if (reduceMotion.matches || event.deltaY === 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const panels = getSections();
    if (panels.length < 2) return;
    if (isInsideScrollable(event.target)) return;

    const header = headerOffset();
    const first = panels[0].getBoundingClientRect();
    const last = panels[panels.length - 1].getBoundingClientRect();
    if (last.bottom <= header + 8 || first.top >= window.innerHeight - 8) return;

    let current = -1;
    for (let i = 0; i < panels.length; i++) {
      if (panels[i].getBoundingClientRect().top <= header + 12) current = i;
    }

    // Only truly multi-viewport sections (research feed, people grids, scrub journeys)
    // scroll natively until an edge. Near-full-viewport bands like "See What Moves
    // Emerging Markets." must still one-step snap to the next section (e.g. office maps).
    if (current >= 0) {
      const panel = panels[current];
      const rect = panel.getBoundingClientRect();
      const tall = rect.height > window.innerHeight + 48;
      const scrub = panel.hasAttribute("data-section-scrub");
      if (tall || scrub) {
        if (event.deltaY > 0 && rect.bottom > window.innerHeight + 8) return;
        if (event.deltaY < 0 && rect.top < header - 8) return;
      }
    }

    const next = current + (event.deltaY > 0 ? 1 : -1);
    if (next < 0 || next >= panels.length) return;

    event.preventDefault();
    if (performance.now() < lock.coolUntil) return;
    lock.coolUntil = performance.now() + cooldownMs;
    const top = panels[next].getBoundingClientRect().top + window.scrollY - header;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  };
}
