// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EssayEngineClient, type Essay } from "@/components/essay-engine-client";
import NewEssayPage from "@/app/essays/new/page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const sample: Essay = {
  id: 1, title: "Classroom", archetype: "community_service", wordCount: 60,
  prompt: "How have you helped?", content: "Line one.\n\nLine two.", createdAt: "2026-12-02",
};
const essays = [sample, { ...sample, id: 2, title: "Science fair", prompt: "A difficult problem", content: "Another draft." }];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("offers the same new essay route for a first draft and a populated library", () => {
  const { rerender } = render(<EssayEngineClient essays={[]} />);
  expect(screen.getByRole("link").getAttribute("href")).toBe("/essays/new");
  rerender(<EssayEngineClient essays={essays} />);
  expect(screen.getByRole("link").getAttribute("href")).toBe("/essays/new");
});

it("searches prompts and readable categories, with an explicit no results recovery", async () => {
  const user = userEvent.setup();
  render(<EssayEngineClient essays={essays} />);
  const search = screen.getByRole("searchbox");
  await user.type(search, "difficult problem");
  expect(screen.getByRole("article").textContent).toContain("Another draft.");
  await user.clear(search);
  await user.type(search, "community service");
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  await user.type(search, " missing");
  expect(screen.queryByRole("article")).toBeNull();
  await user.click(screen.getByText("Clear search"));
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

it("opens the chosen essay, copies only its text, and keeps the search when returning", async () => {
  const user = userEvent.setup();
  const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  render(<EssayEngineClient essays={essays} />);
  await user.type(screen.getByRole("searchbox"), "class");
  await user.click(screen.getByRole("button", { name: /Classroom/ }));
  expect(write).not.toHaveBeenCalled();
  await user.click(screen.getByText("Copy essay"));
  expect(write).toHaveBeenCalledWith(sample.content);
  expect(await screen.findByText("Essay copied.")).toBeTruthy();
  await user.click(screen.getByText("Back to essays"));
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("class");
  await user.clear(screen.getByRole("searchbox"));
  await user.click(screen.getByRole("button", { name: /Science fair/ }));
  expect(screen.queryByText("Essay copied.")).toBeNull();
  write.mockRejectedValueOnce(new Error("Unavailable"));
  await user.click(screen.getByText("Copy essay"));
  expect(await screen.findByText(/copy it manually/)).toBeTruthy();
});

it("shows the 50-word requirement while the essay is too short", () => {
  render(<NewEssayPage />);
  const save = screen.getByRole("button", { name: "Save essay" }) as HTMLButtonElement;
  fireEvent.change(screen.getByLabelText("Essay title"), { target: { value: "Title" } });
  fireEvent.change(screen.getByLabelText("Original prompt"), { target: { value: "Question" } });
  const text = screen.getByLabelText(/Your essay/);
  fireEvent.change(text, { target: { value: "word ".repeat(49) } });
  expect(save.disabled).toBe(true);
  expect(screen.getByText(/Minimum 50 words/)).toBeTruthy();
  fireEvent.change(text, { target: { value: "word ".repeat(50) } });
  expect(save.disabled).toBe(false);
  expect(screen.getByText("50 words")).toBeTruthy();
});
