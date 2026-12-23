import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Track scholarship time and results";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <SocialPreview
      title={alt}
      description="Time each application, compare it with earlier work and keep a record of scholarships you win. Start a private log without an account."
    />,
    size,
  );
}
