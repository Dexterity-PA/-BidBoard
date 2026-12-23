import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Recently checked scholarships";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(<SocialPreview title={alt} description="Discover upcoming student awards, official deadlines and eligibility rules." />, size);
}
