import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import SocialPreview from "@/components/merit/SocialPreview";
import { STATE_GUIDES, stateGuide } from "@/lib/merit/local-guides";

export function generateStaticParams() {
  return STATE_GUIDES.map(({ slug }) => ({ state: slug }));
}

export const alt = "Local scholarship guide on Meritously";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ state: string }> }) {
  const guide = stateGuide((await params).state);
  if (!guide) notFound();
  return new ImageResponse(<SocialPreview title={guide.title} description={guide.heading + " Review local rules, dates and application steps."} />, size);
}
