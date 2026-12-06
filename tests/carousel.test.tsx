// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HeroCarousel, type HeroSlide } from "@/components/carousel";

const slides: HeroSlide[] = [
  {
    id: "one",
    image: "/media/gaza/displacement-khan-younis.jpg",
    eyebrow: "Campaigns",
    title: "Winter appeal",
    body: "Shelter kits",
    href: "/en/campaigns/winter",
    cta: "Support",
    alt: "Winter appeal",
  },
  {
    id: "two",
    image: "/media/gaza/food-access-rubble.jpg",
    eyebrow: "Programs",
    title: "Food security",
    body: "Food parcels",
    href: "/en/programs/food",
    cta: "Learn more",
    alt: "Food security",
  },
  {
    id: "three",
    image: null,
    eyebrow: "News",
    title: "Field report",
    body: "From Deir al-Balah",
    href: "/en/news/report",
    cta: "Read",
    alt: "Field report",
  },
];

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

function activeSlide() {
  // The region label is localized, so match on the carousel role instead.
  const region = document.querySelector('[aria-roledescription="carousel"]')!;
  const groups = Array.from(region.querySelectorAll('[aria-roledescription="slide"]'));
  const visible = groups.filter((node) => node.getAttribute("aria-hidden") !== "true");
  expect(visible).toHaveLength(1);
  return visible[0];
}

describe("hero carousel", () => {
  beforeEach(() => {
    setReducedMotion(false);
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders every slide but exposes only one to assistive tech", () => {
    render(<HeroCarousel slides={slides} locale="en" />);
    const region = screen.getByRole("region", { name: /featured/i });
    expect(region.querySelectorAll('[aria-roledescription="slide"]')).toHaveLength(3);
    expect(activeSlide().textContent).toContain("Winter appeal");
  });

  it("moves forward and backward with the controls, wrapping at the ends", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<HeroCarousel slides={slides} locale="en" />);

    await user.click(screen.getByRole("button", { name: "Next slide" }));
    expect(activeSlide().textContent).toContain("Food security");

    await user.click(screen.getByRole("button", { name: "Previous slide" }));
    expect(activeSlide().textContent).toContain("Winter appeal");

    // Wrap backwards from the first slide to the last.
    await user.click(screen.getByRole("button", { name: "Previous slide" }));
    expect(activeSlide().textContent).toContain("Field report");

    // Wrap forwards from the last slide to the first.
    await user.click(screen.getByRole("button", { name: "Next slide" }));
    expect(activeSlide().textContent).toContain("Winter appeal");
  });

  it("jumps to a slide from the tab list", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<HeroCarousel slides={slides} locale="en" />);

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    await user.click(tabs[2]);
    expect(activeSlide().textContent).toContain("Field report");
    expect(tabs[2].getAttribute("aria-selected")).toBe("true");
  });

  it("keeps inactive slides out of the tab order", () => {
    render(<HeroCarousel slides={slides} locale="en" />);
    const links = screen.getAllByRole("link", { hidden: true }).filter((a) => a.getAttribute("href")?.startsWith("/en/"));
    const reachable = links.filter((a) => a.getAttribute("tabindex") !== "-1");
    expect(reachable).toHaveLength(1);
  });

  it("autoplays only until the visitor takes control", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<HeroCarousel slides={slides} locale="en" />);

    expect(activeSlide().textContent).toContain("Winter appeal");
    await vi.advanceTimersByTimeAsync(7000);
    expect(activeSlide().textContent).toContain("Food security");

    await user.click(screen.getByRole("button", { name: "Next slide" }));
    expect(activeSlide().textContent).toContain("Field report");

    // Manual control stops autoplay, so the slide stays put.
    await vi.advanceTimersByTimeAsync(20000);
    expect(activeSlide().textContent).toContain("Field report");
    expect(screen.queryByText("Autoplay")).toBeNull();
  });

  it("does not autoplay when reduced motion is requested", async () => {
    setReducedMotion(true);
    render(<HeroCarousel slides={slides} locale="en" />);

    await vi.advanceTimersByTimeAsync(20000);
    expect(activeSlide().textContent).toContain("Winter appeal");
    expect(screen.queryByText("Autoplay")).toBeNull();
  });

  it("swaps the arrow-key direction for Arabic reading order", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<HeroCarousel slides={slides} locale="ar" />);

    // Arrow keys are handled while focus is inside the carousel — the same path
    // a keyboard visitor takes after tabbing to the next/previous buttons.
    screen.getByRole("button", { name: "الشريحة التالية" }).focus();
    // In RTL the left arrow advances.
    await user.keyboard("{ArrowLeft}");
    expect(activeSlide().textContent).toContain("Food security");
    await user.keyboard("{ArrowRight}");
    expect(activeSlide().textContent).toContain("Winter appeal");
  });
});
