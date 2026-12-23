import { LISTINGS } from "@/lib/merit/catalog";

export const dynamic = "force-static";

// Suggestions are looked up on-device. This resource receives no typed search text.
export function GET() {
  const rows = LISTINGS.map(({id, name, provider, slug, deadlineDate}) => ({id, name, provider, slug, deadlineDate}));
  return Response.json(rows, {headers:{
    "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    "X-Robots-Tag": "noindex",
  }});
}
