import { ImageResponse } from "next/og";
import SocialPreview from "@/components/merit/SocialPreview";
import { directory } from "./data";

export const alt = "Scholarships with a shared application";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const count = directory.reduce((sum, group) => sum + group.count, 0).toLocaleString("en-US");
  return new ImageResponse(
    <SocialPreview title={alt} description={count + " awards across " + directory.length +
      " forms. See which scholarships you can apply for together and where you need extra work."} />,
    size,
  );
}
