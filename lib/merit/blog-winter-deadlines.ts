import type { Guide, GuideSection } from "./blog-types";
import { WINTER_AWARDS, WINTER_CHECKED_AT } from "./blog-winter-awards";

function deadlineTable(month: "2027-01" | "2027-02"): GuideSection["table"] {
  return {
    headers: ["Program and source", "Deadline", "Award", "Who should check"],
    rows: WINTER_AWARDS.filter((award) => award.deadlineDate.startsWith(month)).map((award) => [
      `[${award.name}](/scholarships/${award.listingSlug}) · [Official rules](${award.officialUrl})`,
      award.deadline, award.amount, award.audience,
    ]),
  };
}

export const WINTER_GUIDES: Guide[] = [
  {
    slug: "january-2027-scholarship-deadlines",
    title: "January 2027 scholarship deadlines for high school seniors",
    seoTitle: "January 2027 scholarship deadlines for seniors",
    description: "Compare five January deadlines, including Live Más, GE-Reagan, Dell Scholars, Jackie Robinson and AMS. See when to ask for a letter and which forms can wait.",
    category: "Applications",
    topics: ["outside-scholarships", "national-scholarships", "stem-scholarships"],
    related: ["february-2027-scholarship-deadlines", "scholarship-application-submitted-vs-complete", "scholarship-deadline-tracker"],
    publishedAt: `${WINTER_CHECKED_AT}T22:40:00Z`,
    intro: [
      "Two January applications are especially practical during winter break. Live Más accepts a video or an essay with photos. GE-Reagan saves the transcript and recommendation for semifinalists. If you also plan to apply to the Jackie Robinson Foundation, ask for a letter now and follow up when school resumes. The writer has until January 14.",
      "These five programs have January 2027 deadlines and different requirements for help from school or home. We checked the linked sponsor pages on December 22, 2026. Look up the current cycle before using an old deadline.",
    ],
    sections: [
      {
        id: "calendar",
        title: "Five January deadlines, from January 5 to 31",
        table: deadlineTable("2027-01"),
        paragraphsAfter: [
          "Watch the time zones in the first week. For a student in New York, the January 5 deadline is 8 p.m. local time. For a student in Los Angeles, the January 7 deadline is noon. Set a personal target early enough to retry an upload while support is available.",
        ],
      },
      {
        id: "break",
        title: "What can you finish during winter break?",
        paragraphs: [
          "Live Más asks what drives you, how you connect with others and what you hope to change. If you can show the work in action, try a 30-second to two-minute video. If the most interesting part is a decision you made, consider the 250- to 500-word essay with photos. Choose one format. The [new applicant rules](https://tacobellfoundation.org/wp-content/uploads/2027_Live_Mas_Scholarship_New_Applicant_TC.pdf) cover permission for minors, originality, photo rights and the separate path for returning scholars.",
          "For GE-Reagan, make a quick list of times you took responsibility at work, in a group or in your community. Pick an episode you can explain in detail. For example, if you organized rides to a tutoring center, who was missing sessions? How did you learn why? What changed after you adjusted the schedule? Use your own experience and save the goals statement for what you want to do next.",
          "GE-Reagan asks for financial information at the first stage. If you advance, the foundation asks for financial documents, a values statement, a transcript and one recommendation in March. Save the confirmation and check your email by March 1 for your status.",
        ],
      },
      {
        id: "documents",
        title: "Dell Scholars and Jackie Robinson require different financial forms",
        paragraphs: [
          "Start with the Texas requirements for Dell Scholars. The 2027 rules cover both where you graduate and where you plan to enroll. A Texas senior headed to a private college in Texas would miss the public-college requirement. Check the approved readiness programs linked on Dell's page and verify your participation in both grades 11 and 12.",
          "Dell lists January 21 for finalist announcements. If selected, plan for March 31 for finalist materials, including a current transcript and FAFSA Submission Summary. The college choice and award letter follow by May 6. Give these tasks separate reminders so you can finish the January 12 application first.",
          "The [Jackie Robinson Foundation FAQ](https://jackierobinson.org/apply/application-faqs/) gives the CSS Profile alone until January 29, 2027. The main application and one adult recommendation still need to arrive by 5 p.m. Eastern on January 14. Send the CSS Profile to code 4248 and check whether a second household must file. For the test score, use one ACT or SAT sitting. The foundation does not accept a superscore.",
          "Before you budget for college, check the [JRF program description](https://jackierobinson.org/scholarship/). The $35,000 ceiling covers all four years combined. Scholars also take part in mentoring and document their community service throughout college.",
        ],
      },
      {
        id: "science",
        title: "Check the degree before requesting an AMS letter",
        paragraphs: [
          "The American Meteorological Society includes atmospheric science and related work in ocean or water science. It explicitly excludes marine biology. If your degree has a broader title, send AMS the program description and ask about your intended concentration before you ask a teacher to write.",
          "The application takes one letter from a high school teacher, counselor or professional reference and an unofficial transcript showing three years of grades. Check each stage in the portal. AMS warns that an unfinished stage can prevent submission.",
          "Download the [counselor planning sheet](/for-counselors#seasonal-planner) to set a personal target for each application you keep. If the next step depends on someone else, record their task and a day to follow up.",
        ],
      },
    ],
  },
  {
    slug: "february-2027-scholarship-deadlines",
    title: "February 2027 scholarship deadlines and who needs to send what",
    seoTitle: "February 2027 scholarship deadlines and letters",
    description: "Check five February deadlines for Elks Legacy, Iowa, ACB, Jimmy Rane and Vegetarian Resource Group. Compare transcript rules, letters and early cutoffs.",
    category: "Applications",
    topics: ["outside-scholarships", "college-merit-scholarships", "automatic-merit-scholarships"],
    related: ["scholarship-recommendation-letter", "automatic-merit-scholarships", "scholarship-application-checklist"],
    publishedAt: `${WINTER_CHECKED_AT}T22:40:00Z`,
    intro: [
      "The Elks Legacy application closes just before noon Pacific on February 1. A student waiting until after school could miss it. That same date is also the deadline for nonresident first-year applicants to finish an admission file for the University of Iowa's National Scholars Award.",
      "We checked these five programs against their official pages on December 22, 2026. Start by seeing whose help you need. The February 20 application asks for at least three letters, so it may be the first one worth starting.",
    ],
    sections: [
      {
        id: "calendar",
        title: "Five deadlines to put on a February calendar",
        table: deadlineTable("2027-02"),
        paragraphsAfter: [
          "This list covers a mix of new and continuing students. If you are already in college, start with the American Council of the Blind or Jimmy Rane criteria. Check the sponsor links for your enrollment category and the current application cycle.",
        ],
      },
      {
        id: "february-first",
        title: "February 1 has a morning cutoff and a college application deadline",
        paragraphs: [
          "For Elks Legacy, ask the family member sponsoring you for the date they joined and their Lodge details. The [Legacy eligibility rules](https://www.elks.org/scholars/scholarweb/legacy/rules.cfm) set an April 1, 2024 membership cutoff, a charter-member exception and a two-year dues requirement through March 31, 2027. If both a parent and a grandparent qualify, use the parent's Lodge.",
          "If your school will only send an official transcript directly to a college, the [Elks transcript FAQ](https://www.elks.org/scholarWeb/resources/legacyFAQ.cfm) allows an unofficial copy from your counselor. Test the upload early. The 11:59 a.m. Pacific deadline is 2:59 p.m. Eastern.",
          "Iowa considers eligible nonresident first-year applicants automatically, with or without test scores. Verify that the admission file is complete by February 1. Iowa lists a December 12, 2026 test date limit and encourages score reporting before February 8 for additional consideration. A later score report cannot replace a missing admission application. Renewal requires a 2.75 cumulative Iowa GPA, continued full-time attendance and nonresident tuition.",
        ],
      },
      {
        id: "february-fifth",
        title: "Two February 5 applications have different letter rules",
        paragraphs: [
          "For the American Council of the Blind, choose a personal reference and an extracurricular reference. Each needs to have known you for at least two consecutive years. A new coach might know your goals well and still fall short of the time requirement. Ask both people to confirm how long they have known you before entering their names.",
          "ACB also requests certification of legal blindness and transcripts. Part-time students must work at least 32 hours a week. Entering and transferring students should arrange proof of acceptance or consideration for admission. If the letter is pending, ACB asks for it as soon as it becomes available.",
          "For Jimmy Rane, review the [eligibility rules](https://www.jimmyranefoundation.org/scholarship-eligibility) and the FAQ linked in the table together. Check your permanent home address, citizenship status, age as of August 1, 2027 and restrictions on intercollegiate sports and online-only degrees. The stated minimum GPA is 3.0 for graduating seniors and 2.75 for college applicants.",
          "Submit the application and supplemental materials by February 5. The February 10 allowance applies only to recommendations. Put both dates in your [deadline tracker](/blog/scholarship-deadline-tracker) and make sure each person knows which date applies.",
        ],
      },
      {
        id: "advocacy",
        title: "Start the February 20 application with evidence of your work",
        paragraphs: [
          "The Vegetarian Resource Group asks how you promoted veganism. Build a folder with dated examples such as an event flyer, coverage in the school paper or photos you can share. For each example, jot down what you did, who took part and what happened next. Use those details as you work through the sponsor's 16 questions.",
          "Ask for at least three letters, including one from a teacher. Gather two years of transcripts or report cards. Read the sponsor's email instructions about the separate essay attachment and review its terms for submitted work and publicity before sending the packet.",
          "For a group planning session, use the [free counselor worksheet](/for-counselors#seasonal-planner). Put one person's task in the next-step column, with a follow-up date. Keep your own records and letters private.",
        ],
      },
    ],
  },
];
