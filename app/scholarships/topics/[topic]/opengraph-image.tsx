import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import SocialPreview from "@/components/merit/SocialPreview";
import { SCHOLARSHIP_TOPICS, getScholarshipTopic } from "@/lib/merit/topics";

export function generateStaticParams() {
  return SCHOLARSHIP_TOPICS.map(({ slug }) => ({ topic: slug }));
}

export const alt = "Scholarship collection on Meritously";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function TopicImage({ params }: { params: Promise<{ topic: string }> }) {
  const topic = getScholarshipTopic((await params).topic);
  if (!topic) notFound();
  return new ImageResponse(<SocialPreview title={topic.title} description={topic.description} />, size);
}
