import type { Guide } from "./blog-types";
import { kitPath } from "./kit";
import { priorityPath } from "./priority-path";

const awards = ["O1405", "O1411", "O1412"];

export const PRIORITY_GUIDE: Guide = {
  slug: "which-scholarships-are-worth-your-time",
  title: "Which scholarships are worth your time when you have two hours?",
  seoTitle: "Which scholarships are worth your time?",
  description: "Choose which scholarships to apply for first. Use a two-hour example to weigh three real awards, compare deadlines and count the work you still need to do.",
  category: "Applications",
  topics: ["outside-scholarships", "essay-scholarships", "recommendation-letter-scholarships"],
  related: ["scholarship-recommendation-letter", "scholarship-application-checklist", "scholarship-application-submitted-vs-complete"],
  publishedAt: "2026-12-23T06:59:00Z",
  intro: [
    "You have two hours tonight, three scholarship applications and a shift at work tomorrow. One award could reach $20,000. Another has a deadline eight days away. Which gets the first 15 minutes?",
    "Ask for the letters that someone else has to write. Then finish the application you could lose by waiting. For the rest of the evening, compare what each award would cover this year with how much work you have left.",
  ],
  sections: [
    {
      id: "check-the-rules",
      title: "Cross off any award you can’t use",
      paragraphs: [
        "Imagine it’s February 6, 2027. You’re a Colorado high school senior with a 3.4 GPA, applying to accredited U.S. colleges and planning a career in digital journalism. You have a current résumé, three published stories, a transcript and permission to list two references.",
        "The [Colorado SPJ rules](https://spjcolorado.org/scholarships/) cover students from Colorado or living there. If neither describes you, take this award off your list now. In this example, your digital reporting fits the Helen Verba category. The Sheldon Peterson category is for broadcast work.",
        "Both [National Press Club scholarships](https://www.pressclubinstitute.org/national-press-club-scholarship-opportunities/) in this example are open to high school seniors pursuing journalism who have at least a 3.0 GPA and are applying to an accredited U.S. college or university. Both close at 11:59 p.m. Eastern on March 15, 2027.",
      ],
      table: {
        headers: ["Scholarship", "What it could pay", "Work left in this example"],
        rows: [
          ["[Colorado SPJ, Helen Verba](/scholarships/o1405-society-of-professional-journalists-colorado-pro-chapter-helen-verba-a)", "Up to $5,000 paid to your college. The committee sets the amount.", "45 minutes. Revise a draft, finish the cover letter and send the packet by February 14."],
          ["[Journalism Diversity Honoring Julie Schoo](/scholarships/o1411-national-press-club-journalism-institute-scholarship-for-journalism-di)", "$5,000 for one year. Three possible renewals could bring the total to $20,000.", "75 minutes. Start a distinct essay from scratch, revise it and finish the form."],
          ["[Richard G. Zimmerman](/scholarships/o1412-national-press-club-journalism-institute-richard-g-zimmerman-scholarsh)", "$5,000 once.", "35 minutes. You have a nearly finished essay and have already entered your school information. Review the draft and check the uploads."],
        ],
      },
      paragraphsAfter: [
        "Schoo and Zimmerman have the same first-year value. The possibility of future support makes Schoo worth a separate writing session. With a Zimmerman draft already in hand, you can finish your part of that application tonight.",
      ],
    },
    {
      id: "two-hours",
      title: "Give the first 15 minutes to the people you need",
      paragraphs: [
        "Colorado asks for the names and contact details of two references. The Press Club asks for letters and excludes late ones. A teacher who agreed to take a phone call may have no idea you also need a letter.",
        "The three estimates above cover your own work on each award. Add 15 minutes once for both sets of Press Club requests. That brings the total to 170 minutes, 50 more than you have. Here’s one way to use your two hours.",
      ],
      table: {
        headers: ["Time", "Task", "When to move on"],
        rows: [
          ["15 minutes", "Ask people outside your family for the Press Club letters. Send your résumé, both award descriptions, the delivery instructions and the March deadline.", "You’ve sent each request and set a reminder to check for a reply."],
          ["45 minutes", "Finish Colorado. Name the Verba category, explain how you would use the money in your cover letter and keep the career essay within 500 words.", "Attach the résumé, two reference contacts and three samples. Check every file, send and save a copy."],
          ["35 minutes", "Review Zimmerman. Open each story link while signed out. Upload a readable copy of any story behind a paywall. Check the transcript and essay.", "Submit if the portal allows it. Track missing letters separately until you confirm receipt."],
          ["25 minutes", "Leave room for a broken link or an upload that fails. If everything works, read the Schoo prompt and choose a reporting experience to explore.", "Book your next writing session. Recheck how much time you need after tonight’s work."],
        ],
      },
      paragraphsAfter: [
        "Colorado must receive emailed applications by February 14, 2027. Mailed packets need a postmark by that date. The chapter prohibits AI writing and editing tools for the essay.",
        "Use page one of the [Press Club’s 2027 checklist](https://www.pressclubinstitute.org/wp-content/uploads/2026/11/2027-NPC-scholarship-application-guide.pdf). It allows unofficial transcripts, calls for distinct essays and bars generative AI drafting. Disclose any AI use in reporting samples and explain your contribution to shared work.",
      ],
    },
    {
      id: "change-the-plan",
      title: "What would change the order?",
      paragraphs: [
        "Suppose your Zimmerman draft misses the prompt. You now need 90 minutes for it. After the letters and Colorado, you have 60 minutes left. Neither Press Club application fits in full. If you have a strong example of a perspective you could bring to reporting, spend that hour on Schoo and reserve at least 15 minutes to finish later.",
        "A missing requirement can change the order, too. If you have only two published stories, Colorado accepts classroom work. Check a class assignment before spending the evening trying to report a third story.",
        `[Open the three awards with a 120-minute budget](${priorityPath(awards, 120)}). Check your eligibility and mark the materials you already have. The link loads the awards and time budget. Compare the estimates with your own drafts. After sending the requests in this example, change the budget to 105 minutes.`,
        `[Open the application kit for the same three awards](${kitPath(awards)}) to group shared materials. Compare the checklist with each sponsor’s form, especially the instructions for references. Before you stop, write down one next action and a date for every application still open.`,
      ],
    },
  ],
};
