import { formatISODate, type MeritListing } from "./listing";
import { matchListing, type Profile } from "./match";

export type Stage = "any" | "senior" | "college" | "transfer" | "graduate" | "younger";

export const STAGES: Record<Stage, string> = {
  any: "Any stage",
  senior: "High school senior",
  college: "College undergraduate",
  transfer: "Transfer applicant",
  graduate: "Graduate student",
  younger: "Before senior year",
};

type Gates = { conflicts: string[]; checks: string[]; strengths: string[] };

// A closing date alone says nothing about when applications open. Accept a
// shared year only in a single, forward-running range, e.g. Jan 5–Mar 8, 2027.
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const WINDOW = new RegExp(
  String.raw`\b(?:(?:re)?opens?(?: on)?|(?:apply|submit|accepting (?:applications|entries)|nominations)(?: online)?(?: from)?|(?:applications?|entries|submissions?|(?:application )?window) runs? from|(?:application )?window runs)\s+` +
  MONTH + String.raw`\.?\s+(\d{1,2})(?:(?:,\s*|\s+)(20\d{2})\b|\s*(?:through|to|[-–—]|and closes?)\s+` +
  MONTH + String.raw`\.?\s+(\d{1,2})(?:,\s*|\s+)(20\d{2})\b)`, "i",
);

function openingGate(row: MeritListing, today: string, result: Gates) {
  const text = row.deadline;
  const match = text.match(WINDOW);
  if (!match) {
    // Do not assume the first day of a month, or infer a missing year.
    const month = text.match(/\b(?:re)?opens? (?:in )?([a-z]+) (20\d{2})\b/i);
    if (month) {
      const n = MONTHS.indexOf(month[1].slice(0, 3).toLowerCase()) + 1;
      const starts = month[2] + "-" + String(n).padStart(2, "0");
      if (n && today.slice(0, 7) <= starts) {
        if (today.slice(0, 7) < starts && !/scheduled|expected|generally|typically|renewal|registration/i.test(text)) result.conflicts.push("Opens in " + month[1] + " " + month[2]);
        else result.checks.push("Confirm the opening day in " + month[1] + " " + month[2]);
      }
    }
    return;
  }
  const [, start, day, year, end, endDay, sharedYear] = match;
  // “Submit May 1, 2027” might describe a due date. Only a range or an
  // explicit opening phrase is enough to postpone work.
  if (!end && /^(?:apply|submit|nominations|accepting)\b/i.test(match[0]) && !/\bfrom\b/i.test(match[0])) return;
  const month = MONTHS.indexOf(start.slice(0, 3).toLowerCase()) + 1;
  if (end) {
    const last = MONTHS.indexOf(end.slice(0, 3).toLowerCase()) + 1;
    if (month > last || (month === last && Number(day) > Number(endDay))) return;
  }
  const iso = [year || sharedYear, String(month).padStart(2, "0"), day.padStart(2, "0")].join("-");
  if (iso <= today) return;
  const parsed = new Date(iso + "T00:00:00Z");
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso) return;
  const prior = text.slice(0, match.index);
  if (/\b(typically|usually|expected|tentative|estimated|may|registration|qualifying|qualifier|exam|test window|decisions|renewal|new applicants|another|second|round|finalist|priority|awards)\b/i.test(prior) ||
      /\b(?:returning recipients|other (?:dates|deadlines)|vary by|earlier round)\b/i.test(text) ||
      (row.deadlineDate && row.deadlineDate < iso)) {
    result.checks.push("Check which route opens " + formatISODate(iso));
  } else {
    result.conflicts.push("Opens " + formatISODate(iso));
  }
}

// Classify applicant wording, never grade cutoffs used for GPA calculations,
// recipients' future careers, or an institution's name.
function stageGate(row: MeritListing, stage: Stage, result: Gates) {
  const s = row.eligibility.toLowerCase().replace(/[‐‑–—]/g, "-").replace(/high-school/g, "high school");
  const campus = row.type === "college-program";
  const startsCollege = campus && /\bfor freshm[ae]n\b/i.test(row.name) && /\bstarting at\b/.test(s);
  const firstYearRoute = campus && (
    /\bfirst[- ]year (?:students?|full-time|class|international applicants?)|\bfirst-year, full-time\b/.test(s) ||
    /\bas first-generation college freshm[ae]n\b/.test(s) ||
    /^apply for first[- ]year admission\b/i.test(row.apply)
  );
  const first = startsCollege || firstYearRoute || /\b(?:first[- ]time (?:college students?|(?:college )?freshm[ae]n|first[- ]year|undergraduates?)|first[- ]year (?:applicants?|undergraduates?)|immediately after high school)\b/.test(s) ||
    /\b(?:incoming|entering|admitted|new|prospective) (?:(?:fall|spring|summer) (?:20\d\d )?)?(?:full-time )?(?:first[- ]year|freshm[ae]n)\b/.test(s);
  const noTransfer = /\b(?:transfers?|transfer students?|transfer applicants?) (?:are )?(?:not eligible|ineligible|excluded|cannot apply)\b|\bno transfers?\b/.test(s);
  const transfers = !noTransfer && (row.tags.includes("transfer") || /\btransfer (?:students?|applicants?)\b|\btransfers? (?:from|entering)|\btransferring (?:from|to)\b/.test(s));

  const graduating = /\b(?:seniors? (?:at|from|in)|graduating students? and alumni of) [^.]{0,42}high schools?\b/.test(s) || /\bgraduating students? (?:at|in|from) [^.]{0,60}(?:school district|usd \d+|high school)\b/.test(s) || /\bhigh school (?:leaders|students) graduating\b/.test(s) || /\bgraduating (?:from )?(?:[a-z.]+ ){0,4}high schools?(?! juniors?| sophomores?)\b|\bgraduating (?:[a-z]+ ){0,2}ffa (?:members|seniors)\b/.test(s) ||
    (/\bgraduating seniors?\b/.test(s) && (!campus || /school district|high school/.test(s)) &&
      !/college seniors?|university seniors?|current undergrad|or graduates?|and alumni|or adult|graduates? and graduating|returning students/.test(s));
  const hsSenior = graduating || /\bseniors?, (?:high school )?graduates? (?:and|or) (?:current )?undergraduates?\b/.test(s) || /\b(?:high school (?:or homeschool )?(?:seniors?|juniors? (?:or|and) (?:graduating )?seniors?)|seniors? (?:in|at|graduating from) [^.]{0,45}high school|graduating (?:high school|secondary school) students?|12th[- ]graders?|graduating from high school in 20\d{2})\b/.test(s) ||
    (!campus && /\bgraduating seniors?\b/.test(s) && !/college seniors?|bachelor|university|majoring|undergrad/.test(s));
  const band = s.match(/\bgrades?\s+([1-9]|1[0-2]|k)\s*(?:to|through|-)\s*(1[0-2]|[1-9])\b(?! (?:gpa|grades?|transcript|average))/);
  const junior = /\bhigh school (?:juniors?|sophomores?)\b/.test(s);
  const school = hsSenior || junior || /\bstudents? at [^.]{1,42}high schools?\b/.test(s) || /\bkindergarten through grade 12\b/.test(s) || /\b(?:high school students?|enrolled in high school|attending high school(?! outside| in the united states))\b/.test(s) ||
    Boolean(band && !/\b(?:teaching|teach|education for|gpa|transcripts?|mentoring|calculated|high school record)\b/.test(s.slice(0, band.index)));

  const collegeClass = /\b(?:sophomores?|juniors?) (?:through|and|or) (?:juniors?|seniors?)\b|\b(?:sophomore|junior)s?, (?:junior|senior)|\b(?:rising|college|university) (?:juniors?|seniors?|sophomores?)\b|\b(?:junior|senior) (?:standing|class standing)\b/.test(s);
  const upper = (collegeClass || /\b(?:second|third|fourth)[- ]year (?:of )?(?:college|undergraduate)\b/.test(s)) && !/\b(?:high school|middle school) (?:junior|sophomore)|grades? [6-9]/.test(s) &&
    (campus || /\b(?:undergrad\w*|universit(?:ies|y)|colleges?|majors?|bachelor\w*|four-year)\b/.test(s));
  const yearRequired = /\b(?:at least|requires?) (?:one|1) (?:full )?academic year at (?:a|an)\b/.test(s) &&
    /\bundergraduate application\b/i.test(row.apply);
  const current = yearRequired || /\bcollegiate (?:members|panhellenic)\b/.test(s) || /\bstudents at (?:accredited |nonprofit |participating )*(?:colleges?|universities)\b/.test(s) || /\balready studying .{1,56}(?:college|institution)\b/.test(s) || /\bcurrent (?:full-time |part-time |community |college )?(?:undergraduates?|(?:university|college) students?)\b/.test(s) ||
    /\b(?:already (?:enrolled|attending)|currently enrolled) (?:full time )?(?:at|in) (?:an? )?(?:accredited )?(?:college|university|undergraduate)\b|\bcontinuing (?:undergraduates?|students?)\b/.test(s);
  const undergrad = current || upper || /\bundergrad(?:uate)?s?\b|\bcollege students?\b|\b(?:bachelor|associate)(?:['’]s)? degree\b/.test(s);
  const graduate = /\b(?:graduate(?! from\b)|master['’]s|master of|doctoral students?|law (?:school|students?)|ms in)\b/.test(s.replace(/prior graduate [^.]{0,64}ineligible/g, ""));

  // An alternate route, preference or different use of a year label must not
  // become an exclusion. This includes transfers qualifying via a second route.
  const alternatives = /\b(?:or graduates?|graduates? of|high school graduates?|college-bound|gap[- ]year|dual enroll\w*|also eligible|other students?|alternatively|alumni|adult learners?|preference|priority|usually|typically|generally)\b/.test(s);
  const mixed = /\b(?:year out of high school|or adult learners?|former graduates|prior graduates|graduating seniors? (?:or|and) graduates?)\b/.test(s) ||
    /\b(?:or|and|including) (?:current(?:ly enrolled)?|community college|full-time college|students (?:at|attending|currently)|students in [^.]{0,34}(?:postsecondary|college|university))\b/.test(s) || (!noTransfer && /\b(?:or|and|including) transfers?\b/.test(s));
  const collegeOnly = (current || upper) && !school && !first && !alternatives &&
    (upper || !/\b(?:incoming|entering)\b/.test(s)) && !/\b(?:freshm[ae]n|first[- ]year|admitted|accepted|or high school|seniors? need proof|or have \d+ transferable credits)\b/.test(s);
  const transferOnly = transfers && !mixed && !school && !graduate && !alternatives && !current &&
    /\b(?:transfers? from|transferring (?:to|from)|transfer (?:applicants?|students?|gpa|credits?))\b/.test(s) &&
    !/\b(?:or transferring|and transferring|including|freshm[ae]n|first[- ]year|continuing|can qualify)\b/.test(s);
  const schoolGraduationOnly = graduating && !current && !transfers && !graduate && !mixed &&
    !/\b(?:graduates?|undergraduates?|current|alumni|previous|college freshm[ae]n|adult learners?|gap year|returning students|ged|also open|also eligible)\b/.test(s);
  const highSchoolOnly = schoolGraduationOnly || (school && !undergrad && !transfers && !graduate && !alternatives && !mixed &&
    !/\b(?:postsecondary|college (?:applicants|freshm[ae]n|graduates|courses)|university students|vocational students|(?:and|or) [^.]{0,30}(?:university|state) students)\b/.test(s));
  const firstOnly = first && !transfers && !graduate && (!alternatives || /recent high school graduates/.test(s)) && !mixed && !current &&
    !/\b(?:continuing|upperclass|second[- ]year|college (?:students?|sophomores?)|or returning|currently enrolled first[- ]year)\b/.test(s);
  const nextEnrollment = /\benrolled in post[- ]?secondary education\b|^undergraduate degree students?\b/.test(s) && !school;
  const needsStage = nextEnrollment || school || first || undergrad || transfers || graduate || /\b(?:freshm[ae]n|seniors?|junior year|first[- ]year|class of 20\d\d)\b/.test(s);

  if (stage === "any") {
    if (needsStage && !row.tags.includes("transfer")) result.checks.push("Eligible school year or enrollment level");
    return;
  }
  const college = stage === "college" || stage === "transfer";
  if (stage === "graduate" && hsSenior && /\bcurrent undergraduates?\b/.test(s) && !graduate && !/adult|professional|postgraduate|or other/.test(s)) {
    result.conflicts.push("For high school graduates and undergraduates");
  } else if (stage === "transfer" && noTransfer) {
    result.conflicts.push("Transfer students excluded");
  } else if (highSchoolOnly && (college || stage === "graduate")) {
    result.conflicts.push("For students still in high school or earlier grades");
  } else if (firstOnly && (college || stage === "graduate")) {
    result.conflicts.push("For incoming first-year students");
  } else if (stage === "younger" && (nextEnrollment || (first && transfers && !school))) {
    result.conflicts.push("Requires postsecondary enrollment");
  } else if (stage === "younger" && (firstOnly || hsSenior) && !junior && !(school && band) && !/\b(?:sophomores?|juniors?|younger|any grade|all grades)\b/.test(s)) {
    result.conflicts.push("Requires senior year or college entry");
  } else if (stage === "senior" && highSchoolOnly && !hsSenior && !/\bseniors?\b/.test(s) &&
      ((band && Number(band[2]) < 12 && !/\b12\b/.test(s)) || (junior && !/\bor (?:current |high )?(?:school|college|grade|students?|seniors?)\b/.test(s)))) {
    result.conflicts.push("Limited to students before senior year");
  } else if (transferOnly && (stage === "senior" || stage === "younger" || (stage === "graduate" && /bachelor|associate degree/.test(s)))) {
    result.conflicts.push("Requires college transfer admission");
  } else if (collegeOnly && (stage === "senior" || stage === "younger")) {
    result.conflicts.push(upper ? "Requires a later year of college" : "Requires current college enrollment");
  } else if (stage === "graduate" && !graduate && !mixed && !alternatives && (yearRequired || upper || /\bundergraduates?\b/.test(s))) {
    result.conflicts.push("For undergraduate study");
  } else if (stage !== "graduate" && !undergrad && !school && /^(?:only |current |full-time )*(?:graduate|doctoral|master['’]s) students?\b/.test(s)) {
    result.conflicts.push("For graduate students");
  } else if (stage === "senior" && (hsSenior || (school && band?.[2] === "12")) && !/seniors? (?:are )?(?:not eligible|ineligible|excluded|cannot)/.test(s)) {
    result.strengths.push("Includes high school seniors");
  } else if (stage === "transfer" && transfers) {
    result.strengths.push("Transfer route listed");
  } else if (stage === "college" && undergrad && !transferOnly && !school && !first && !transfers) {
    if (upper || /\b(?:sophomore|junior|senior) (?:year|standing)\b/.test(s)) result.checks.push("Required college year or completed credits");
    else if (current || /\bundergraduates?\b/.test(s)) result.strengths.push("Undergraduate route listed");
    else result.checks.push("Eligible academic program and class year");
  } else if (stage === "graduate" && /\bgraduate students?\b/.test(s) && !/\b(?:ineligible|excluded|cannot|not eligible)\b/.test(s)) {
    result.strengths.push("Graduate students listed");
  } else if (needsStage && !row.tags.includes("transfer")) {
    result.checks.push("Confirm your year and enrollment route");
  }
}

function extraChecks(row: MeritListing, result: Gates) {
  const { checks } = result;
  const has = (tag: string) => row.tags.includes(tag);
  const s = row.eligibility.toLowerCase();
  if (row.type === "college-program") checks.push("Admission or enrollment at " + row.provider);
  if (row.type === "college-program" && /\b(?:already admitted by|early (?:action|decision))\b/i.test(s + " " + row.deadline)) {
    checks.push("Earlier admission application or decision deadline");
  }
  if (/\b(?:court-ordered|probation or parole)\b/.test(s)) checks.push("Court supervision history and required documentation");
  if (/\b(?:by application|already (?:earned|completed)|must have (?:earned|completed))[^.]{0,50}\d+ (?:college |transferable )?(?:credits|hours)\b/.test(s)) checks.push("Credits and coursework completed before applying");
  if (/\b(?:student visa|valid [a-z]-?1 visa|visa holders?)\b/.test(s)) checks.push("Residency and student visa options");
  if (/\b(?:took time off|did not start college|gap after high school)\b/.test(s)) checks.push("Required break between high school and college");
  if (has("honors-application")) checks.push("Honors program application");

  if (!has("region-restricted")) {
    if (/\b(?:residents of [a-z]+|applicants elsewhere|member referral|the state they represent)\b/.test(s) && !row.tags.some(t => t.startsWith("state:"))) {
      checks.push("Residence rules and any alternative routes");
    } else if (has("school-restricted") || has("public-school") || (has("regional") && !row.tags.some(t => t.startsWith("state:"))) ||
        /\b(?:district|count(?:y|ies)|zip codes?|service area|participating schools?)\b/.test(s) ||
        row.tags.some(t => t.startsWith("region:"))) {
      checks.push("Local school, district or service area");
    } else if (has("nonresident") || /\b(?:out[- ]of[- ]state|non-?residents?|in[- ]state tuition)\b/.test(s)) {
      checks.push("Resident or nonresident tuition status");
    }
  }
  if (has("need-required") || has("fafsa-required") || has("financial-aid-form")) {
    const form = has("fafsa-required") ? "FAFSA" : has("financial-aid-form") ? "financial aid forms" : "";
    checks.push(has("need-required") ? "Demonstrated financial need" + (form ? " and " + form : "") : "Check which " + form + " rules apply");
  }
  if (has("nomination") || has("nominator") || has("endorsement-route") || has("self-nomination")) {
    checks.push(has("self-nomination") ? "Nomination steps, including the self-nomination option" : "Who can nominate or endorse you and by when");
  }
  if (has("invitation-only") || has("invitation-required") || /\b(?:by invitation only|invited applicants only)\b/.test(s)) {
    checks.push("Invitation to apply or compete");
  }
  if (has("team") || /\b(?:in (?:groups|teams)|teams? (?:may|must)|whole team|teams? of (?:[2-9]|two|three|four|five))\b/.test(s)) checks.push("Individual or team entry rules");

  if (has("fee")) checks.push("Entry fee or waiver");
  if (/\b(?:professionals (?:adding|pursuing|earning)|licensed professionals?|practicing professionals?|already licensed)\b/.test(s)) checks.push("Prior professional experience or credential");
  if (/\b(?:worked|served) (?:with|for|at) [^.]{0,50}(?:semesters?|years?|months?)\b/.test(s)) checks.push("Prior work or service and how long it lasted");
  if (has("service-obligation")) checks.push("Required service commitment");
  if (has("test-required") && !has("score-threshold")) checks.push("Required test scores");
  if (has("local-route") || (!has("region-restricted") && /\b(?:via|through|join) (?:an? )?(?:local|regional) (?:chapter|branch|program)\b/.test(s + " " + row.apply.toLowerCase()))) checks.push("Local chapter or qualifying round");
  if (has("first-generation") || /\bfirst[- ]generation (?:college )?(?:students?|freshm[ae]n)\b/.test(s)) checks.push("First-generation student definition");
  const ages = s.match(/\bages? (\d{1,2})\s*(?:through|to|[-–])\s*(\d{1,2})\b/);
  if (ages) {
    checks.push("Age " + ages[1] + " to " + ages[2] + " on the sponsor’s cutoff date");
  } else if (!has("age-18") && /\b(?:ages?|aged|younger than|older than) \d{1,2}\b|\b(?:under|at least) [1-9]\d(?:\.|,| and |$)|\b(?:[1-9]\d)\b(?: years? old| or (?:older|younger)| at (?:entry|application)| (?:when|by|on) )/.test(s)) {
    checks.push("Age on the sponsor’s cutoff date");
  }
  if (!has("membership") && !has("family-membership") && /\b(?:active members?|members? in good standing|dues-paying|paid members?|membership (?:is )?required|must (?:join|belong))\b/.test(s)) {
    checks.push("Membership and good-standing rules");
  }
  if (!has("family-membership") && (has("foreign-service-family") || /\b(?:active[- ]duty parent|parent (?:must|works)|stepchildren of|parent or grandparent)\b/.test(s) || /\b(?:dependents?|children|grandchildren|spouses?) (?:or (?:children|grandchildren|dependents?) )?of\b|\b(?:military dependents?|dependent children)\b/.test(s))) {
    checks.push("Qualifying family relationship and any exclusions");
  } else if (/\b(?:employees? (?:of|at|with)|active duty|veterans?|military service|military personnel)\b/.test(s) &&
      !/\b(?:ineligible|not eligible|cannot apply|excluded)\b/.test(s)) {
    checks.push("Employment or service eligibility");
  }
  if (has("women") || /\b(?:women|girls|female students|male students|men only|identify as female)\b/.test(s)) checks.push("Gender eligibility or preferences");
  if (/\b(?:tribal|tribe|descent|ancestry|heritage|latino|latina|hispanic|black students|african american|native american)\b/.test(s)) checks.push("Community or family background criteria and preferences");
  if (!has("disability") && /\b(?:learning disability|documented disability|students with disabilities|diagnosed with)\b/.test(s)) checks.push("Disability or diagnosis criteria");
  if (/\b(?:clearance|background screening|background check)\b/.test(s)) checks.push("Background screening or clearance");
  if (/\b(?:amateurs?|professionally published|professional publication)\b/.test(s)) checks.push("Amateur status or publication limits");
  if (/\b(?:gold medal|qualifying round|regional winner|elected or appointed|state finalists?)\b/.test(s)) checks.push("Prior qualification or leadership role");

  if (!row.tags.some(tag => tag.startsWith("major:")) && /\b(?:to study [^.]{1,80}(?:related field|related major)|qualifying majors?|eligible majors?|majoring in|pursuing [^.]{0,50} careers?|planning (?:an? )?careers? in|planning (?:an? )?[^.]{0,32} career|qualify alongside|career plan|skilled trade|technical training|training for|apprenticeship program)\b/.test(s)) {
    checks.push("Eligible field of study or career plans");
  }
  if (row.minGpa == null && /\b(?:[0-4]\.\d{1,2}.{0,25}\bgpa|gpa.{0,24}[0-4]\.\d{1,2})\b/.test(s)) checks.push("Which GPA and grading scale count");
  if (/\b(?:must attend|in[- ]person attendance|attendance (?:is )?required|must travel)\b/.test(s) && /\b(?:travel|in person|on[- ]site|conference|convention|ceremony)\b/.test(s)) {
    checks.push("Travel or event attendance conditions");
  }
  if (/\b(?:must|need to) (?:submit|provide|create)|\b(?:submit|upload|create|design)\b/i.test(row.apply) &&
      /\b(?:working prototype|original (?:offline )?app|documentary|business plan|research paper|full manuscript)\b/i.test(row.apply) &&
      !has("research-required") && !has("portfolio") && !has("video")) checks.push("Time to complete the project");
  if (has("audition") || has("portfolio") || has("research-required") || has("video") || has("video-essay") || has("creative-work")) {
    const work = [has("audition") && "audition", has("portfolio") && "portfolio", has("research-required") && "research",
      (has("video") || has("video-essay")) && "video"].filter(Boolean);
    checks.push("Time to prepare the " + (work.join(" or ") || "creative submission"));
  }
}

/** A strength describes a single published criterion, never a prediction of selection. */
export function priorityGates(row: MeritListing, profile: Profile, stage: Stage, today: string): Gates {
  const match = matchListing(row, profile);
  const result: Gates = {
    conflicts: match.verdict === "no" ? [...match.reasons] : [],
    checks: match.verdict === "check" ? [...match.reasons] : [],
    strengths: [],
  };
  if (profile.citizenship === "international" && match.verdict !== "no" &&
      /\binternational (?:and transfer )?(?:applicants?|students?) (?:are )?(?:excluded|ineligible|not eligible|cannot apply)\b/i.test(row.eligibility)) {
    result.conflicts.push("International applicants excluded");
    result.checks = result.checks.filter(reason => reason !== "Whether international students can apply");
  }
  openingGate(row, today, result);
  stageGate(row, stage, result);
  if (result.conflicts.length) return { ...result, strengths: [] };

  if (profile.state && row.tags.includes("state:" + profile.state)) result.strengths.push(profile.state + " residency matches");
  if (profile.citizenship && (row.citizenship === "citizen" || row.citizenship === "citizen-or-pr" ||
      row.tags.includes("international-only") || row.tags.includes("us-citizen-only"))) {
    result.strengths.push("Citizenship status matches");
  }
  if (profile.gpa !== null && row.minGpa != null && row.gpaScale === "uw" && profile.gpa >= row.minGpa) {
    result.strengths.push("Meets the unweighted GPA minimum");
  }
  if (row.tags.includes("automatic-consideration") && !row.tags.includes("separate-application")) {
    result.strengths.push("Automatic consideration");
  }

  // Test-optional and alternative-route listings use the same catalog tags
  // as strict requirements. Keep the check without implying a mandate.
  if (row.tags.includes("test-optional") && row.tags.includes("score-threshold")) {
    result.checks = result.checks.map(reason => reason.startsWith("Required SAT") ? "Which award tier uses test scores" : reason);
  }
  if (row.tags.includes("transfer") && /(?:high school seniors?|first[- ]year|freshm[ae]n|continuing)/i.test(row.eligibility)) {
    result.checks = result.checks.map(reason => reason === "Transfer admission and prior college credits" ? "Entry route and any prior credit rules" : reason);
  }
  if (row.tags.includes("athletics") && /arts|leadership|sciences/i.test(row.eligibility)) {
    result.checks = result.checks.map(reason => reason === "Playing a sport" ? "Sport eligibility if using the athletics route" : reason);
  }
  extraChecks(row, result);
  return result;
}
