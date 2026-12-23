import type { Guide } from "./blog-types";
import { kitPath } from "./kit";
import { outcomePath } from "./outcomes";
import { priorityPath } from "./priority-path";

const journalism = ["O1412", "O1411", "O1405"];

export const OUTCOMES_GUIDE: Guide = {
  slug: "track-scholarship-application-time-and-results",
  title: "How to track scholarship application time and results",
  seoTitle: "Track scholarship application time and wins",
  description: "Time your scholarship applications, compare them with previous work and record awards you win. See how three sample entries change next week’s plan.",
  publishedAt: "2026-12-23T15:30:00Z",
  category: "Applications",
  topics: ["outside-scholarships", "portfolio-scholarships", "renewable-scholarships"],
  related: ["which-scholarships-are-worth-your-time", "scholarship-application-submitted-vs-complete", "scholarship-application-checklist"],
  intro: [
    "You set aside two hours for a scholarship and finish in 95 minutes. Did you save 25 minutes? You have 25 minutes left in your evening. To know whether you worked faster, you need something to compare those 95 minutes with.",
    `Open the [time and results log](${outcomePath()}) before you start. Pick one award and decide what you’ll count. You can keep a personal log without an account.`,
  ],
  sections: [
    {
      id: "before-you-start",
      title: "Choose a fair comparison",
      paragraphs: [
        "For a full application, count the work from your first eligibility check through your last upload and confirmation. Compare it with another application that required similar materials and started at the same point.",
        "A previous log is useful if you timed a similar application last month. If you already had a transcript and three work samples ready then, check whether you have them ready now. Gathering those files can explain much of a difference. If you timed an earlier application of the same type without planner help, choose Previous stopwatch entry. A completed timer-only log of at least one minute with no comparison is eligible. The tool copies the time rounded to the nearest minute.",
        "If you have no previous log, estimate how long you’d usually take before you begin. Keep that estimate separate from recorded times. You can also skip the comparison and build a first record for next time.",
      ],
    },
    {
      id: "count-active-work",
      title: "Count active work once",
      list: [
        "Start the timer while you work. Pause for dinner, school and time spent waiting for a reply. Count the time you spend asking a teacher for a letter and checking that it arrived.",
        "If you worked offline, enter those minutes manually. Check the timer total first so you avoid counting the same session twice.",
        `Use the [application kit](${kitPath(journalism)}) to spot shared tasks. If updating your résumé takes 12 minutes and you use it twice, assign those 12 minutes to one application or split them between the two. Use the same approach for past comparisons.`,
        "If you stop because you find a rule that excludes you, choose Skipped. The time you spent checking still counts toward your total, but it stays out of comparisons with finished applications.",
      ],
    },
    {
      id: "work-through-the-numbers",
      title: "Keep the overruns in the total",
      paragraphs: [
        "Imagine a Colorado senior applying for three journalism scholarships. The awards are real. All times below are hypothetical, and the student has finished all three applications. Each previous time comes from a different, comparable application.",
      ],
      table: {
        headers: ["Application", "Comparison", "Actual time", "Difference"],
        rows: [
          ["[Richard G. Zimmerman](/scholarships/o1412-national-press-club-journalism-institute-richard-g-zimmerman-scholarsh)", "120 min logged previously", "95 min", "25 min faster"],
          ["[Journalism Diversity Honoring Julie Schoo](/scholarships/o1411-national-press-club-journalism-institute-scholarship-for-journalism-di)", "80 min logged previously", "95 min", "15 min slower"],
          ["[Colorado SPJ, Helen Verba](/scholarships/o1405-society-of-professional-journalists-colorado-pro-chapter-helen-verba-a)", "45 min estimated in advance", "60 min", "15 min over estimate"],
        ],
      },
      paragraphsAfter: [
        "The first two applications took 190 minutes together. The earlier pair took 200. The net difference is 10 minutes faster. Reporting only the 25 minutes on Zimmerman would hide the extra work on Schoo.",
        "The third entry tells you how well you planned. You needed 15 minutes more than you expected. Keep that result separate from the 10 minutes because you have no measured past time for the third comparison.",
        `The time difference alone can’t tell you what caused it. If you spent the extra 15 minutes fixing a broken portfolio link, test your links before the next session. To practice planning, [open these three awards with 45 minutes available](${priorityPath(journalism, 45)}). Which task would you start first?`,
      ],
    },
    {
      id: "record-the-decision",
      title: "Update the award when you hear back",
      paragraphs: [
        "Keep a submitted application pending until the sponsor tells you the result. An application receipt confirms delivery. A finalist invitation means you still have a step left. Check the [submission guide](/blog/scholarship-application-submitted-vs-complete) if a letter or transcript is missing.",
        "When the sponsor confirms a win, choose Won on the exact scholarship and enter the amount the sponsor awarded you. Leave the amount blank if you’re waiting for that figure. Choose Not selected if the sponsor declines your application.",
        "For example, the [National Press Club](https://www.pressclubinstitute.org/national-press-club-scholarship-opportunities/) lists $5,000 for the first year of the Schoo award. If your award letter confirms that amount, enter $5,000. Future renewals are conditional. [Colorado SPJ](https://spjcolorado.org/scholarships/) sets a $5,000 ceiling and lets its committee choose the amount. Use the figure in your own letter.",
        "If you keep a [signed-in tracker](/tracker), check that the award and decision match your personal log. Sharing a result with Meritously is optional and requires an account. Keep award letters and student identifiers private.",
      ],
    },
    {
      id: "next-week",
      title: "Use the log to plan next week",
      paragraphs: [
        "Pick your next application and find a finished one with similar requirements. Use the recorded time as a starting point. Subtract only work you’ve already done and allow for anything new. If the last application took 95 minutes and you already finished a 20-minute task, begin with 75 minutes for the remaining work.",
        "Revisit [which scholarships are worth your time](/blog/which-scholarships-are-worth-your-time) whenever your shortlist changes. A single win or rejection tells you what happened on one application. It can’t predict your odds on the next one.",
      ],
    },
  ],
};
