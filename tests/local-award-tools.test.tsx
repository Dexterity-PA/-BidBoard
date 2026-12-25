// @vitest-environment jsdom
import { afterEach, it, expect, vi } from "vitest";
import { cleanup, render, fireEvent, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { STATE_GUIDES } from "@/lib/merit/local-guides";
import { LISTINGS, stateTags } from "@/lib/merit/catalog";
import { KIT_PATH, kitPath, kitSelection, groupKitTasks } from "@/lib/merit/kit";
import { analyticsPath } from "@/lib/analytics/shared";
import { buildQuickIndex, findAwards } from "@/lib/merit/quick-find";
import { searchPath, parseSearch } from "@/lib/merit/search";
import { GET } from "@/app/scholarships/lookup.json/route";
import StatePage, {generateMetadata} from "@/app/scholarships/by-state/[state]/page";
import KitPage from "@/app/scholarships/application-kit/page";
import CatalogBrowser from "@/components/merit/CatalogBrowser";
import AwardFinder from "@/components/merit/AwardFinder";

vi.mock("@/components/merit/SiteChrome", () => ({SiteHeader:()=>null, SiteFooter:()=>null}));
vi.mock("@/components/merit/useLocalDate", () => ({ useLocalDate: () => "2026-12-23" }));
vi.mock("next/navigation",()=>({notFound:()=>{throw Error("Missing");}}));
afterEach(()=>{ cleanup(); vi.unstubAllGlobals(); sessionStorage.clear(); localStorage.clear(); });

it.each(STATE_GUIDES)("links $name examples, residency rules and every visible award in schema order", async guide => {
  const params=Promise.resolve({state:guide.slug});
  expect(guide.examples).toHaveLength(2);
  expect(guide.awards.every(l=>stateTags(l).includes(guide.code))).toBe(true);
  const page=renderToStaticMarkup(await StatePage({params}));
  const graph=JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1])["@graph"];
  const links=[...page.matchAll(/href="(\/scholarships\/[^/?"]+)"[^>]*>View award/g)].map(m=>m[1]);
  expect(links).toHaveLength(guide.awards.length);
  expect(graph[0].mainEntity.itemListElement.map((x:{url:string})=>new URL(x.url).pathname)).toEqual(links);
  expect(graph[1].itemListElement.map((x:{position:number})=>x.position)).toEqual([1,2,3,4]);
  expect((await generateMetadata({params})).alternates?.canonical).toBe(guide.path);
  expect(analyticsPath(guide.path)).toBe("/scholarships/by-state/[state]");
});

it("keeps local guidance distinct and rejects unknown states", async () => {
  expect(new Set(STATE_GUIDES.map(g=>g.intro)).size).toBe(STATE_GUIDES.length);
  await expect(StatePage({params:Promise.resolve({state:"unknown"})})).rejects.toThrow("Missing");
});
it("limits a shared kit to distinct, current public records and keeps selections out of analytics",()=>{
  const raw=LISTINGS.slice(0,14).map(r=>r.id);
  const kit=kitPath(["#secret","bad?query",raw[0],...raw]);
  expect(kit).toBe(KIT_PATH+"?awards="+raw.slice(0,8).join(","));
  expect(kitSelection(kit.split("=")[1],LISTINGS).map(l=>l.id)).toEqual(raw.slice(0,8));
  expect(kitSelection(["A","B"],LISTINGS)).toEqual([]);
  expect(kitSelection("C319,missing",LISTINGS)).toEqual([]);
  expect(analyticsPath(KIT_PATH)).toBe(KIT_PATH);
  expect(analyticsPath(kit)).toBeNull();
});
it("groups repeated materials once per award without inferring a letter from a nomination",()=>{
  const rows=[{...LISTINGS[0],tags:["nomination","essays","essay"]},{...LISTINGS[1],tags:["recommendations","short-essay"]}];
  const groups=groupKitTasks(rows);
  expect(groups.find(g=>g.key==="letters")?.rows).toEqual([rows[1]]);
  expect(groups.find(g=>g.key==="essays")?.rows).toHaveLength(2);
  expect(groups.some(g=>g.key==="records")).toBe(false);
});
it("retains checks in this tab across kit changes and resets only selected awards",async()=>{
  const page=async(awards:string)=>await KitPage({searchParams:Promise.resolve({awards})});
  render(await page("O752,O753"));
  const checks=screen.getAllByRole("checkbox");
  fireEvent.click(checks[0]);fireEvent.click(checks[1]);
  expect((screen.getByRole("progressbar") as HTMLProgressElement).value).toBe(2);
  cleanup();render(await page("O752"));
  expect((screen.getByRole("progressbar") as HTMLProgressElement).value).toBe(1);
  fireEvent.click(screen.getByText("Reset checks"));
  cleanup();render(await page("O752,O753"));
  expect((screen.getByRole("progressbar") as HTMLProgressElement).value).toBe(1);
  expect(screen.getAllByRole("link",{name:/^Remove /})).toHaveLength(2);
});
it("serves a compact suggestion index without evidence, private fields or retired entries",async()=>{
  const result=GET();
  expect(result.headers.get("X-Robots-Tag")).toBe("noindex");
  const rows=await result.json();
  expect(rows).toHaveLength(LISTINGS.length);
  expect(Object.keys(rows[0]).sort()).toEqual(["deadlineDate","id","name","provider","slug"]);
  const index=buildQuickIndex(rows);
  expect(findAwards(index,"c1502","2026-12-23")[0].id).toBe("C1502");
  expect(findAwards(index,"c1502","2026-12-23",["C1502"])).toHaveLength(0);
  expect(findAwards(index,"arts","2026-12-23").length).toBeLessThanOrEqual(5);
  expect(findAwards(index,"  ! ","2026-12-23")).toEqual([]);
});
it("suggests awards by keyboard without sending the query for autocomplete",async()=>{
  const fetcher=vi.fn(async()=>GET());
  vi.stubGlobal("fetch",fetcher);
  render(<AwardFinder />);
  const q=screen.getByRole("searchbox");
  fireEvent.change(q,{target:{value:"Finley"}});
  const result=await screen.findByRole("link",{name:/Finley Academic/});
  expect(fetcher).toHaveBeenCalledWith("/scholarships/lookup.json",{credentials:"omit"});
  fireEvent.keyDown(q,{key:"ArrowDown"});
  expect(document.activeElement).toBe(result);
  fireEvent.keyDown(result,{key:"Escape"});
  expect(document.activeElement).toBe(q);
  expect(screen.queryByText("Go to an award")).toBeNull();
});
it("combines renewable and transcript filters in shareable links",()=>{
  const initial=parseSearch({renewable:"1",material:"transcript"});
  expect(searchPath(initial)).toBe("/scholarships?material=transcript&renewable=1");
  const sample={...LISTINGS[0],status:"live" as const,deadlineDate:null,tags:["renewable","transcript"]};
  render(<CatalogBrowser initial={initial} listings={[sample,{...sample,id:"Other",tags:["transcript"]}]} />);
  expect(screen.getByText("1 listing")).toBeTruthy();
  fireEvent.click(screen.getByRole("button",{name:"Remove filter Renewable awards"}));
  expect(screen.getByText("2 listings")).toBeTruthy();
});
