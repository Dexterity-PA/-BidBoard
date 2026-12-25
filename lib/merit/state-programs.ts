import data from "@/data/merit/state-programs.json";

export type StatePrograms = {
  code: string;
  agency: string;
  url: string;
  tip: string;
  public: string[];
  independent: string[];
};

// A state tag alone can also mean a single district, campus or home county.
// Only explicitly reviewed statewide programs belong in these collections.
const programs: StatePrograms[] = data;
export const STATE_PROGRAMS = new Map(programs.map(entry => [entry.code, entry]));
export const publicPrograms = new Set(programs.flatMap(entry => entry.public));
export const statewidePrograms = new Set([...publicPrograms, ...programs.flatMap(entry => entry.independent)]);
