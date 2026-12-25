// @vitest-environment jsdom
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import HomePage from "@/app/page";
import { SiteHeader } from "@/components/merit/SiteChrome";
import { LISTINGS } from "@/lib/merit/catalog";

const auth = vi.hoisted(() => ({ signedIn: false }));
vi.mock("@clerk/nextjs", () => ({
  SignedIn: ({ children }: { children: ReactNode }) => auth.signedIn ? children : null,
  SignedOut: ({ children }: { children: ReactNode }) => auth.signedIn ? null : children,
  UserButton: () => null,
}));

afterEach(() => {
  cleanup();
  auth.signedIn = false;
});

it("opens the priority tool with the chosen time and no account or profile in the URL", () => {
  render(<HomePage />);
  const budget = within(screen.getByRole("region", { name: /how much time/i }));
  const choices = budget.getAllByRole("link");
  expect(choices).toHaveLength(3);
  for (const minutes of [30, 60, 120]) {
    const link = budget.getByRole("link", { name: new RegExp(`\\b${minutes} minutes\\b`) });
    expect(link.getAttribute("href")).toBe(`/scholarships/prioritize#minutes=${minutes}`);
  }
  expect(budget.getByText(/no sign-in required/i)).toBeTruthy();
  expect(screen.getByText(/estimated application time/i)).toBeTruthy();
  expect(screen.getByText(/official terms/i)).toBeTruthy();
});

it("keeps direct search, matching and the full catalog in reach", () => {
  render(<HomePage />);
  const search = screen.getByRole("search");
  expect(search.getAttribute("action")).toBe("/scholarships");
  expect(within(search).getByRole("searchbox", { name: "Search scholarships" }).getAttribute("name")).toBe("q");
  expect(screen.getByRole("link", { name: "Find my matches" }).getAttribute("href")).toBe("/scholarships?match=1");
  const choices = within(screen.getByRole("navigation", { name: "Browse by college choice" }));
  expect(choices.getByRole("link", { name: "General scholarships" }).getAttribute("href")).toBe("/scholarships?use=general&need=1");
  expect(choices.getByRole("link", { name: "College-specific awards" }).getAttribute("href")).toBe("/scholarships?use=specific&need=1");
  const label = `Browse all ${LISTINGS.length.toLocaleString("en-US")} listings`;
  expect(screen.getByRole("link", { name: label }).getAttribute("href")).toBe("/scholarships");
  expect(within(screen.getByRole("region", { name: "Featured awards" })).getAllByRole("link")).toHaveLength(3);
});

it.each([false, true])("links to the priority tool in the main navigation when signedIn is %s", (signedIn) => {
  auth.signedIn = signedIn;
  render(<SiteHeader />);
  const main = within(screen.getByRole("navigation", { name: "Main" }));
  expect(main.getByRole("link", { name: "Prioritize" }).getAttribute("href")).toBe("/scholarships/prioritize");
  expect(main.getByRole("link", { name: signedIn ? "My tracker" : "Sign in" })).toBeTruthy();
});

it("keeps the planning tools reachable by keyboard and returns focus on Escape", () => {
  render(<SiteHeader />);
  const button = screen.getByRole("button", { name: "Tools" });
  expect(button.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
  const log = within(panel).getByRole("link", { name: "Time and results" });
  expect(log.getAttribute("href")).toBe("/scholarships/outcomes");
  log.focus();
  fireEvent.keyDown(log, { key: "Escape" });
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(button);
});

it("dismisses the small-screen menu on outside interaction", () => {
  render(<SiteHeader />);
  const button = screen.getByRole("button", { name: "Open menu" });
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
  expect(panel.getAttribute("data-visible")).toBe("true");
  fireEvent.pointerDown(document.body);
  expect(button.getAttribute("aria-expanded")).toBe("false");
});
