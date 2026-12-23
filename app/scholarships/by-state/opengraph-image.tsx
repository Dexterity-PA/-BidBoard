import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Scholarships by state";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <SocialPreview
      title={alt}
      description="Find local awards by where you live or go to school. Explore all 50 states and Washington, D.C."
    />,
    size,
  );
}
