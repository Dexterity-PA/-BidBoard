import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Scholarship providers A–Z";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(<SocialPreview title={alt} description="Find colleges, community foundations and sponsors. Browse all their awards in one place." />, size);
}
