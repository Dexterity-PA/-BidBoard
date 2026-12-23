import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Which scholarships should I apply for first?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <SocialPreview
      title={alt}
      description="Compare eligibility, deadlines, award terms and estimated work. Choose what fits the time you have. No account required."
    />,
    size,
  );
}
