import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import SocialPreview from "@/components/merit/SocialPreview";
import { formatISODate } from "@/lib/merit/listing";
import { bySlug, forms } from "../data";

export const generateStaticParams = () => forms.map(form => ({provider: form.slug}));
export const alt = "Shared scholarship application on Meritously";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function FormImage({ params }: { params: Promise<{ provider: string }> }) {
  const form = bySlug.get((await params).provider);
  if (!form) notFound();
  const terms = form.mode === "single" ? "one submission" : "a shared form with separate requirements";
  const text = form.ids.length + " scholarships with " + terms +
    ". First listed deadline " + formatISODate(form.dates[0]) + ".";
  return new ImageResponse(<SocialPreview title={form.provider} description={text} />, size);
}
