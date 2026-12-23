import { estimateEffort } from "./effort";
import { completed, type RecordsById } from "./outcomes";
import { validMinutes } from "./priority-path";
import type { BrowseListing } from "./search";
import type { Decision } from "./priorities";
import shared from "@/data/merit/shared-applications.json";

const common = new Set(shared.flatMap(group=>group.ids));
function signature(row:BrowseListing) {
  const effort=estimateEffort(row);
  return [row.type,...effort.tasks.map(task=>task.label+"="+task.high)].join("|");
}

// Historical work is a prompt to review an estimate. The student chooses whether
// a past application was similar enough to use it for the current one.
export function workloadHistory(rows:BrowseListing[], log:RecordsById) {
  const buckets=new Map<string, number[]>();
  if(Object.keys(log).length) for(const row of rows) {
    const entry=log[row.id];
    if(!entry || !completed(entry) || entry.seconds<300 || common.has(row.id)) continue;
    const key=signature(row);
    const samples=buckets.get(key)??[];
    samples.push(entry.seconds);
    buckets.set(key,samples);
  }
  return (d:Decision)=>{
    const {row}=d;
    const entry=log[row.id];
    if(entry || d.extraWork || d.override || common.has(row.id) || d.lane!=="start" || !buckets.size) return {entry};
    const samples=buckets.get(signature(row));
    if(!samples || samples.length<2)return {entry};
    const sorted=[...samples].sort((a,b)=>a-b);
    const mid=Math.floor(sorted.length/2);
    const seconds=sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
    const minutes=Math.ceil(seconds/60);
    if(!validMinutes(minutes) || minutes===d.cost)return {entry};
    return {entry,minutes,count:sorted.length};
  };
}
