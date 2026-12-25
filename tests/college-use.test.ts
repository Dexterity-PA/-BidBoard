import { describe, expect, it } from "vitest";
import assignments from "@/data/merit/college-use.json";
import { LISTINGS } from "@/lib/merit/catalog";
import { schoolUse, schoolUses, SCHOOL_USE } from "@/lib/merit/college-use";
import { browseIndex, filterRows } from "@/lib/merit/browse-results";
import { parseSearch, searchPath } from "@/lib/merit/search";
import { resultsCSV } from "@/lib/merit/export-results";
import { DEFAULTS, priorities } from "@/lib/merit/priorities";

const catalog = new Map(LISTINGS.map(r => [r.id, r]));
const examples = ["O5700", "O5890", "C053", "S131"].map(id => catalog.get(id)!);
const index = browseIndex(examples);

describe("college choice", () => {
  it("requires an explicit classification to claim broad school choice", () => {
    const ids = Object.values(assignments).flat();
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter(id => !catalog.has(id))).toEqual([]);
    expect(schoolUse({ ...examples[0], id: "new-outside-award", tags: ["national"] })).toBe("unknown");
    expect(schoolUse({ ...examples[0], tags: ["needs-split"] })).toBe("unknown");
    expect(schoolUse({ ...examples[0], status: "directory" })).toBe("unknown");
    expect(schoolUse({ ...examples[0], id: "new-campus-award", type: "college-program" })).toBe("specific");
    expect(schoolUse({ ...examples[0], id: "unreviewed-contest", type: "competition" })).toBe("unknown");
  });

  it("keeps transfer awards with unstated payment rules separate from campus-only awards", () => {
    expect(schoolUse(catalog.get("C2030")!)).toBe("unknown");
    expect(schoolUse(catalog.get("C2035")!)).toBe("specific");
  });

  it("separates two funds at the same foundation and recognizes a two-university program", () => {
    expect(examples[0].provider).toBe(examples[1].provider);
    expect(examples.map(schoolUse)).toEqual(["general", "specific", "limited", "unknown"]);
    const subset = filterRows(examples, index, { type: "scholarship", use: "specific", includeNeed: true }, "2026-12-25");
    expect(subset.map(r => r.id)).toEqual(["O5890"]);
  });

  it.each(schoolUses)("keeps %s consistent in share links, browse, exports and planning", use => {
    const path = searchPath({ use, includeNeed: true, hideClosed: false });
    const parsed = parseSearch(Object.fromEntries(new URL(path, "https://meritously.com").searchParams));
    expect(parsed.use).toBe(use);
    const subset = filterRows(examples, index, parsed, "2026-12-25");
    expect(subset).toHaveLength(1);
    expect(schoolUse(subset[0])).toBe(use);
    expect(resultsCSV(subset)).toContain(SCHOOL_USE[use].badge);
    if (use === "unknown") return;
    const plan = priorities(examples, { ...DEFAULTS, scope: use }, "2026-12-25");
    expect([...plan.start, ...plan.check, ...plan.later].map(d => d.row.id)).toEqual([subset[0].id]);
  });

  it("ignores unsupported and ambiguous parameters without changing old links", () => {
    expect(parseSearch({ use: "anywhere" }).use).toBeUndefined();
    expect(parseSearch({ use: ["specific", "general"] }).use).toBeUndefined();
    expect(searchPath(parseSearch({ type: "college-program" }))).toBe("/scholarships?type=college-program");
  });
});
