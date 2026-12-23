"use client";

import { useMemo, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { awardsCalendar, exportableDate, MAX_EXPORT } from "@/lib/merit/award-calendar";
import { downloadCalendar } from "@/lib/merit/calendar";
import { localToday } from "@/lib/merit/listing";
import type { BrowseListing } from "@/lib/merit/search";

export default function CalendarDownload({ rows, today, comparison = false }: {
  rows: BrowseListing[]; today: string; comparison?: boolean;
}) {
  const eligible = useMemo(() => rows.filter(row => exportableDate(row, today)), [rows, today]);
  const [feedback, setFeedback] = useState<{ signature: string; text: string }>();
  if (!eligible.length) return comparison ? <p className="m-fine">No current dates available for calendar export.</p> : null;
  if (eligible.length > MAX_EXPORT) return <p className="m-fine m-export-note">
    To download a calendar, narrow your search to {MAX_EXPORT} confirmed dates or fewer, or choose awards to compare.
  </p>;
  const signature = eligible.map(r => r.id).join("-");
  function download() {
    try {
      downloadCalendar(awardsCalendar(eligible, localToday()), "meritously-deadlines-" + today + ".ics");
      setFeedback({ signature, text: "Open the file in your calendar. Check cutoff times with each provider. Dates won’t update automatically." });
    } catch { setFeedback({ signature, text: "Couldn’t export these dates. Refresh your selection and try again." }); }
  }
  return <div className="m-share-search m-export-note">
    <button className="m-clear" type="button" onClick={download}>
      <CalendarPlus size={15} aria-hidden="true" />
      Download {eligible.length} {comparison ? "selected " : ""}{eligible.length === 1 ? "deadline" : "deadlines"} (.ics)
    </button>
    <span className="m-fine" role="status">{feedback?.signature === signature ? feedback.text :
      rows.length === eligible.length ? "All-day reminders for confirmed dates" : "Only upcoming dates confirmed in the last 90 days are included."}</span>
  </div>;
}
