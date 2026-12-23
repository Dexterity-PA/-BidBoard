// @vitest-environment jsdom
import { useState } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import PriorityPicker from "@/components/merit/PriorityPicker";
import { PRIORITY_LIMIT } from "@/lib/merit/priority-path";
import type { BrowseListing } from "@/lib/merit/search";

afterEach(cleanup);

function listing(id: string, name: string, provider = "Valley Foundation"): BrowseListing {
  return {
    id, name, provider, slug: id.toLowerCase(), type: "scholarship", status: "live", value: "$1,000",
    deadline: "", deadlineDate: null, eligibility: "", apply: "", sources: [], tags: [], notes: "",
  };
}

const awards = [
  listing("O101", "Águila Scholarship"),
  listing("O102", "Broadway Scholarship"),
  listing("O103", "Arts Award", "River Arts"),
];

function Picker({ initial = [], rows = awards }: { initial?: string[]; rows?: BrowseListing[] }) {
  const [ids, setIds] = useState(initial);
  return <PriorityPicker rows={rows} ids={ids} onChange={setIds} />;
}

const search = () => screen.getByRole("searchbox", { name: "Search awards" });
const results = () => within(screen.getByRole("list", { name: "Matching awards" }));

describe("priority shortlist picker", () => {
  it("starts closed and finds awards by provider, title and ID without navigating", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const rows: BrowseListing[] = [
      ...awards,
      { ...listing("S104", "Scholarships"), status: "directory" },
      { ...listing("O105", "Scholarships"), tags: ["needs-split"] },
      { ...listing("O106", "Scholarships"), status: "excluded" },
    ];
    render(<PriorityPicker rows={rows} ids={["O103"]} onChange={onChange} />);
    expect(screen.queryByRole("list")).toBeNull();
    await user.type(search(), "scholarships valley aguila");
    expect(results().getAllByRole("button")).toHaveLength(1);
    await user.click(results().getByRole("button", { name: /Add Águila Scholarship/ }));
    expect(onChange).toHaveBeenCalledWith(["O103", "O101"]);
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(document.activeElement).toBe(search());
    await user.type(search(), "o102");
    expect(results().getByText("Broadway Scholarship")).toBeTruthy();
    await user.clear(search());
    await user.type(search(), "scholarships");
    expect(results().getAllByRole("button")).toHaveLength(2);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("supports keyboard toggles, Escape, empty results and a fresh search", async () => {
    const user = userEvent.setup();
    render(<Picker />);
    expect(screen.getByText(/build your own shortlist/)).toBeTruthy();
    await user.type(search(), "valley{ArrowDown}");
    expect(document.activeElement).toBe(results().getByRole("button", { name: /Add Águila/ }));
    await user.keyboard("{ArrowDown}{Enter}");
    expect(document.activeElement).toBe(results().getByRole("button", { name: /Remove Broadway/ }));
    await user.keyboard("{ArrowUp}{Enter}");
    expect(screen.getByText(`2 of ${PRIORITY_LIMIT} selected`)).toBeTruthy();
    await user.keyboard("{Enter}{Escape}");
    expect(screen.getByText(`1 of ${PRIORITY_LIMIT} selected`)).toBeTruthy();
    expect(document.activeElement).toBe(search());
    expect(screen.queryByRole("list")).toBeNull();
    await user.type(search(), "nobody");
    expect(screen.getByText(/No matches/)).toBeTruthy();
    await user.keyboard("{Escape}O103{Enter}");
    expect(results().getByRole("button", { name: /Remove Arts Award/ })).toBeTruthy();
  });

  it("allows removals at the limit and skips unavailable options with arrow keys", async () => {
    const user = userEvent.setup();
    const rows = Array.from({ length: PRIORITY_LIMIT }, (_, i) => listing("C" + i, "Student " + i));
    render(<Picker rows={[...rows, ...awards]} initial={rows.map(row => row.id)} />);
    await user.type(search(), "valley");
    const add = results().getByRole("button", { name: /Add Águila/ }) as HTMLButtonElement;
    expect(add.disabled).toBe(true);
    expect(screen.getByText(/Remove an award to add another/)).toBeTruthy();
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(results().getAllByRole("button", { name: /Remove/ })[0]);
    await user.keyboard("{Enter}");
    expect(add.disabled).toBe(false);
    await user.click(add);
    expect(screen.getByText(`${PRIORITY_LIMIT} of ${PRIORITY_LIMIT} selected`)).toBeTruthy();
    expect(results().getByRole("button", { name: /Remove Águila/ })).toBeTruthy();
  });

  it("removes items in order, preserves keyboard focus and clears the list", async () => {
    const user = userEvent.setup();
    render(<Picker initial={["O103", "O101", "O102"]} />);
    const disclosure = screen.getByRole("button", { name: "Selected awards" });
    expect(disclosure.getAttribute("aria-expanded")).toBe("false");
    await user.click(disclosure);
    const selected = within(screen.getByRole("list", { name: "Selected awards" }));
    expect(selected.getAllByRole("button")[0].getAttribute("aria-label")).toContain("Arts Award");
    await user.click(selected.getByRole("button", { name: /Remove Águila/ }));
    expect(document.activeElement).toBe(selected.getByRole("button", { name: /Remove Broadway/ }));
    await user.click(screen.getByRole("button", { name: "Clear shortlist" }));
    expect(document.activeElement).toBe(search());
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText(`0 of ${PRIORITY_LIMIT} selected`)).toBeTruthy();
  });
});
