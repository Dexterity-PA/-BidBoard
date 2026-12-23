/** Move expired editions out of recommendations while keeping every article searchable. */
function deadlineGuidePicks(today = new Date().toISOString().slice(0, 10)) {
  const picks: string[] = [];
  if (today <= "2027-01-31") picks.push("january-2027-scholarship-deadlines");
  if (today <= "2027-02-20") picks.push("february-2027-scholarship-deadlines");
  if (today <= "2027-03-31") picks.push("march-2027-scholarship-deadlines");
  if (today <= "2027-04-30") picks.push("april-2027-scholarship-deadlines");
  return [...picks, "merit-scholarship-deadlines", "scholarship-deadline-tracker"].slice(0, 2);
}

export function featuredDeadlineGuide(today?: string) {
  return deadlineGuidePicks(today)[0];
}

/** Editorial reading paths, ordered by the question a student is trying to answer. */
export const GUIDE_READING_PATHS = [
  {
    title: "Plan your scholarship shortlist",
    description: "Compare current deadlines, published award rules and remaining costs.",
    get slugs() {
      return [...deadlineGuidePicks(), "automatic-merit-scholarships", "out-of-state-merit-scholarships"];
    },
  },
  {
    title: "Finish an application",
    description: "Work through the prompt and the final submission.",
    slugs: ["how-to-write-a-scholarship-essay", "why-do-you-deserve-this-scholarship", "scholarship-career-goals-essay", "scholarship-application-checklist"],
  },
  {
    title: "Understand an offer",
    description: "Compare what is covered, what remains and when payment arrives.",
    slugs: ["full-ride-vs-full-tuition", "out-of-state-merit-scholarships", "can-you-combine-scholarships", "how-scholarship-money-is-paid"],
  },
] as const;

export const TOPIC_GUIDE_PICKS: Record<string, readonly string[]> = {
  "transfer-scholarships": ["fall-2027-transfer-scholarship-deadlines", "phi-theta-kappa-transfer-scholarships-2027", "transfer-student-scholarships"],
  "college-merit-scholarships": ["automatic-merit-scholarships", "merit-scholarship-deadlines", "scholarships-by-gpa", "scholarships-without-sat-act", "out-of-state-merit-scholarships", "scholarships-for-middle-income-families"],
  "outside-scholarships": ["how-to-find-new-scholarships", "how-to-find-local-scholarships", "scholarships-through-employers", "scholarship-application-checklist", "can-you-combine-scholarships", "how-scholarship-money-is-paid"],
  "automatic-merit-scholarships": ["automatic-merit-scholarships", "scholarships-by-gpa", "scholarships-without-sat-act", "merit-scholarship-deadlines", "out-of-state-merit-scholarships", "scholarship-renewal-requirements"],
  "full-tuition-scholarships": ["full-ride-vs-full-tuition", "compare-scholarship-offers", "national-merit-scholarships"],
  "scholarship-competitions": ["stem-scholarships", "art-scholarship-portfolio", "how-to-write-a-scholarship-essay", "scholarships-for-high-school-juniors", "scholarships-for-high-school-freshmen-and-sophomores"],
  "international-student-scholarships": ["scholarships-for-international-students"],
  "stem-scholarships": ["stem-scholarships", "engineering-scholarships"],
  "national-scholarships": ["national-merit-scholarships", "leadership-community-service-scholarships", "scholarships-for-homeschool-students", "scholarships-through-employers"],
};
