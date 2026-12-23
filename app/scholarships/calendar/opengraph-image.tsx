import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Scholarship deadline calendar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function CalendarImage() {
  return new ImageResponse(
    <SocialPreview title={alt} description="Plan ahead with upcoming dates for college merit awards, outside scholarships and student competitions." />,
    size,
  );
}
