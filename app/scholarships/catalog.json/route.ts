import { browseListings, revision } from "@/lib/merit/browse-data";

export const dynamic = "force-static";
export function GET() {
  return Response.json({revision, listings:browseListings}, {headers:{
    "Cache-Control":"public, max-age=86400, immutable",
    "X-Robots-Tag":"noindex",
  }});
}
