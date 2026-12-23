import type { Guide } from "./blog-types";

const publishedAt = "2026-12-23T00:25:00Z";

function program(name: string, slug: string, officialUrl: string) {
  return `[${name}](/scholarships/${slug}) · [Official details](${officialUrl})`;
}

export const SPRING_GUIDES: Guide[] = [
  {
    slug: "march-2027-scholarship-deadlines",
    title: "March 2027 scholarship deadlines for high school and college students",
    seoTitle: "March 2027 scholarship deadlines for students",
    description: "Compare five March deadlines from AWS, Udall, the Ford writing contest, Gensler and College JumpStart. Check which applications need a school or faculty member.",
    category: "Applications",
    topics: ["outside-scholarships", "essay-scholarships", "stem-scholarships"],
    related: ["april-2027-scholarship-deadlines", "fall-2027-transfer-scholarship-deadlines", "scholarship-recommendation-letter"],
    publishedAt,
    intro: [
      "A March 4 deadline could be too late to start in February. The Udall Foundation requires a campus nomination, and your college sets its own schedule. At the other end of the month, College JumpStart lets you apply directly with a short personal statement.",
      "Use the last column to decide whom to contact first. If you are still in high school, look at Ford and JumpStart, plus the American Welding Society if you plan to study welding. College students can also check Udall and Gensler. We reviewed these sponsor pages on December 22, 2026.",
    ],
    sections: [
      {
        id: "calendar",
        title: "Five applications due in March",
        table: {
          headers: ["Program", "2027 deadline", "Award", "Whose help do you need?"],
          rows: [
            [program("American Welding Society national scholarships", "o713-american-welding-society-foundation-aws-foundation-national-scholarshi", "https://scholarship.aws.org/applications/"),
              "March 1 for most funds", "At least $2,500 per year", "Two references and the school issuing your transcript"],
            [program("Udall Undergraduate Scholarship", "o796-udall-foundation-udall-undergraduate-scholarship", "https://www.udall.gov/OurPrograms/Scholarship/ImportantDates"),
              "March 3 registration, March 4 submission by 11:59 p.m. MST", "Up to $7,500", "Your faculty representative and three letter writers"],
            [program("Gerald R. Ford Student Writing Challenge", "o745-gerald-r-ford-presidential-foundation-president-gerald-r-ford-student", "https://geraldrfordfoundation.org/student-writing-challenge/"),
              "March 12 at 5 p.m. EST", "$2,500 first prize", "Collect your school details and teacher's name for the title page"],
            [program("Gensler Opportunity Scholarship", "o751-gensler-gensler-opportunity-scholarship", "https://www.gensler.com/opportunity-scholarship"),
              "March 14 at 11:59 p.m. EST as posted", "Five $10,000 tuition awards", "An architecture faculty member, chair or dean and, for a joint project, your partner"],
            [program("College JumpStart Show Grit", "p021-college-jumpstart-show-grit-scholarship", "https://www.jumpstart-scholarship.net/application-show-grit-scholarship"),
              "March 31", "$1,000", "You can complete the online form yourself"],
          ],
        },
        paragraphsAfter: [
          "Check closing times in the application before planning a late upload. Gensler labels its cutoff EST on a date when many U.S. clocks change. Finishing the day before avoids a time zone guess.",
        ],
      },
      {
        id: "school",
        title: "Two early deadlines to put on your school's calendar",
        paragraphs: [
          "For the American Welding Society, start with the academic profile. The [AWS eligibility FAQ](https://scholarship.aws.org/applications/faq.asp) explains which welding programs count. Some engineering students can qualify by showing how their career plans involve welding. Check the membership and citizenship rules on each match.",
          "The [national application checklist](https://www.aws.org/Career-Resources/Students/Scholarships/National-Scholarships/) asks for an official transcript, a breakdown of school costs and two recommendations through the online system. A shop instructor and a work supervisor could describe different parts of your experience. Ask which email address each one checks, then confirm the invitations arrived.",
          "For Udall, find your faculty representative through the [application instructions](https://www.udall.gov/ourprograms/scholarship/apply). Ask when the college needs your materials for nomination and whether letters are due at that first review. The faculty representative has to register you by March 3.",
          "The [Udall award](https://www.udall.gov/OurPrograms/Scholarship/AboutScholarship) supports college students pursuing environmental careers, Tribal public policy or health care. Check the [2027 eligibility sheet](https://www.udall.gov/documents/pdf/2027%20SIF%20Eligibility%20Criteria_FINAL.pdf) for citizenship and class standing. The policy and health care routes require enrollment in a federally recognized Tribe.",
        ],
      },
      {
        id: "writing",
        title: "Which writing application fits your grade?",
        paragraphs: [
          "Ford accepts entries from students in grades 9 through 12 in the United States. The 500- to 750-word essay connects an interest of yours to a way you could serve others, drawing on President Ford's example. The foundation disqualifies AI use. Write the entry yourself and check the title page, spacing and margins against the contest rules before uploading.",
          "JumpStart accepts students in grades 10 through 12, current college students and people planning to enter college within a year. The [eligibility FAQ](https://www.jumpstart-scholarship.net/faq) requires U.S. citizenship or legal residency and an accredited U.S. school. Trade, community college and online programs can count.",
          "You have 250 words for one JumpStart response. If you choose the setback question, try marking the sentence where you explain what you learned. A draft that ends just as the problem gets solved may need less background and more space for that answer.",
        ],
      },
      {
        id: "studio",
        title: "Architecture students should check project ownership first",
        paragraphs: [
          "For Gensler's tuition award, check that you will begin the final year of a NAAB-accredited architecture program at a U.S. nonprofit school in fall 2027. Your recommendation needs to confirm eligibility. Give the writer your expected graduation date and a concise description of your work.",
          "If your strongest project was a collaboration with one partner, request their support letter now and identify exactly which work you did. Allow space for that explanation within the project limit of ten pages and 500 words. The application also asks for a design challenge sketch and personal impact statement.",
          "If these dates have passed, check the [scholarship calendar](/scholarships/calendar) for a later opportunity and verify the new cycle on the sponsor's site.",
        ],
      },
    ],
  },
  {
    slug: "april-2027-scholarship-deadlines",
    title: "April 2027 scholarship deadlines and what to do while waiting for admission",
    seoTitle: "April 2027 scholarship deadlines and eligibility",
    description: "Check five April dates for Idaho, Pathfinder, two credit union scholarships and ARTEFFECT. Find out when admission, enrollment or membership proof is due.",
    category: "Applications",
    topics: ["outside-scholarships", "international-student-scholarships", "arts-scholarships"],
    related: ["fall-2027-transfer-scholarship-deadlines", "compare-scholarship-offers", "how-scholarship-money-is-paid"],
    publishedAt,
    intro: [
      "You have applied to college and the decision is pending. Should you wait to submit a scholarship application? Idaho requires admission before you can open its form. Point Breeze lets you mark an acceptance letter as pending. Pathfinder asks winners for enrollment proof before payment.",
      "These five April opportunities include awards for two-year and four-year study, an international tuition scholarship and an art competition open as early as sixth grade. We checked the linked rules on December 22, 2026.",
    ],
    sections: [
      {
        id: "dates",
        title: "Five April dates and the first requirement to check",
        table: {
          headers: ["Program", "2027 deadline", "Award", "Check first"],
          rows: [
            [program("University of Idaho #YouAreWelcomeHere", "c765-university-of-idaho-youarewelcomehere-scholarship", "https://www.uidaho.edu/financial-aid/scholarships/international-scholarship"),
              "April 1 priority for fall entry", "Half of tuition for up to four years", "Admission as an international first-year student"],
            [program("NSHSS Foundation Pathfinder", "o791-nshss-foundation-pathfinder-scholarship", "https://www.nshss.org/scholarships/s/nshss-foundation-pathfinder-scholarship-4-year/"),
              "April 5 at 11:59 p.m. EST as posted", "$10,000 for four-year study or $5,000 for two-year study, paid once", "Graduation in 2027 and an unweighted high school GPA of at least 3.0"],
            [program("Credit Union Foundation of Maryland and DC", "o869-credit-union-foundation-of-maryland-and-dc-credit-union-college-schola", "https://cufound.org/consumer-resources/apply-for-scholarships/"),
              "April 15 at 11:59 p.m. Eastern", "$2,000 each", "Your own membership in an eligible credit union"],
            [program("ARTEFFECT student art competition", "o743-lowell-milken-center-for-unsung-heroes-arteffect-student-art-competiti", "https://www.arteffectlmc.org/competition/overview"),
              "April 19 at 11:59 p.m. Pacific", "$6,000 grand prize", "Grades 6 through 12 and a subject in the approved directory"],
            [program("Point Breeze Credit Union", "o868-point-breeze-credit-union-point-breeze-credit-union-scholarship", "https://www.pbcu.com/PBCU/media/Documents-and-PDFs/2027-Scholarship-Application.pdf"),
              "April 30", "Twenty $2,000 awards", "Your name on an eligible Point Breeze account in good standing"],
          ],
        },
      },
      {
        id: "admission",
        title: "What can you submit before choosing a college?",
        paragraphs: [
          "For Idaho, apply for admission early enough to receive a decision and sign in with your applicant credentials. The international scholarship requires attendance at a secondary school outside the United States, or graduation from one. Describe how you would help people from different cultures learn together in a 500- to 1,000-word essay or a two- to five-minute video.",
          "April 1 is Idaho's priority date for fall 2027. The university accepts applications year-round. If admitted later, ask whether funding is still available. If you also qualify for Invitation to Idaho, compare the two offers separately because the university does not combine them.",
          "Pathfinder has separate forms for [community college or two-year students](https://www.nshss.org/scholarships/s/nshss-foundation-pathfinder-scholarship/) and [four-year students](https://www.nshss.org/scholarships/s/nshss-foundation-pathfinder-scholarship-4-year/). Choose the one that matches your enrollment plan. If you are considering both options, ask the foundation how a change of plan would affect your application.",
          "Applicants can study at an accredited institution in the U.S. or abroad. NSHSS membership and U.S. citizenship are optional. Gather an unofficial transcript, academic résumé and one or two recommendations. If you choose to document financial need, remove Social Security numbers and bank account information before uploading.",
        ],
      },
      {
        id: "credit-unions",
        title: "Two $2,000 scholarships with different membership rules",
        paragraphs: [
          "The [Credit Union Foundation portal](https://cufound.communityforce.com/Funds/Search.aspx) says that the student must belong to a participating credit union. A parent's membership alone is insufficient. Check your credit union's participation before preparing an entry. Students entering their first through fourth year of college or trade school may qualify.",
          "The foundation accepts both an essay of up to 750 words about designing a personal finance course and a 60-second video teaching one financial lesson. You may enter both categories. A useful way to plan the video is to pick a single decision your viewer could make differently after watching.",
          "Point Breeze accepts a 2027 graduating senior who owns or jointly owns a qualifying account or is named on a custodial account. Check the full-time study rules in the application. Type your responses, obtain one academic and one nonfamily personal reference, and ask a parent or guardian to sign if you are under 18.",
          "If your college has yet to decide, mark that on the Point Breeze form and send the acceptance letter before the award. You can email the signed packet or deliver it to a branch. Check office hours before planning an April 30 visit.",
        ],
      },
      {
        id: "art",
        title: "The April 19 entry starts with your first sketch",
        paragraphs: [
          "ARTEFFECT asks for photos of the work in progress. Take a picture when you begin and again as the piece changes. The [competition rules](https://www.arteffectlmc.org/competition/rules) require an individual entry, an approved Unsung Hero and confirmation from an instructor, parent or guardian.",
          "Allow time for the 500- to 1,000-word impact statement. ARTEFFECT prohibits AI help at every stage of that statement and excludes generative AI from the finished artwork. Check the disclosure rules before starting.",
          "When decisions arrive, record what each offer actually pays and how often. A one-time award may help you through the first year while leaving the next year's cost unchanged. Use the [offer calculator](/scholarships/offer-calculator) to check what remains.",
        ],
      },
    ],
  },
];
