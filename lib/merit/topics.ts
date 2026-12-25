import { admitsInternational, byActivity, byField, byRegion, hasActivity, hasField } from "./interests";
import { publicPrograms, statewidePrograms } from "./state-programs";
import { schoolUse } from "./college-use";
import { coverageHint, LISTINGS, type MeritListing, type MeritType } from "./catalog";
import { deadlineOrder, expiredBeforeDate } from "./deadline-status";

export type ScholarshipTopic = {
  slug: string;
  title: string;
  description: string;
  introduction: string;
  guidance: string[];
  includes: (listing: MeritListing) => boolean;
};

// These collections use catalog classifications, never keyword matches on eligibility.
// They describe possible routes, not a promise that an applicant qualifies or will win.
export const SCHOLARSHIP_TOPICS: ScholarshipTopic[] = [
  {
    slug: "college-merit-scholarships",
    title: "College merit scholarships",
    description: "Compare college merit scholarships, from automatic academic awards to competitive full-tuition programs. See eligibility, application routes and deadlines.",
    introduction: "Start with the colleges you might attend. This collection brings together institutional merit programs, including automatic academic awards, honors scholarships and competitive named scholarships. Some programs also consider financial need.",
    guidance: [
      "Compare the scholarship deadline with the admission deadline. A college may require an earlier application for scholarship consideration.",
      "Check whether the award needs a separate application, an honors application or a nomination. Admission alone does not cover every route.",
      "Read the award amount and renewal rules together. A four-year total differs from an annual award, and the largest award may go to only a few students.",
    ],
    includes: (listing) => listing.type === "college-program",
  },
  {
    slug: "outside-scholarships",
    title: "Outside scholarships",
    description: "Find scholarships from foundations, companies and community organizations. Compare award amounts, residency requirements, eligibility and application deadlines.",
    introduction: "Outside scholarships come from independent sponsors. Some still require you to attend a particular college. The catalog includes national, state and local opportunities, with different requirements for residency, school year, interests and financial need.",
    guidance: [
      "Check location and school-year requirements before starting an application. A familiar sponsor name does not mean every student can apply.",
      "Look for membership, employer or partner-organization requirements in the eligibility details.",
      "Before counting an award toward college costs, ask your college how outside scholarships interact with its financial aid package.",
    ],
    includes: (listing) => listing.type === "scholarship",
  },
  {
    slug: "scholarship-competitions",
    title: "Scholarship competitions",
    description: "Explore student competitions with scholarships or prizes, including writing, research, arts and other contests. Check entry rules, award amounts and deadlines.",
    introduction: "Some opportunities reward a piece of work, a project or a competition entry. This collection includes contests with scholarships or prizes. Read the award details to distinguish college funding from cash prizes and other recognition.",
    guidance: [
      "Check age, grade, location and individual-versus-team rules before choosing a contest.",
      "Read the official submission format, originality rules and any restrictions on outside assistance.",
      "Allow time for local or regional qualifying rounds when the competition requires them. The national deadline may not be your first deadline.",
    ],
    includes: (listing) => listing.type === "competition",
  },
  {
    slug: "full-tuition-scholarships",
    title: "Full-tuition and full-ride scholarships",
    description: "Compare programs with awards covering up to full tuition or more. See exactly what each award covers, who can apply and how scholarship selection works.",
    introduction: "These programs list an award that can cover full tuition or more. Full tuition does not necessarily include housing, meals, fees or other expenses. Some programs offer a range of awards, so the maximum shown is not a guarantee for every recipient.",
    guidance: [
      "Compare the listed benefits with the college's full cost of attendance. Read the details instead of treating full tuition and full ride as interchangeable.",
      "Check whether the top award requires an additional application, interview or nomination.",
      "Confirm how many years the award lasts and what you must do to renew it. Check the official source for current coverage and conditions.",
    ],
    includes: (listing) => Boolean(coverageHint(listing)),
  },
  {
    slug: "automatic-merit-scholarships",
    title: "Automatic merit scholarships",
    description: "Find college programs with automatic scholarship consideration. Check admission deadlines, academic requirements and which awards need extra applications.",
    introduction: "These college programs include an automatic-consideration route in the catalog. Automatic consideration means the college can review you through an existing application process. It does not necessarily mean an award is guaranteed, and a program's larger scholarships may have extra requirements.",
    guidance: [
      "Read the application section to see which awards are automatic and which require an extra step.",
      "Check the admission date required for merit consideration, including any earlier priority deadline.",
      "Where GPA or test scores affect an award, check the college's current calculation method and test policy.",
    ],
    includes: (listing) => listing.type === "college-program" && listing.tags.includes("automatic-consideration"),
  },
  {
    slug: "national-scholarships",
    title: "National scholarships",
    description: "Browse national scholarship programs and compare award amounts, eligibility, application requirements and deadlines using links to official sources.",
    introduction: "Explore outside scholarships classified as national programs in the catalog. National reach does not mean universal eligibility: an award may still require a particular school year, citizenship status, interest, financial situation or organization affiliation.",
    guidance: [
      "Start with the eligibility section and confirm every requirement on the provider's website.",
      "Check whether financial need, a partner organization or a particular field of study is part of selection.",
      "Plan for recommendations, transcripts and interviews where required. Do not rely on the final application deadline alone.",
    ],
    includes: (listing) => listing.type === "scholarship" && listing.tags.includes("national"),
  },
  {
    slug: "international-student-scholarships",
    title: "International student scholarships and contests",
    description: "Explore catalog programs marked as open to international students. Compare college merit awards and other opportunities, with eligibility and official links.",
    introduction: "This collection includes programs marked as accepting international students in the catalog. Country, residency, school location and admission requirements can still narrow eligibility. Use each listing as a starting point and confirm your circumstances with the provider.",
    guidance: [
      "Check whether eligibility depends on citizenship, current residence, school location or admission to a particular college.",
      "Read the funding details carefully, including covered expenses and any financial-need forms required by the institution.",
      "Confirm the current application route and deadline directly with the provider if its international-student rules are unclear.",
    ],
    includes: admitsInternational,
  },
  {
    slug: "stem-scholarships",
    title: "STEM scholarships and competitions",
    description: "Find science, technology, engineering and math opportunities tagged STEM in the catalog. Compare college awards, outside scholarships and student competitions.",
    introduction: "Browse programs tagged STEM in the catalog, including college awards, outside scholarships and competitions. Some focus on an intended major; others require research, a project or a competition entry. Requirements differ by program.",
    guidance: [
      "Check the specific majors or subjects accepted. A STEM label does not mean every STEM field qualifies.",
      "Distinguish awards for incoming students from programs requiring college enrollment or completed research.",
      "For project-based opportunities, review the required materials and entry rules before committing to a submission.",
    ],
    includes: (listing) => listing.tags.includes("stem"),
  },
  {
    slug: "transfer-scholarships",
    title: "Scholarships for transfer students",
    description: "Find transfer scholarships at U.S. colleges. Compare required college credits, transfer GPA, Phi Theta Kappa membership and application deadlines.",
    introduction: "Moving from a community college or another university? Start with the credits you will have when you enroll. A college may base your award on transferable coursework, a completed associate degree or membership in Phi Theta Kappa.",
    guidance: [
      "Request a credit evaluation. A course that counts toward your current degree may not count toward a scholarship minimum at the new campus.",
      "Ask which grades count and whether spring grades can raise your award. The GPA for renewing an award may differ from the entry threshold.",
      "Check whether a Phi Theta Kappa award can be combined with general transfer merit. If membership is required, request proof from your chapter before you leave.",
    ],
    includes: (listing) => listing.tags.includes("transfer"),
  },
  {
    slug: "arts-scholarships",
    title: "Arts scholarships and competitions",
    description: "Find visual arts, music, design and film scholarships. Compare portfolio requirements, audition dates and awards open to students outside an arts major.",
    introduction: "An audition can earn a tuition award, a stipend or a semester of lessons. For visual work, a contest prize and a college portfolio scholarship can have very different terms. Look for the kind of support you need first.",
    guidance: [
      "Check whether you must declare a major or join an ensemble to keep the award.",
      "Make a separate checklist for the portfolio portal, including formats, file sizes and whether a live audition is required.",
      "Before submitting a film or artwork, read the exhibition and licensing terms. Confirm permission for any music, images or collaborators in your work.",
    ],
    includes: (listing) => ["arts", "film", "major:art", "major:music", "major:arts"].some((tag) => listing.tags.includes(tag)),
  },
  {
    slug: "community-service-scholarships",
    title: "Community service scholarships",
    description: "Explore scholarships that recognize volunteer work and community service. Find out who can nominate you and what evidence of service to prepare.",
    introduction: "Start with a project you know well. Some awards look for long-term service, some for leadership in a local project, and some ask a school or organization to nominate you.",
    guidance: [
      "Write down dates, hours and the name of a supervisor who can confirm your role. Keep individual hours separate from a team total.",
      "Describe what changed for the people involved. A concrete result, such as students returning for a second tutoring session, can explain more than a job title.",
      "Check for a local nomination deadline or a service commitment during college before deciding to apply.",
    ],
    includes: (listing) => listing.tags.includes("service"),
  },
  {
    slug: "test-optional-merit-scholarships",
    title: "Test-optional merit scholarships",
    description: "Explore awards with test-optional routes. Check how colleges evaluate GPA, whether scores can raise an award and what to send with your application.",
    introduction: "These listings include a route where a student can be considered without a test score. Rules can change by award tier, entry year or applicant group. A college may ask for scores for its largest scholarships.",
    guidance: [
      "Find the score policy for the exact scholarship and entering class on the provider page.",
      "Ask which GPA the college uses. A recalculated core GPA may differ from both numbers on a high school transcript.",
      "If you plan to submit a later score, check the last accepted test date and whether the college revisits awards after admission.",
    ],
    includes: (listing) => listing.tags.includes("test-optional"),
  },
  {
    slug: "essay-scholarships",
    title: "Essay scholarships and contests",
    description: "Find scholarships and contests that ask for an essay or short response. Compare prompts, eligibility, entry rules and deadlines before you start writing.",
    introduction: "An essay can be the entire competition or one part of a larger application. Choose a prompt you can answer with specific details and check what else you need before drafting.",
    guidance: [
      "Read the current prompt on the official entry form. Save the exact word or character limit and any citation requirements.",
      "Check whether the sponsor requires anonymous judging, restricts outside editing or has rules about AI tools and previously published work.",
      "Look for a school nomination or recommendation requirement before spending time on a final draft.",
    ],
    includes: (listing) => ["essay", "essays", "short-essay"].some((tag) => listing.tags.includes(tag)),
  },
  {
    slug: "national-merit-scholarships",
    title: "National Merit college scholarships",
    description: "Compare college scholarships tied to PSAT or National Merit recognition. Check the required recognition level, first-choice designation and award coverage.",
    introduction: "A PSAT result, Semifinalist standing and Finalist standing are different milestones. Use this list to find colleges that recognize one of these milestones and see which one each program requires.",
    guidance: [
      "Check the recognition level required for the entering class. A Semifinalist award may have different terms from a Finalist package.",
      "Look for two separate dates, one for applying to the college and another for naming it as your first choice if required.",
      "Compare resident and nonresident benefits. A tuition waiver can leave fees, housing and meals to cover.",
    ],
    includes: (listing) => listing.type === "college-program" && listing.tags.includes("psat-route"),
  },
  {
    slug: "healthcare-scholarships",
    title: "Healthcare and nursing scholarships",
    description: "Find funding for nursing, dental hygiene, sonography and other health programs. Check accreditation, clinical training and enrollment rules.",
    introduction: "Start with your stage of training. An award for a student already in a clinical program may require a letter that a pre-nursing student cannot yet obtain.",
    guidance: [
      "Match your exact degree and accreditation to the sponsor’s requirements.",
      "Check whether you must have started clinical rotations by the deadline or by the award date.",
      "Ask about service commitments, including where you would work and for how long.",
    ],
    includes: (listing) => listing.tags.some(tag => /^major:(health-sciences|nursing|medicine|biomedical-engineering|biomedical-sciences)$/.test(tag)),
  },
  {
    slug: "engineering-merit-scholarships",
    title: "Engineering scholarships by major",
    description: "Compare undergraduate engineering awards, including scholarships for entering students and continuing majors. See accepted fields and application requirements.",
    introduction: "An engineering department and a professional society can support different parts of the same degree. Check the exact program name, especially for engineering technology and transfer pathways.",
    guidance: [
      "Compare your transcript’s major with each sponsor’s list of accepted disciplines.",
      "Check which accreditation, campus or student chapter the award requires.",
      "If a project is part of the application, describe the decisions and testing you handled yourself.",
    ],
    includes: (listing) => listing.tags.some(tag => /^major:(engineering|aerospace|mechanical-engineering|transportation|engineering-technology|biomedical-engineering)$/.test(tag)),
  },
  {
    slug: "business-scholarships",
    title: "Business, accounting and finance scholarships",
    description: "Browse scholarships for business, accounting, economics, marketing and finance students. Check degree requirements, courses and professional goals.",
    introduction: "A declared business major can open several routes. A professional association may also ask you to document accounting credits, a career plan or student membership.",
    guidance: [
      "Look for conditions tied to a specific major, business school or planned credential.",
      "Check when you need to complete any required courses. Courses in progress may count differently.",
      "For a career statement, connect a particular class, job or project to the role you want to pursue.",
    ],
    includes: (listing) => listing.tags.some(tag => /^major:(business|economics|accounting|finance|marketing)$/.test(tag)),
  },
  {
    slug: "agriculture-environment-scholarships",
    title: "Agriculture and environmental awards",
    description: "Explore scholarships and contests in agriculture, forestry, wildlife, conservation and the environment. Compare degree, residency and project rules.",
    introduction: "Some of these programs support students preparing for agricultural careers. Others reward conservation work or ask for a creative entry about the environment.",
    guidance: [
      "Check for a county, chapter, commodity group or family membership requirement.",
      "Compare broad environmental themes with the exact majors accepted by career scholarships.",
      "For a project entry, collect dates, images and permission to use any material you did not create.",
    ],
    includes: (listing) => listing.tags.some(tag => /^(agriculture|environment|major:(agriculture|natural-resources|forestry|environmental-science))$/.test(tag)),
  },
  {
    slug: "leadership-scholarships",
    title: "Student leadership scholarships",
    description: "Find awards that recognize leadership in schools, organizations and communities. Check nomination rules, interviews and service obligations.",
    introduction: "Start with a decision you made that affected other people. Applications often become easier to compare once you know which example you want to share and who can speak to it.",
    guidance: [
      "Find out if your role needs to be elected, appointed or tied to a particular organization.",
      "Ask a supervisor or teammate who saw you work to describe one specific contribution.",
      "Check whether the scholarship involves an interview, a campus cohort or service after enrollment.",
    ],
    includes: (listing) => listing.tags.some(tag => /^leadership$/.test(tag)),
  },
  {
    slug: "gpa-merit-scholarships",
    title: "GPA-based merit scholarship tables",
    description: "Find college awards with published GPA ranges or scholarship charts. Compare grade calculations, test scores, residency and renewal terms.",
    introduction: "Use the college’s grade calculation when reading a scholarship table. A small difference near a cutoff can move an applicant into a different award tier.",
    guidance: [
      "Identify whether the chart uses high school grades, transfer grades or a recalculated core average.",
      "Choose the right table for your residency and term. Check whether adding test scores changes the award.",
      "Ask when the college takes its GPA snapshot and whether it reviews later transcripts.",
    ],
    includes: (listing) => listing.tags.some(tag => /^gpa-table$/.test(tag)),
  },
  {
    slug: "honors-college-scholarships",
    title: "Honors college scholarships",
    description: "Find scholarships linked to honors applications. Check extra essays, interview dates and the academic work required to keep funding.",
    introduction: "Admission to an honors program and selection for its scholarships may involve separate decisions. Look for the earliest date that starts either process.",
    guidance: [
      "Confirm whether the honors form is available before admission or only through a student portal.",
      "Record each essay, recommendation and interview date on the same calendar as admission.",
      "Compare required seminars, credit loads and the GPA needed to stay in the program.",
    ],
    includes: (listing) => listing.tags.some(tag => /^honors-application$/.test(tag)),
  },
  {
    slug: "research-scholarships",
    title: "Research scholarships and student competitions",
    description: "Explore awards for student research, from high school investigations to undergraduate research programs. Review mentor, project and submission requirements.",
    introduction: "Check whether you need a finished project to apply or whether the scholarship funds work you will do later. That distinction determines which materials you can prepare now.",
    guidance: [
      "Separate projects that accept individual entries from those that allow a team.",
      "Ask your mentor what data, images and results you have permission to share.",
      "Look for an earlier campus nomination date, a research proposal or a faculty recommendation.",
    ],
    includes: (listing) => listing.tags.some(tag => /^(research|research-required)$/.test(tag)),
  },
  {
    slug: "nomination-scholarships",
    title: "Scholarships with a nomination process",
    description: "Find merit awards that use nominations. Learn when to contact a counselor, campus representative or local organization and what to prepare.",
    introduction: "A sponsor’s deadline can fall weeks after a school chooses its nominees. Start by finding who runs the first round at your school or in your community.",
    guidance: [
      "Check whether self-nomination is an option and whether your school has a limit on nominees.",
      "Give the nominator a short summary of relevant work, the official instructions and the internal due date.",
      "Confirm whether you must submit a separate application after the nomination goes through.",
    ],
    includes: (listing) => listing.tags.some(tag => /^nomination$/.test(tag)),
  },
  {
    slug: "video-scholarships",
    title: "Video scholarships, auditions and contests",
    description: "Explore scholarship applications and competitions involving video. Compare film submissions, recorded auditions, personal statements and submission rules.",
    introduction: "Some entries are short responses recorded on a phone. Others involve a performance, a project demonstration or an original film. Read the format rules before you start recording.",
    guidance: [
      "Check whether the video is required for everyone, one optional format or part of a later round.",
      "Write down the time limit, file size, accepted format and any restrictions on editing or music.",
      "Test any shared link from a signed-out browser so a judge can watch it without requesting access.",
    ],
    includes: (listing) => listing.tags.some(tag => /^video$/.test(tag)),
  },
  {
    slug: "renewable-scholarships",
    title: "Renewable college scholarships",
    description: "Compare renewable merit scholarships by annual value, credits, GPA and funded semesters. Check how to keep an award after the first year.",
    introduction: "Write down the amount for year one and the maximum number of funded terms separately. A renewable award can end before graduation, especially for a transfer student.",
    guidance: [
      "Record the credit load and the GPA you must maintain, including which semester the college reviews.",
      "Check whether a leave, summer session or change of major affects future payments.",
      "Use the offer calculator to see the cost of a year without the award.",
    ],
    includes: (listing) => listing.tags.includes("renewable"),
  },
  {
    slug: "portfolio-scholarships",
    title: "Portfolio scholarships and creative awards",
    description: "Find scholarships involving portfolios, artwork and creative samples. Check submission formats, work limits, attribution rules and review dates.",
    introduction: "Build a list of pieces before arranging them. For each work, record its title, medium, date and your role, especially when a project involved collaborators.",
    guidance: [
      "Count the allowed works and images separately. A detail view may count as an additional image.",
      "Check whether reviewers want a single PDF, individual uploads or links to hosted work.",
      "Open your submission on a second device. Check that captions are legible and private links work for judges.",
    ],
    includes: (listing) => listing.tags.includes("portfolio"),
  },
  {
    slug: "scholarship-interviews",
    title: "Scholarships with interviews",
    description: "Explore scholarships that involve interviews, selection days or finalist conversations. Plan for campus visits, time zones and follow-up materials.",
    introduction: "Many interviews happen after the written application. Read the finalist instructions early enough to keep the right dates free.",
    guidance: [
      "Confirm whether an interview is mandatory, optional or only offered to selected finalists.",
      "Check the expected time commitment, travel funding and remote options before booking a trip.",
      "Prepare two examples of work you did and a question about what students do during the program.",
    ],
    includes: (listing) => listing.tags.includes("interview"),
  },
  {
    slug: "recommendation-letter-scholarships",
    title: "Scholarships with recommendation letters",
    description: "Find awards involving letters or references. Check who may recommend you, where letters go and whether a separate reference deadline applies.",
    introduction: "A recommender may receive a private link only after you enter their email or submit your portion of the application. Check the sequence before you ask for a letter.",
    guidance: [
      "Note the required number of references and any restrictions on relatives, teachers or supervisors.",
      "Tell each writer the time zone, due date and how the sponsor sends its request.",
      "Leave a few days to check for delivery and follow up on missing materials.",
    ],
    includes: (listing) => listing.tags.includes("recommendations"),
  },
  {
    slug: "writing-contests",
    title: "Student writing awards and contests",
    description: "Explore student writing awards for poetry, fiction, personal narratives and other original work. Check genre, word counts and entry rules.",
    introduction: "Choose a submission category before editing. A poem, story or article can have very different limits from an application essay.",
    guidance: [
      "Check if a school publication or a public post makes the piece ineligible.",
      "Review the sponsor’s rules on editing, originality and AI assistance before revising.",
      "For anonymous judging, look for names in the file, header, title and document properties.",
    ],
    includes: (listing) => listing.tags.includes("writing"),
  },
  {
    slug: "civics-history-scholarships",
    title: "Civics and history scholarships",
    description: "Find history and civic education awards, from document-based writing to speaking competitions. Compare prompts, evidence rules and local rounds.",
    introduction: "Read the exact question for this year. A contest may ask you to interpret a particular document, connect a historical decision to your community or speak before a local panel.",
    guidance: [
      "Separate the required primary sources from any outside reading you choose to add.",
      "Check how citations affect the time or word limit and whether a bibliography is required.",
      "Find the first stage of the contest. A local sponsor may need your work before the state or national deadline.",
    ],
    includes: (listing) => listing.tags.includes("civics") || listing.tags.includes("history"),
  },
  {
    slug: "team-competitions",
    title: "Student team competitions and awards",
    description: "Find student competitions involving teams. Compare team size, coach requirements, registration stages and how a prize is shared.",
    introduction: "Before you recruit teammates, confirm who can enter together. Some competitions group students by school, age or level of study.",
    guidance: [
      "Check whether a teacher or advisor has to register the team before work begins.",
      "Agree on who will submit the final version and how to document individual contributions.",
      "Determine whether the published prize goes to each student, the team or the school.",
    ],
    includes: (listing) => listing.tags.includes("team"),
  },
  {
    slug: "membership-scholarships",
    title: "Membership and association scholarships",
    description: "Browse scholarships linked to professional associations, clubs and family memberships. Check chapter requirements, student dues and eligibility dates.",
    introduction: "Find the exact membership rule in the application. Some sponsors ask for a student membership while others look for a parent, guardian or local chapter affiliation.",
    guidance: [
      "Check the date by which membership must be active and any minimum period of participation.",
      "Ask which chapter or membership number goes on the form. Confirm if a student chapter qualifies.",
      "Before paying dues, check the other eligibility criteria and confirm whether a free student option exists.",
    ],
    includes: (listing) => listing.tags.includes("membership"),
  },
  {
    slug: "merit-and-need-scholarships",
    title: "Scholarships based on merit and financial need",
    description: "Explore scholarships that consider both merit and financial need. Check aid forms, document deadlines and what the award can cover.",
    introduction: "Start with the scholarship requirements and the aid application side by side. A merit essay and financial documents may go to different offices on different dates.",
    guidance: [
      "Check whether need is required or one factor among several, and which documents the sponsor accepts.",
      "Record separate deadlines for the aid office and the scholarship committee.",
      "Before accepting, ask what happens to the award if your financial circumstances change.",
    ],
    includes: (listing) => listing.status === "mixed-need",
  },
  {
    slug: "statewide-scholarships",
    title: "Statewide scholarships",
    description: "Find scholarships open across a state or Washington, D.C. Compare state agency programs and statewide foundation awards, deadlines and school restrictions.",
    introduction: "These programs reach students across a state or the District of Columbia. Your home address, graduating school and intended college can each affect eligibility. Start with the state where you live and check whether you can take the award elsewhere.",
    guidance: [
      "Check which address the program uses and how long you or a parent must have lived there.",
      "Find out whether the sponsor accepts nominations from every high school or requires an individual application.",
      "Before moving or transferring, confirm which colleges participate and whether you can renew the award.",
    ],
    includes: listing => statewidePrograms.has(listing.id),
  },
  {
    slug: "state-aid-programs",
    title: "State merit scholarship programs",
    description: "Explore state-administered merit scholarships. Check residency rules, academic requirements, participating colleges and application deadlines.",
    introduction: "A state merit scholarship may require a separate state application, your school’s nomination or a financial aid form. Some programs also consider financial need. Check your state’s student aid office for additional grants and the current funding rules.",
    guidance: [
      "Ask your counselor which grades or test scores your state uses. A scholarship GPA can differ from the GPA on your transcript.",
      "Confirm whether you must submit a state form in addition to the FAFSA. Give your school time to certify your grades.",
      "Check the college credit load, annual GPA and service commitments you must meet to keep funding.",
    ],
    includes: listing => publicPrograms.has(listing.id),
  },
  {
    slug: "scholarships-by-major",
    title: "Scholarships by major and career",
    description: "Find undergraduate scholarships by intended major, technical program or career goal. Compare field requirements, application steps and deadlines.",
    introduction: "Start with the field you want to study. Some awards accept a career plan from a high school senior. Others require a declared major, completed courses or enrollment in a particular program. Use the major or career filter to narrow this list.",
    guidance: [
      "Check whether your field is required, preferred or one of several accepted paths.",
      "Look for department admission deadlines and required credits before starting an essay.",
      "Ask what happens to future payments if you change majors or transfer.",
    ],
    includes: byField,
  },
  {
    slug: "extracurricular-scholarships",
    title: "Extracurricular scholarships",
    description: "Find scholarships tied to clubs, sports, music, community service and other activities. Check participation rules, required proof and deadlines.",
    introduction: "A season on a team, a radio license or a long-running volunteer project can open different scholarship applications. Some sponsors require formal membership. Others consider an activity alongside grades, financial need or service.",
    guidance: [
      "Check how long you must have participated and whether your chapter or team must nominate you.",
      "Save exact dates, hours and one example of your contribution. Ask your adviser to confirm them early.",
      "Check whether the award requires continued participation in college or a related major.",
    ],
    includes: byActivity,
  },
  {
    slug: "regional-scholarships",
    title: "Regional scholarships across counties and states",
    description: "Explore scholarships for students in multiple counties or states. Check school districts, service territories and participating colleges before applying.",
    introduction: "A regional award might follow a utility district, a foundation’s service area or a group of states. Search for your state, then read the boundaries carefully. Only some schools, towns or customers within that area may qualify.",
    guidance: [
      "Compare your home address and your school’s address with the sponsor’s list.",
      "Check whether a parent’s employment, household membership or chapter affiliation matters.",
      "Confirm where you can enroll. A regional sponsor may let you take an award to a college outside the region.",
    ],
    includes: byRegion,
  },
  {
    slug: "international-only-scholarships",
    title: "Scholarships reserved for international students",
    description: "Compare college awards specifically for international applicants. Check student status, country restrictions, admission dates and renewal requirements.",
    introduction: "These sponsors reserve their awards for international applicants. Their definitions vary. Check whether your status, home country, current school and entry term meet the published rules. The broader international collection also includes scholarships open to domestic students.",
    guidance: [
      "Check whether the sponsor uses citizenship, visa status or the tuition category assigned by your college.",
      "Confirm whether transfer students qualify and which admission round controls the scholarship decision.",
      "Compare tuition after the award with remaining fees, housing and insurance. Check the renewal conditions before planning a second year.",
    ],
    includes: listing => listing.tags.includes("international-only"),
  },
  {
    slug: "student-athlete-scholarships",
    title: "Scholarships for student athletes",
    description: "Find scholarships that consider high school sports, team participation and athletic service. Compare local eligibility and coach recommendation requirements.",
    introduction: "Look at awards that recognize what you contributed to a team. Local sponsors may consider sportsmanship, sustained participation or a specific sport. Some ask you to continue playing after high school.",
    guidance: [
      "Check the sport, team level and number of seasons required.",
      "Ask whether a coach must submit a nomination or verify a varsity letter.",
      "Confirm with the college how outside aid affects your existing award package.",
    ],
    includes: listing => hasActivity(listing, "sports"),
  },
  {
    slug: "education-teaching-scholarships",
    title: "Education and teaching scholarships",
    description: "Explore scholarships for future teachers. Compare certification programs, subject specialties, student teaching and commitments after graduation.",
    introduction: "An award for future educators may support a particular grade level, subject or community. Check whether the sponsor accepts an intended education major or expects admission to a teacher preparation program.",
    guidance: [
      "Compare the license or credential you plan to pursue with the program rules.",
      "Check whether the sponsor covers a student teaching semester.",
      "Read the location, duration and repayment terms of any teaching commitment before accepting.",
    ],
    includes: listing => hasField(listing, "education"),
  },
  {
    slug: "computing-scholarships",
    title: "Computer science and technology scholarships",
    description: "Browse computer science, information technology, data and cybersecurity awards. Check degree requirements, technical experience and application steps.",
    introduction: "A computer science department, an engineering school and a technical college may offer similar courses under different degree names. Compare the exact program name and credential with the sponsor’s accepted fields.",
    guidance: [
      "Check whether certificates and associate degrees qualify alongside bachelor’s programs.",
      "If a project is required, identify your contribution and confirm what source files the judges can review.",
      "Check for required internships, security clearance conditions or work commitments.",
    ],
    includes: listing => hasField(listing, "computing"),
  },
  {
    slug: "skilled-trades-scholarships",
    title: "Skilled trades and construction scholarships",
    description: "Compare scholarships for skilled trades and technical training. Check eligible certificates, apprenticeships, tools, tuition and enrollment rules.",
    introduction: "Look for the credential you plan to earn, from a welding certificate to a construction degree. A sponsor may accept a technical college, union apprenticeship or industry training provider. Confirm which route qualifies before you pay a deposit.",
    guidance: [
      "Ask your training provider whether its program and start date meet the award rules.",
      "Check whether tools, safety equipment, exams and required fees are covered.",
      "Confirm who receives the payment and whether you must provide enrollment or employment records.",
    ],
    includes: listing => hasField(listing, "trades"),
  },
  {
    slug: "general-scholarships",
    title: "General scholarships with a choice of colleges",
    description: "Still deciding where to enroll? Find scholarships that allow a choice of eligible colleges. Compare deadlines, enrollment rules and award amounts.",
    introduction: "If you are weighing several admission offers, start with awards that leave your college choice open. These scholarships allow a range of eligible schools. You may still need to live in a particular area, attend an accredited program or study full time.",
    guidance: [
      "Look up each college on your shortlist. Check accreditation, degree level and whether the sponsor accepts public, private or nonprofit institutions.",
      "Separate where you live from where you study. A local foundation may require graduation from a nearby high school and still fund a degree out of state.",
      "If you switch colleges after applying, ask the sponsor how to update your school and whether a transfer affects renewal.",
    ],
    includes: listing => schoolUse(listing) === "general",
  },
];

export const TOPIC_BY_TYPE: Record<MeritType, string> = {
  "college-program": "college-merit-scholarships",
  scholarship: "outside-scholarships",
  competition: "scholarship-competitions",
};

export function topicPath(slug: string) {
  return `/scholarships/topics/${slug}`;
}

export function getScholarshipTopic(slug: string) {
  return SCHOLARSHIP_TOPICS.find((topic) => topic.slug === slug);
}

export function topicListings(topic: ScholarshipTopic): MeritListing[] {
  const today = expiredBeforeDate();
  return LISTINGS.filter(topic.includes)
    .map((listing) => ({ listing, order: deadlineOrder(listing, today) }))
    .sort(({ listing: a, order: aOrder }, { listing: b, order: bOrder }) => aOrder - bOrder ||
      (a.deadlineDate ?? "9999").localeCompare(b.deadlineDate ?? "9999") ||
      a.name.localeCompare(b.name, "en") || a.provider.localeCompare(b.provider, "en"))
    .map(({ listing }) => listing);
}
