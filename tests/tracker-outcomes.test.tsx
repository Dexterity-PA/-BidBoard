// @vitest-environment jsdom
import type { ComponentProps } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import TrackerView, { type TrackedAward } from "@/components/merit/TrackerView";
import { updateApplicationStatus } from "@/app/actions/tracker";
import { OUTCOME_KEY, readTrackerStatus, rememberTrackerStatus } from "@/lib/merit/outcomes";

vi.mock("@/components/merit/CatalogBrowser", () => ({ DateBlock: () => null }));
vi.mock("@/app/actions/tracker", () => ({
  deleteApplication: vi.fn(), updateApplicationChecklist: vi.fn(),
  updateApplicationNotes: vi.fn(), updateApplicationStatus: vi.fn(),
}));
vi.mock("next/link", () => ({
  default: ({ prefetch, onClick, ...props }: ComponentProps<"a"> & { prefetch?: boolean }) =>
    <a {...props} data-prefetch={String(prefetch)} onClick={event => {
      onClick?.(event);
      event.preventDefault();
    }} />,
}));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
});

function tracked(id: number, status: string): TrackedAward {
  return {
    id, status, notes: "My private plan", checklist: { transcript: true }, name: "Scholarship " + id,
    provider: "College", href: "/scholarships/college-" + id, officialUrl: null, catalogId: "C" + id + "A",
    catalogTracked: true, deadline: "2027-02-11", award: "Up to $9,999", requirements: [], steps: [],
  };
}

it("opens the private log from an empty tracker without a previous result hint", () => {
  rememberTrackerStatus("C10A", "won");
  render(<TrackerView initial={[]} />);
  const log = screen.getByRole("link", { name: "Time and results log" });
  expect(log.getAttribute("href")).toBe("/scholarships/outcomes");
  expect(document.getElementById(log.getAttribute("aria-describedby")!)?.textContent).toContain("separately");
  expect(readTrackerStatus("C10A")).toBe("won");
  fireEvent.click(log);
  expect(readTrackerStatus("C10A")).toBeNull();
});

it("lists pending and decided awards by name, without summing advertised amounts or treating skipped items as decisions", () => {
  render(<TrackerView initial={[
    tracked(133, "won"), tracked(134, "submitted"), tracked(135, "lost"), tracked(136, "skipped"),
    tracked(137, "in_progress"), { ...tracked(138, "won"), inactive: true },
  ]} />);
  const results = within(screen.getByRole("region", { name: "Your application results" }));
  const toggle = results.getByRole("button", { name: "2 won 1 awaiting decisions 1 not selected" });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(toggle);
  for (const label of ["Won", "Awaiting decisions", "Not selected"]) {
    expect(results.getByRole("heading", { name: label })).toBeTruthy();
  }
  expect(results.queryByText(/\$|Scholarship 13[67]/)).toBeNull();
  expect(results.getByText("Scholarship 138").closest("a")).toBeNull();
  expect(results.getAllByRole("link")).toHaveLength(3);
  expect(sessionStorage.length).toBe(0);
  const win = results.getByRole("link", { name: /Review Scholarship 133/ });
  expect(win.getAttribute("href")).toBe("/scholarships/outcomes#award=C133A");
  fireEvent.click(win);
  expect(readTrackerStatus("C133A")).toBe("won");
  expect(localStorage.getItem(OUTCOME_KEY)).toBeNull();
  expect(updateApplicationStatus).not.toHaveBeenCalled();
});

it.each(["won", "lost", "submitted", "in_progress", "saved", "skipped"])(
  "passes only the public ID in the link and carries %s as a temporary hint only if appropriate", status => {
    render(<TrackerView initial={[tracked(131, status)]} />);
    fireEvent.click(screen.getByRole("tab", { name: /^All/ }));
    const link = screen.getByRole("link", { name: /for Scholarship 131$/ });
    expect(link.getAttribute("href")).toBe("/scholarships/outcomes#award=C131A");
    expect(link.getAttribute("data-prefetch")).toBe("false");
    expect(sessionStorage.length).toBe(0);
    fireEvent.click(link, { ctrlKey: true });
    expect(sessionStorage.length).toBe(0);
    fireEvent.click(link);
    expect(readTrackerStatus("C131A")).toBe(["submitted", "won", "lost"].includes(status) ? status : null);
    expect(readTrackerStatus("C132A")).toBeNull();
    expect(localStorage.length).toBe(0);
  },
);

it("keeps non-catalogue, retired, bundled and malformed awards out of the time log", () => {
  render(<TrackerView initial={[
    { ...tracked(160, "saved"), catalogTracked: false },
    { ...tracked(161, "saved"), inactive: true },
    { ...tracked(162, "saved"), catalogId: undefined },
    { ...tracked(163, "saved"), catalogId: "C163A&status=won" },
  ]} />);
  expect(screen.queryByRole("link", { name: /Log time for/ })).toBeNull();
  expect(screen.queryByRole("region", { name: "Your application results" })).toBeNull();
});

it("waits for a confirmed tracker update before making a win available to log", async () => {
  let finish!: () => void;
  vi.mocked(updateApplicationStatus).mockReturnValueOnce(new Promise<void>(resolve => { finish = resolve; }));
  render(<TrackerView initial={[tracked(180, "saved")]} />);
  fireEvent.change(screen.getByLabelText("Status"), { target: { value: "won" } });
  expect(screen.queryByRole("region", { name: "Your application results" })).toBeNull();
  expect(screen.queryByRole("link", { name: /for Scholarship 180$/ })).toBeNull();
  await act(async () => finish());
  expect(screen.getByRole("button", { name: /^1 won/ })).toBeTruthy();
  expect(sessionStorage.length).toBe(0);
  fireEvent.click(screen.getByRole("tab", { name: /^Results/ }));
  fireEvent.click(screen.getByRole("link", { name: "Review win for Scholarship 180" }));
  expect(readTrackerStatus("C180A")).toBe("won");
});
