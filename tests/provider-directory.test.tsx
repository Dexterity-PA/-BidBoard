// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import ProvidersPage, { metadata } from "@/app/scholarships/providers/page";
import ProviderDirectory from "@/app/scholarships/providers/ProviderDirectory";
import { groupProviders } from "@/app/scholarships/providers/provider-groups";
import { LISTINGS, type MeritListing } from "@/lib/merit/catalog";
import { SITE_URL } from "@/lib/merit/seo";

vi.mock("@/components/merit/SiteChrome", () => ({ SiteHeader: () => null, SiteFooter: () => null }));
afterEach(cleanup);

function award(provider: string, name: string, type: MeritListing["type"] = "scholarship"): MeritListing {
  return { ...LISTINGS[0], provider, name, type, slug: name.toLowerCase(), status: "live" };
}

const sample = groupProviders([
  award("3 Rivers Club", "River"),
  award("The École & Arts Foundation", "Music", "competition"),
  award("École and Arts Foundation", "Dance"),
  award("Alpha College", "Alpha", "college-program"),
  { ...award("Hidden Sponsor", "Retired"), status: "excluded" },
]);

it("groups article, accent and punctuation variants, sorts awards and omits retired providers", () => {
  expect(sample.map(group => group.initial)).toEqual(["A", "E", "0–9"]);
  expect(sample[1].listings.map(listing => listing.name)).toEqual(["Dance", "Music"]);
  expect(groupProviders([
    award("ASME", "First"), award("American Society of Mechanical Engineers (ASME)", "Second"),
    award("ASME and SME", "Joint"),
  ]).map(group => group.listings.length)).toEqual([2, 1]);
});

it("updates counts and jump links when searching by name and narrowing by type", () => {
  render(<ProviderDirectory providers={sample} />);
  expect(screen.getByRole("status").textContent).toBe("3 providers · 4 listings");
  const numbers = screen.getByRole("link", { name: "0–9" });
  expect(document.querySelector(numbers.getAttribute("href")!)?.textContent).toBe("0–9");
  const search = screen.getByRole("searchbox", { name: "Provider name" });
  fireEvent.change(search, { target: { value: "ARTS ecole" } });
  expect(screen.getByRole("status").textContent).toBe("1 provider · 2 listings");
  expect(screen.queryByRole("link", { name: "A" })).toBeNull();
  expect(screen.getByRole("link", { name: "E" }).getAttribute("href")).toBe("#providers-E");
  fireEvent.change(screen.getByLabelText("Listing type"), { target: { value: "competition" } });
  expect(screen.getByRole("status").textContent).toBe("1 provider · 1 listing");
  expect(screen.getByRole("link", { name: /Music,/ }).getAttribute("href")).toBe("/scholarships/music");
  expect(screen.queryByText("Dance")).toBeNull();
  fireEvent.change(search, { target: { value: "unknown name" } });
  expect(screen.getByRole("link", { name: "Search all listings" }).getAttribute("href"))
    .toBe("/scholarships?q=unknown+name&need=1&past=1");
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(document.activeElement).toBe(search);
  expect(screen.getByRole("status").textContent).toBe("3 providers · 4 listings");
});

it("shows every listing for a provider when a search narrows the directory", () => {
  const providers = groupProviders([
    ...[1, 2, 3, 4, 5].map(i => award("Elm College", "Elm" + i)),
    ...[1, 2, 3, 4].map(i => award("Pine College " + i, "Pine" + i)),
  ]);
  const { container } = render(<ProviderDirectory providers={providers} />);
  expect(container.querySelectorAll("details a")).toHaveLength(3);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "elm" } });
  expect(container.querySelector("details")).toBeNull();
  expect(screen.getAllByRole("link", { name: /Elm College/ })).toHaveLength(5);
});

it("server-renders exactly one direct link per public award in the same order as the structured data", () => {
  const html = renderToStaticMarkup(<ProvidersPage />);
  const links = [...html.matchAll(/href="(\/scholarships\/[^/"?#]+)"/g)].map(match => match[1]);
  expect(links).toHaveLength(LISTINGS.length);
  expect(new Set(links)).toEqual(new Set(LISTINGS.map(listing => "/scholarships/" + listing.slug)));
  const [page, breadcrumbs] = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1])["@graph"];
  expect(page.mainEntity.numberOfItems).toBe(links.length);
  expect(page.mainEntity.itemListElement.map((item: { url: string }) => item.url))
    .toEqual(links.map(link => SITE_URL + link));
  expect(breadcrumbs.itemListElement.at(-1).item).toBe(SITE_URL + "/scholarships/providers");
  expect(metadata.alternates?.canonical).toBe("/scholarships/providers");
  expect(metadata.openGraph?.url).toBe(SITE_URL + "/scholarships/providers");
  expect(metadata.twitter?.title).toBe(metadata.title);
});
