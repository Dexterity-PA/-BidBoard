import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";

export const alt = "Scholarship application kit";
export const size = { width:1200, height:630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(<SocialPreview title={alt} description="Combine up to eight awards into one printable checklist for essays, transcripts, recommendations and deadlines." />, size);
}
