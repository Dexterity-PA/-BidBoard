import { STATE_PROGRAMS } from "./state-programs";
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
  // Additional state comparisons
  ["AK", "S026", "S9206", "Does class standing change the plan?",
    "The Alaska Performance Scholarship uses required coursework plus a qualifying GPA or test score. The UA Scholars Award starts with your school’s junior class ranking and works only within the University of Alaska system. Ask about designation before senior fall and track the university admission deadline separately from the APS filing deadline."],
  ["AR", "S017", "S018", "Should I wait for a higher test score before applying in Arkansas?",
    "The Arkansas Academic Challenge Scholarship has several qualifying routes, including a Diploma of Merit. The Governor’s Distinguished Scholarship requires a 3.5 GPA and a 32 ACT or 1410 SAT. If you earn a qualifying score after applying in SAMS, submit a new application before the earlier Distinguished deadline."],
  ["CT", "S8808", "O1059", "Who needs to submit my Connecticut essay?",
    "For the Quintin Johnstone Statewide High School Essay Contest, arrange a school sponsor or homeschool parent before you draft. Leave identifying details out of the essay. The Hill-Stead Student Essay Prize lets students in grades 10 through 12 enter directly and asks for identifying information alongside an interpretation of a listed artwork."],
  ["DC", "S9203", "S9204", "Do you need a partner college match?",
    "The DC CAP University Partner Scholars Program requires separate college applications and funds only your matched partner. The Educational Recognition Award gives eligible women a wider choice, including trade schools. Ask your counselor to verify your class standing and send the recommendation form to two people before the January deadline."],
  ["DE", "S9200", "S9201", "Will your award follow you out of Delaware?",
    "The Charles L. Hebner Memorial Scholarship can travel to an accredited college outside Delaware. The Career-Based Scholarship requires an eligible major at a Delaware college and a FAFSA. If you are comparing offers, check the exact business concentration and campus before you include workforce funding in your budget."],
  ["HI", "S8106", "O2714", "How do business plans and service experience affect your options?",
    "The Fukunaga Scholarship asks for a business career plan tied to Hawaiʻi or the Pacific Islands and a FAFSA summary. The HMSA Kaimana Scholarship Program looks for school involvement and service. If you graduate in 2027 and qualify for both, request your two Kaimana letters while preparing Fukunaga materials."],
  ["LA", "S010", "S011", "How does a higher ACT score change my TOPS options?",
    "For the standard school route, TOPS Honors and TOPS Excellence both require a 3.50 core GPA. Honors uses an ACT score of 27 while Excellence requires 31. Check your highest qualifying single test and ask your counselor to verify the 19 core units before you count on either award."],
  ["MA", "S027", "S8701", "Can I use two MCAS awards at once?",
    "The John and Abigail Adams Scholarship uses your first MCAS attempts and district ranking. The Stanley Z. Koplik Certificate of Mastery also requires accomplishments in two subjects. Ask the school coordinator to verify your records and request the Koplik application early. You can earn both honors but use only one tuition credit."],
  ["ME", "S109", "S8710", "Which Maine scholarship asks for four references?",
    "Clyde Russell requires four letters covering different parts of your record. The Mitchell Scholarship asks for one recommendation and the financial aid offer from your first-choice college. Request the Russell letters early, then mark the separate Mitchell dates for your application and financial aid letter."],
  ["MN", "S8526", "O1164", "Does your campus or your membership determine where to apply?",
    "Ask each prospective college whether it funds the Minnesota Academic Excellence Scholarship in your strongest subject and when it accepts applications. For the Minnesota Corn College Scholarship, check your Minnesota Corn Growers Association membership and prepare to explain your agricultural career plans before the January 10 deadline."],
  ["MT", "S025", "S8200", "Which Montana application needs test scores?",
    "The MUS Honor Scholarship uses class ranking and ACT or SAT results to award tuition waivers. The Montana STEM/Healthcare Scholarship checks math and science coursework and requires an approved major. If you qualify for both, ask your counselor for both certifications and upload your campus acceptance with each application."],
  ["NE", "S8410", "S8411", "Which college choices keep these awards available?",
    "The Susan T. Buffett Scholarship requires a listed Nebraska public college and a Student Aid Index below 10,000. The Loren Eiseley Memorial Scholarship accepts evidence of admission to an accredited college or university. If your shortlist includes private colleges, save your acceptance letter and start reading Eiseley’s essays."],
  ["NH", "S8720", "S8721", "Does a New Hampshire high school establish eligibility?",
    "The Impact of a School Counselor Scholarship asks for a New Hampshire high school and proof of postsecondary enrollment. The Governor’s Scholarship also tests residency and Pell eligibility. Ask campus financial aid how it verifies residency before relying on the higher New Hampshire Scholar amount."],
  ["NJ", "S031", "S8800", "Should I use my high school rank or my college transcript?",
    "NJ STARS starts with your exact high school rank and a degree at your home county college. NJ STARS II checks your associate degree GPA and family income when you transfer. Ask the four-year school whether it participates in TAG and send your final transcript after admission."],
  ["NM", "S8306", "S019", "When do your grades start to count?",
    "New Mexico Scholars looks at high school rank or entrance scores and family income. The Legislative Lottery Scholarship depends on college credits and grades. Before registering, ask your financial aid office which courses count and whether you qualify for tuition support during your first semester."],
  ["NV", "S013", "S9208", "Which steps are your responsibility?",
    "For the Governor Guinn Millennium Scholarship, traditional Nevada high schools report eligible graduates, who must then acknowledge the award. The David and Laura Miceli Nevada Scholarship requires a separate DAR application. Gather signed service records early and check that at least 40 volunteer hours fall within the year before you submit."],
  ["OR", "O1002", "O1003", "Which Ford application matches your transfer plans?",
    "Ford Transfer Scholars Program applicants must be under 25 and ready to transfer from community college to a four-year program in the fall. The Ford Opportunity Scholars Program also serves parents of any age and adults 25 or older. Check your age on March 1 and choose one Ford application."],
  ["RI", "S8730", "S8731", "Do I have to be applying to college already?",
    "Transform RI invites Rhode Island residents from all four years of high school to propose a project. The Environmental Studies Scholarship requires a Rhode Island resident already applying to, accepted by or enrolled in college. For the environmental award, arrange separate submissions from a parent and a reference."],
  ["SD", "S8404", "S023", "Can you receive both scholarships if you graduate early?",
    "Jump Start can pay $1,500 if you finish public high school in three years or less. The South Dakota Opportunity Scholarship has separate test and coursework routes. Ask your counselor to check both before scheduling senior classes, since even part of a fourth year rules out Jump Start."],
  ["WV", "S014", "S9103", "Does a science major qualify me for both West Virginia programs?",
    "Apply for the PROMISE Scholarship and file the FAFSA by March 1 even if you plan to retest. The WV STEM Scholarship has a separate application and requires qualifying work in West Virginia. Check the occupation list before accepting funding because a biology degree can qualify while a health care job cannot."],
  ["WY", "S024", "S8206", "Can I use a Wyoming award outside the state?",
    "The Hathaway Scholarship requires an eligible Wyoming college and uses academic tiers. The Wanna Ride Scholarship accepts training outside Wyoming if you can explain a real connection to the state. For an apprenticeship, ask your employer for a letter and line up two adult references outside your family."],
];

export const STATE_GUIDES = NOTES.sort(([a],[b])=>a.localeCompare(b,"en")).map(([code, a, b, heading, intro]) => {
  const name = STATES.find(([key]) => key === code)![1];
  const slug = name.toLowerCase().replaceAll(" ", "-");
  const path = "/scholarships/by-state/" + slug;
  const awards = LISTINGS.filter(l => stateTags(l).includes(code));
  const examples = awards.filter(l => l.id === a || l.id === b);
  const title = name + " scholarships";
  const programs = STATE_PROGRAMS.get(code)!;
  const description = "Compare " + name + " statewide and local scholarships, deadlines and award amounts. " + heading;
  return { code, name, slug, path, awards, examples, heading, intro, title, description, programs };
});
export function stateGuide(slug: string) {
  return STATE_GUIDES.find(g => g.slug === slug);
}

export function orderLocal(rows: MeritListing[], today = expiredBeforeDate()) {
  return [...rows].sort((a,b) => deadlineOrder(a,today) - deadlineOrder(b,today) ||
    (a.deadlineDate ?? "9999").localeCompare(b.deadlineDate ?? "9999") || a.name.localeCompare(b.name, "en"));
}
