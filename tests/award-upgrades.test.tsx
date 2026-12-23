// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { planTasks, planCalendar, shiftDay } from "@/lib/merit/application-plan";
import { awardFeed, latestAwards } from "@/lib/merit/award-updates";
import { exportableDate, awardsCalendar } from "@/lib/merit/award-calendar";
import { listingDescription, listingTitle } from "@/lib/merit/seo";
import { LISTINGS, getVerification } from "@/lib/merit/catalog";
import { parseSearch, searchPath } from "@/lib/merit/search";
import { getGuide, guideText } from "@/lib/merit/blog";
import CatalogBrowser from "@/components/merit/CatalogBrowser";
import Plan from "@/app/scholarships/application-planner/Plan";
import PlannerPage from "@/app/scholarships/application-planner/page";

vi.mock("@/components/merit/SiteChrome", () => ({SiteHeader:()=>null, SiteFooter:()=>null}));
vi.mock("@/components/merit/useLocalDate", () => ({ useLocalDate: () => "2026-12-23" }));
afterEach(() => { cleanup(); vi.useRealTimers(); });

const today = "2026-12-23";
const dated = { ...LISTINGS[0], name:"Winter grant", status:"live" as const, dateChecked:today, tags:["portfolio"], deadlineDate:"2027-01-20", sources:["https://school.example/rules"] };

it("builds a chronological work plan across year boundaries and leap days", () => {
  const tasks = planTasks(today,"2027-01-20",["letter","records","writing","portfolio"]);
  expect(tasks).toHaveLength(9);
  expect(tasks.map(t=>t.day)).toEqual([today,"2026-12-30","2027-01-02","2027-01-04","2027-01-06","2027-01-13","2027-01-16","2027-01-18","2027-01-20"]);
  expect(shiftDay("2028-03-01",-1)).toBe("2028-02-29");
  expect(planTasks(today,today,["letter"]).every(t=>t.day===today)).toBe(true);
  expect(planTasks(today,"2026-11-01",[])).toEqual([]);
  expect(planTasks(today,"2027-02-29",[])).toEqual([]);
});

it("exports a plan with distinct event IDs and no scriptable calendar fields", () => {
  const tasks = planTasks(today,"2027-01-20",["writing"]);
  const ics = planCalendar(tasks, "A\nATTENDEE:fake", "2027-01-20", "id");
  expect(ics.match(/^BEGIN:VEVENT/gm)).toHaveLength(tasks.length);
  expect(new Set(ics.match(/^UID:.+$/gm)).size).toBe(tasks.length);
  expect(ics).not.toContain("\r\nATTENDEE:");
  expect(ics).toContain("Personal planning target");
});

it("updates progress, lets students reset it and blocks a past target", () => {
  render(<Plan todayUTC={today} />);
  const progress=screen.getByRole("progressbar") as HTMLProgressElement;
  expect(progress.max).toBe(7);
  fireEvent.click(screen.getByLabelText("Transcript or records"));
  expect(progress.max).toBe(8);
  fireEvent.click(screen.getByRole("checkbox",{name:/Request your records/}));
  expect(progress.value).toBe(1);
  fireEvent.click(screen.getByText("Reset checks"));
  expect(progress.value).toBe(0);
  fireEvent.change(screen.getByLabelText("Target date"),{target:{value:"2026-12-20"}});
  expect(screen.queryByText(/Download plan/)).toBeNull();
});

it("prefills the plan from reviewed dates only", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(today));
  render(await PlannerPage({searchParams:Promise.resolve({award:"C1502"})}));
  expect((screen.getByLabelText("Target date") as HTMLInputElement).value).toBe("2027-06-15");
  cleanup();
  render(await PlannerPage({searchParams:Promise.resolve({award:"C066"})}));
  expect((screen.getByLabelText("Target date") as HTMLInputElement).value).toBe("");
  expect(screen.queryByRole("progressbar")).toBeNull();
});

it("filters for published future dates and specific application materials", () => {
  render(<CatalogBrowser initial={{}} listings={[dated,{ ...dated,id:"second",name:"Essay award",tags:["essay"] },
    {...dated,id:"third",dateChecked:undefined, name:"No evidence"}]} />);
  fireEvent.change(screen.getByLabelText("Application materials"),{target:{value:"portfolio"}});
  fireEvent.click(screen.getByRole("checkbox",{name:/Confirmed upcoming dates only/}));
  expect(screen.getByText("1 listing")).toBeTruthy();
  expect(screen.getByText("Winter grant")).toBeTruthy();
  expect(screen.getByText("Download 1 deadline (.ics)")).toBeTruthy();
  fireEvent.click(screen.getByText("Clear all filters"));
  expect(screen.getByText("3 listings")).toBeTruthy();
  expect(searchPath(parseSearch({dated:"1",material:"letter",profile:"secret"}))).toBe("/scholarships?material=letter&dated=1");
  expect(searchPath(parseSearch({dated:"true",material:"unknown"}))).toBe("/scholarships");
});

it("rejects expired, unreviewed, stale, malformed and duplicate dates in group exports", () => {
  expect(exportableDate(dated,today)).toBe(true);
  for(const patch of [{deadlineDate:null},{deadlineDate:"2026-12-22"},{dateChecked:"2026-09-24"},{dateChecked:undefined},{dateChecked:"bad"},{sources:[]},{tags:["needs-split"]}]) {
    expect(exportableDate({...dated,...patch},today)).toBe(false);
    expect(()=>awardsCalendar([{...dated,...patch}],today)).toThrow();
  }
  expect(()=>awardsCalendar([dated,dated],today)).toThrow();
  expect(()=>awardsCalendar(Array.from({length:51},(_,i)=>({...dated,id:String(i)})),today)).toThrow();
  const ics = awardsCalendar([dated,{...dated,id:"second"}],today);
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  expect(ics).toContain("URL:https://school.example/rules");
  expect(ics).not.toMatch(/profile|ATTENDEE:/);
});

it("serves a well-formed RSS feed mirroring the latest source checks", () => {
  const recent=latestAwards(today);
  const xml=new DOMParser().parseFromString(awardFeed(today),"application/xml");
  expect(xml.querySelector("parsererror")).toBeNull();
  expect(recent.length).toBe(60);
  expect([...xml.querySelectorAll("item guid")].map(node=>node.textContent)).toEqual(recent.map(r=>"https://meritously.com/scholarships/"+r.listing.slug));
  for(const row of recent){
    expect(getVerification(row.listing)?.outcome).toBe("verified");
    expect(row.day >= today).toBe(true);
  }
  expect(latestAwards("2099-01-01")).toEqual([]);
});

it("keeps popular scholarship summaries aligned with the reviewed cycle", () => {
  const card = LISTINGS.find(l=>l.id==="P646")!;
  expect(listingTitle(card)).toContain("Greeting Card Scholarship");
  expect(listingDescription(card)).toContain("March 8, 2027");
  const toledo = LISTINGS.find(l=>l.id==="C066")!;
  expect(listingDescription(toledo)).toContain("deadline passed");
  expect(guideText(getGuide("phi-theta-kappa-transfer-scholarships-2027")!)).toContain("48 completed credits");
});
