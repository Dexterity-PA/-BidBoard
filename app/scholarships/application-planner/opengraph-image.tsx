import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Scholarship application planner";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(<SocialPreview title={alt} description="Build a schedule for letters, essays, transcripts and submission. Print it or add it to your calendar." />, size);
}
