import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Your data and security";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <SocialPreview
      title={alt}
      description="Learn how Meritously handles account data and where to send a security question."
    />,
    size,
  );
}
