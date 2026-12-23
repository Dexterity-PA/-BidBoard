// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CatalogBrowser from "@/components/merit/CatalogBrowser";
import { parseSearch, searchPath, normalizeSearch, searchText } from "@/lib/merit/search";
import { LISTINGS, awardTier, coverageHint } from "@/lib/merit/catalog";
import { SCHOLARSHIP_TOPICS, topicListings } from "@/lib/merit/topics";

afterEach(cleanup);

it("round-trips shared searches and ignores malformed filters or private profile values", () => {
  const input = { q: "Music & Art", topic: "arts-scholarships", size: 2, type: "college-program", month: "2027-02", elig: "transfer", how: "nomination", state: "WA", sort: "name", hideClosed: false, includeNeed: true, match: true } as const;
  const url = new URL(searchPath(input), "https://meritously.com");
  expect(parseSearch(Object.fromEntries(url.searchParams), SCHOLARSHIP_TOPICS)).toEqual({ ...input, match: false });
  expect(searchPath({ match: true })).toBe("/scholarships");
  const malformed = parseSearch({ topic: "other", size: "100", q: ["repeated"], month: "2027-15", state: "XX", sort: "invalid", gpa: "4.0" }, SCHOLARSHIP_TOPICS);
  expect(searchPath(malformed)).toBe("/scholarships");
});

it("finds accents, punctuation and residence names", () => {
  const example = { ...LISTINGS[0], name: "María’s U.S. Science & Design", tags: ["state:WA"] };
  const index = searchText(example);
  expect(index).toContain(normalizeSearch("Maria's US Science and Design"));
  expect(index).toContain("washington");
});

it("sorts upcoming primary deadlines in each collection and links only public listings", () => {
  for (const topic of SCHOLARSHIP_TOPICS) {
    const items = topicListings(topic);
    const future = items.flatMap(l => l.deadlineDate && l.deadlineDate >= new Date().toISOString().slice(0, 10) ? [l.deadlineDate] : []);
    expect(future).toEqual([...future].sort());
    expect(items.every(l => l.status !== "excluded" && l.sources.length > 0)).toBe(true);
  }
});

it("lets a visitor filter by collection and deadline month, copy a link, and reset", async () => {
  const user = userEvent.setup();
  const listings = LISTINGS.filter(l => ["C600", "O743"].includes(l.id)).map(l => ({
    ...l, deadlineDate: l.id === "C600" ? "2099-02-01" : "2099-03-01",
    topics: SCHOLARSHIP_TOPICS.filter(topic => topic.includes(l)).map(topic => topic.slug),
    tier: awardTier(l), hint: coverageHint(l),
  }));
  render(<CatalogBrowser listings={listings} topics={SCHOLARSHIP_TOPICS} initial={{}} />);
  await user.selectOptions(screen.getByLabelText("Collection"), "arts-scholarships");
  await user.selectOptions(screen.getByLabelText("Deadline month"), "2099-03");
  expect(screen.getByRole("link", { name: /ARTEFFECT/ })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /Finley/ })).toBeNull();
  await user.click(screen.getByText("Share or export"));
  await user.click(screen.getByRole("button", { name: "Copy search link" }));
  expect(await navigator.clipboard.readText()).toBe("https://meritously.com/scholarships?topic=arts-scholarships&month=2099-03");
  await user.click(screen.getByRole("button", { name: "Clear all filters" }));
  expect(screen.getByRole("link", { name: /Finley/ })).toBeTruthy();
  expect(screen.queryByText("Link copied")).toBeNull();
});
