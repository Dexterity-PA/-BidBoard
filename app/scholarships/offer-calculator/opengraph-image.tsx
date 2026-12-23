import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Compare college financial aid offers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <SocialPreview
      title={alt}
      description="Calculate first-year and total college costs with renewable scholarships, one-time awards and grants."
    />,
    size,
  );
}
