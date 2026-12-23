import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import SocialPreview from "@/components/merit/SocialPreview";
import { LISTINGS, getDetailListing } from "@/lib/merit/catalog";
import { listingPreviewDate } from "@/lib/merit/seo";

export function generateStaticParams() {
  return LISTINGS.map(({ slug }) => ({ slug }));
}

export const alt = "Merit scholarship on Meritously";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const listing = getDetailListing(slug);
  if (!listing) notFound();
  const description = `${listing.provider} · ${listingPreviewDate(listing)}`;

  return new ImageResponse(
    <SocialPreview title={listing.name} description={description} />,
    size,
  );
}
