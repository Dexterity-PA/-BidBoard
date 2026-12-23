import { awardFeed } from "@/lib/merit/award-updates";

export const dynamic = "force-dynamic";

export function GET() {
  return new Response(awardFeed(new Date().toISOString().slice(0, 10)), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=1800, s-maxage=1800" },
  });
}
