import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Free scholarship tools for school counselors";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <SocialPreview
      title={alt}
      description="Share checklists, application guides, a deadline tracker and an award comparison worksheet with your students."
    />,
    size,
  );
}
