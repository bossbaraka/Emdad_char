// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { Reveal, ScrollButtons, ScrollProgress } from "@/components/motion";

type IOCallback = (entries: Array<{ isIntersecting: boolean; target: Element }>) => void;

let observers: Array<{ callback: IOCallback; elements: Element[]; disconnected: boolean }> = [];

function installIntersectionObserver() {
  observers = [];
  class MockObserver {
    private entry: { callback: IOCallback; elements: Element[]; disconnected: boolean };
    constructor(callback: IOCallback) {
      this.entry = { callback, elements: [], disconnected: false };
      observers.push(this.entry);
    }
    observe(element: Element) {
      this.entry.elements.push(element);
    }
    disconnect() {
      this.entry.disconnected = true;
    }
    unobserve() {}
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal("IntersectionObserver", MockObserver);
}

function intersect(all = true) {
  for (const observer of observers) {
    observer.callback(observer.elements.map((target) => ({ isIntersecting: all, target })));
  }
}

/** Mount with every element reported as sitting 1200px down the page. */
function withBelowFoldRect(mount: () => void) {
  const proto = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = () =>
    ({ top: 1200, bottom: 1400, height: 200, left: 0, right: 600, width: 600, x: 0, y: 1200, toJSON: () => ({}) }) as DOMRect;
  try {
    mount();
  } finally {
    HTMLElement.prototype.getBoundingClientRect = proto;
  }
}

function setReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduce && query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

describe("scroll reveal", () => {
  beforeEach(() => {
    setReducedMotion(false);
    installIntersectionObserver();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps above-the-fold content visible on first paint", () => {
    // jsdom reports every rect at 0,0 — the same "already on screen" case as a
    // hero section in a real browser.
    render(<Reveal>Hero copy</Reveal>);
    const node = screen.getByText("Hero copy");
    expect(node.className).not.toContain("reveal");
    expect(observers).toHaveLength(0);
  });

  it("arms the hidden state only after hydration for content below the fold", () => {
    withBelowFoldRect(() => render(<Reveal>Programmes</Reveal>));
    expect(screen.getByText("Programmes").className).toContain("reveal");
    expect(observers).toHaveLength(1);
  });

  it("reveals when the observer reports intersection", () => {
    withBelowFoldRect(() => render(<Reveal>Campaigns</Reveal>));
    expect(screen.getByText("Campaigns").className).toContain("reveal");
    expect(screen.getByText("Campaigns").className).not.toContain("is-visible");
    act(() => intersect(true));
    expect(screen.getByText("Campaigns").className).toContain("is-visible");
  });

  it("reveals everything after the failsafe delay even if the observer never fires", () => {
    vi.useFakeTimers();
    try {
      withBelowFoldRect(() => render(<Reveal>Footer note</Reveal>));
      expect(screen.getByText("Footer note").className).not.toContain("is-visible");
      act(() => {
        vi.advanceTimersByTime(2100);
      });
      expect(screen.getByText("Footer note").className).toContain("is-visible");
    } finally {
      vi.useRealTimers();
    }
  });

  it("never hides content when reduced motion is requested", () => {
    setReducedMotion(true);
    render(<Reveal>Impact figures</Reveal>);
    const node = screen.getByText("Impact figures");
    expect(node.className).not.toContain("reveal");
    expect(observers).toHaveLength(0);
  });

  it("applies the stagger delay as a transition delay", () => {
    render(<Reveal delay={180}>Staggered</Reveal>);
    const node = screen.getByText("Staggered");
    expect(node.style.getPropertyValue("transition-delay")).toBe("180ms");
  });
});

describe("scroll progress and controls", () => {
  beforeEach(() => {
    setReducedMotion(false);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("reports reading progress as the document scrolls", async () => {
    const { container } = render(<ScrollProgress />);
    const bar = container.firstElementChild!.firstElementChild as HTMLElement;

    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 3000 });
    Object.defineProperty(document.documentElement, "clientHeight", { configurable: true, value: 1000 });
    Object.defineProperty(document.documentElement, "scrollTop", { configurable: true, value: 1000 });
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });

    await act(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    });
    expect(bar.style.width).toBe("50%");
  });

  it("hides the scroll controls at the top and shows them once scrolled", async () => {
    render(<ScrollButtons labels={{ up: "Back to top", down: "Go to end of page" }} />);
    const wrapper = screen.getByLabelText("Back to top").parentElement as HTMLElement;
    expect(wrapper.className).toContain("opacity-0");

    Object.defineProperty(window, "scrollY", { configurable: true, value: 900 });
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(wrapper.className).toContain("opacity-100");

    // And hides again when the visitor returns to the top.
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(wrapper.className).toContain("opacity-0");
  });

  it("scrolls smoothly to the top and the end", async () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    Object.defineProperty(window, "scrollY", { configurable: true, value: 900 });
    render(<ScrollButtons labels={{ up: "Back to top", down: "Go to end of page" }} />);

    screen.getByLabelText("Back to top").click();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });

    screen.getByLabelText("Go to end of page").click();
    expect(scrollTo).toHaveBeenLastCalledWith({ top: document.documentElement.scrollHeight, behavior: "smooth" });
    vi.unstubAllGlobals();
  });
});
