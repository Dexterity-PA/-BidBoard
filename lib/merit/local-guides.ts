import { LISTINGS, stateTags, type MeritListing } from "./catalog";
import { STATES } from "./match";
import { deadlineOrder, expiredBeforeDate } from "./deadline-status";

// Each guide answers a location-specific question using two linked catalog entries.
// Keep the map for areas without an editorial guide. Never generate empty state pages.
const NOTES: [string, string, string, string, string][] = [
  ["AL", "C1515", "C1528", "Starting college or transferring?",
    "UAB’s Transfer Presidential award looks at transferable credits from an Alabama community college. Shelton State’s Academic Excellence awards use your high school GPA and ACT score. Count credits earned after graduation separately before comparing the two."],
  ["AZ", "W001", "O1805", "How long have you lived in Arizona?",
    "Flinn looks for two full years of Arizona residency before university entry. The Arizona CPA Foundation asks where you live now and where you plan to study accounting. Check those dates against your move and enrollment records."],
  ["CA", "C313", "P430", "Does your address fall in the right district?",
    "California residency is one part of UC San Diego’s Chancellor’s Scholarship review. The Rotary speech contest uses a smaller boundary in San Diego and the Imperial Valley. Check the club district for your address before preparing a speech."],
  ["CO", "O909", "C1417", "Will your major or your campus matter?",
    "Standing Pines looks for Colorado students pursuing civil engineering. Colorado State’s resident Green and Gold award is tied to full-time first-year study on the main campus. Verify the exact program and campus on your admission letter."],
  ["ID", "C604", "C1432", "Which credits count after high school?",
    "Boise State sets a limit on semester credits earned after high school for its resident Dean’s and Presidential awards. Go Idaho! has its own first-year rules, including guidance for homeschool students. Separate dual enrollment from later coursework on your transcript."],
  ["KY", "C1501", "C1526", "Which Kentucky credential can you document?",
    "UK’s Trustees award requires a qualifying KCTCS associate degree. Thomas More recognizes participation in specific Governor’s programs. Ask for a degree completion date or a program letter before requesting supporting documents."],
  ["MO", "C811", "C1002", "Are you entering as a transfer or a freshman?",
    "Mizzou’s transfer awards cover full-time study in Columbia toward a first bachelor’s degree. SEMO Promise is a fall freshman route with a Pell Grant requirement. Verify your admission category before comparing award amounts."],
  ["MS", "C407", "O1065", "Which grade levels can participate?",
    "Mississippi State’s National Recognition award considers selected incoming freshmen with College Board recognition. The state treasury’s art contest reaches school students through grade 12. Check your grade division and how the prize is paid."],
  ["NC", "C056B", "O1603", "Does eligibility depend on your high school?",
    "The Winchester award pairs Transylvania County residency with graduation from Brevard or Rosman High School. At UNC Greensboro, check admission to Global Honors before pursuing the Reynolds Scholarship."],
  ["NY", "C125", "C1714", "Tuition residency or campus housing?",
    "Macaulay’s tuition scholarship depends on meeting CUNY’s New York residency rules for in-state tuition. SUNY Potsdam’s first-year merit program for New York students also looks at living on campus. Compare commuting and residence hall plans before estimating costs."],
  ["OH", "C1605", "O1915", "Check your campus and your home county",
    "Kent State’s Academic Achievement Award specifies the Kent Campus and Ohio residency for tuition purposes. The Elaine Laughlin Scholarship uses Shelby County residence. Confirm both locations even if your mailing address and school district differ."],
  ["OK", "S104", "C1067", "Which school and test record will count?",
    "Oklahoma’s Academic All-State program looks for public high school seniors. Northeastern State’s resident tuition waivers use a combination of grades and scores. Check the recognition criteria separately from the tuition waiver bands."],
  ["PA", "C957", "O1161", "Does the sponsor check your school as well as your home?",
    "Drexel’s Liberty Scholars program looks for a Philadelphia home address. Lancaster County’s conservation scholarship considers both residence and schooling in the county, with options for private and home schools. Check both addresses when you apply."],
  ["SC", "C118", "O1005", "How local is a Lowcountry scholarship?",
    "The Agresta award combines Beaufort County residence with graduation from a Hilton Head Island high school. The University of South Carolina’s resident scholar awards use a statewide pool. Check the school boundary even if you live in the right county."],
  ["TN", "C1512", "C1513", "Is Phi Theta Kappa membership enough?",
    "Tennessee Tech offers a transfer scholarship for qualifying Phi Theta Kappa members from Tennessee community colleges. Its All-Tennessee Academic Team award also calls for selection by your college. Ask the chapter adviser which documentation you can supply."],
  ["TX", "P501", "O1207", "Which part of your school history matters?",
    "Dell Scholars checks participation in an approved college readiness program in grades 11 and 12. Schnase Scholars looks at family college history and residence in the Rio Grande Valley. Check your program record and county before preparing either application."],
  ["UT", "C612", "C1404", "How do dual enrollment credits affect your options?",
    "Utah Valley includes resident seniors who earned college credits before graduation in its freshman merit program. Southern Utah’s resident program lists age and campus limits. Check your student classification and where you plan to attend."],
  ["VA", "O1013", "O1601", "Which Northern Virginia communities qualify?",
    "The Buynak award is for Arlington residents. The Chu and Piper technical education award also reaches Alexandria and Falls Church, with a separate career program requirement. Check the city or county and the type of credential you expect."],
  ["VT", "O1706", "O1710", "Can a work address help you qualify?",
    "The Jean Andrews nursing award considers Vermont residents who live or work in Addison County. The Kinney scholarship uses residence in Caledonia, Essex or Orleans County. Keep work and home addresses separate when checking health programs."],
  ["WA", "C620", "O860", "What counts as community involvement?",
    "Washington State’s Pullman Crimson Awards use an academic record. The Center for Quality Communities looks for civic service and leadership. Identify a local project and the person who saw your work before checking the community selection process."],
  ["FL", "C2234", "C2241", "Which University of North Florida award fits?",
    "Compare your academic record with UNF’s resident merit bands first. Osprey Access has a different test for eligibility. Check your school’s Title I designation and your Pell Grant eligibility before including it in your plan."],
  ["GA", "C2230", "O1158", "Who should start a nomination?",
    "High school seniors pursuing Georgia’s Military Service Scholarship at UNG need a state legislator’s nomination. The Georgia Foundation for Agriculture also has a college route for sophomores and juniors. Confirm your year in school and find the right contact early."],
  ["IL", "C2078", "O2385", "Which Illinois school counts?",
    "Western Illinois University’s AIM HIGH programs check high school graduation in Illinois and current state residence. The Cullinan award is specific to Richwoods High School. Confirm the exact school on your transcript before requesting recommendations."],
  ["IN", "O2364", "O2397", "Start with your graduating school",
    "Monroe County’s school foundation has a route for art and architecture students across its school corporation. The Jodi MacDonald award focuses on future educators at Pike High School in Indianapolis. Check the school system as well as your planned major."],
  ["IA", "C2091", "O2413", "Does a border county qualify?",
    "Iowa State’s first-year awards include a route for Iowa students. The Keokuk Area Community Foundation also reaches parts of Illinois and Missouri. Verify both your school and your home address against its service area."],
  ["KS", "C2067", "O2403", "Does the award follow your school or your county?",
    "KU’s Hixson award looks for Kansas residents graduating from Kansas high schools who have faced significant obstacles. The 15th Judicial District scholarship uses a list of seven counties. Check your county before gathering supporting documents."],
  ["MD", "C2101", "C2129", "Which upper-level courses are you entering?",
    "Towson has a route for Maryland residents entering at least their junior year in mass communication. Salisbury’s DelliGatti scholarship covers juniors and seniors in pre-med. Confirm your standing with the department after any transfer credits post."],
  ["MI", "C2068", "O2390", "Do both your school and your home need to be in Detroit?",
    "The Coleman A. Young Foundation checks Detroit residence and high school graduation in the city. The Nyitray award at Monroe County Community College instead lists Monroe and Washtenaw counties. Compare each location rule with your current address."],
  ["ND", "C2056", "C2061", "Which year of college qualifies?",
    "At Valley City State, AgCountry is for upperclass business students concentrating in agribusiness. The Kautzmann award is for elementary education seniors. Ask your department to confirm your class standing for the award year."],
  ["WI", "O2391", "O2393", "Should you check your team or your school?",
    "The Kabanica award checks Wisconsin Youth Soccer Association membership for the season. Eau Claire Energy Cooperative lists specific participating schools and a technical college route. Confirm the organization your family or team belongs to before applying."],
];

export const STATE_GUIDES = NOTES.sort(([a],[b])=>a.localeCompare(b,"en")).map(([code, a, b, heading, intro]) => {
  const name = STATES.find(([key]) => key === code)![1];
  const slug = name.toLowerCase().replaceAll(" ", "-");
  const path = "/scholarships/by-state/" + slug;
  const awards = LISTINGS.filter(l => stateTags(l).includes(code));
  const examples = awards.filter(l => l.id === a || l.id === b);
  const title = name + " scholarships";
  const description = "Compare " + name + " scholarship deadlines, award amounts and location rules. " + heading;
  return { code, name, slug, path, awards, examples, heading, intro, title, description };
});
export function stateGuide(slug: string) {
  return STATE_GUIDES.find(g => g.slug === slug);
}

export function orderLocal(rows: MeritListing[], today = expiredBeforeDate()) {
  return [...rows].sort((a,b) => deadlineOrder(a,today) - deadlineOrder(b,today) ||
    (a.deadlineDate ?? "9999").localeCompare(b.deadlineDate ?? "9999") || a.name.localeCompare(b.name, "en"));
}
