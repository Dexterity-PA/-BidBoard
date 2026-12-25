import { forms } from "./scholarships/shared-applications/data";
import { FORMS_PATH } from "@/lib/merit/shared-forms";
import { STATE_GUIDES } from "@/lib/merit/local-guides";
import type { MetadataRoute } from "next";
import { getVerification, LISTINGS } from "@/lib/merit/catalog";
import { listingModifiedDate, PRIORITY_PUBLISHED, SITE_URL } from "@/lib/merit/seo";
import { PRIORITY_PATH } from "@/lib/merit/priority-path";
import { SCHOLARSHIP_TOPICS, topicPath } from "@/lib/merit/topics";
import { GUIDES, BLOG_UPDATED_AT, guideModifiedAt, guidePath } from "@/lib/merit/blog";
import { PLANNER_CHECKED_AT } from "@/lib/merit/seasonal-planner";

const siteUrl = SITE_URL;
const latestCatalogChange = LISTINGS.map((listing) => getVerification(listing)?.checkedAt ?? "").sort().at(-1);
const priorityUpdated = [PRIORITY_PUBLISHED, latestCatalogChange].filter(Boolean).sort().at(-1);
const homeUpdated = [BLOG_UPDATED_AT, priorityUpdated].filter(Boolean).sort().at(-1);
const counselorsUpdated = [PLANNER_CHECKED_AT, PRIORITY_PUBLISHED].sort().at(-1);

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl, lastModified: homeUpdated, changeFrequency: "weekly", priority: 1.0 },
    { url: `${siteUrl}/scholarships`, lastModified: priorityUpdated, changeFrequency: "daily", priority: 0.9 },
    { url: siteUrl + PRIORITY_PATH, lastModified: homeUpdated },
    { url: siteUrl + "/scholarships/outcomes", lastModified: "2026-12-23T15:30:00Z" },
    { url: `${siteUrl}/scholarships/directory`, lastModified: latestCatalogChange, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/scholarships/providers`, lastModified: latestCatalogChange },
    { url: `${siteUrl}/scholarships/application-kit`, lastModified: priorityUpdated },
    { url: `${siteUrl}/scholarships/application-planner`, lastModified: "2026-12-22" },
    { url: `${siteUrl}/scholarships/updates`, lastModified: latestCatalogChange },
    { url: `${siteUrl}/scholarships/by-state`, lastModified: latestCatalogChange, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/scholarships/calendar`, lastModified: latestCatalogChange, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/scholarships/offer-calculator`, lastModified: "2026-12-22", changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/blog`, lastModified: BLOG_UPDATED_AT, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/for-counselors`, lastModified: counselorsUpdated, changeFrequency: "monthly", priority: 0.8 },
    { url: siteUrl + FORMS_PATH, lastModified: latestCatalogChange },
    ...forms.map(form => ({ url: siteUrl + form.path, lastModified: form.modified })),
    ...STATE_GUIDES.map(({ path }) => ({ url: siteUrl + path, lastModified: latestCatalogChange })),
    ...GUIDES.map((guide) => ({ url: `${siteUrl}${guidePath(guide.slug)}`, lastModified: guideModifiedAt(guide), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...SCHOLARSHIP_TOPICS.map((topic) => ({
      url: `${siteUrl}${topicPath(topic.slug)}`, lastModified: latestCatalogChange, changeFrequency: "weekly" as const, priority: 0.8,
    })),
    ...LISTINGS.map((l) => {
      const modified = listingModifiedDate(l);
      return {
        url: `${siteUrl}/scholarships/${l.slug}`,
        ...(modified ? { lastModified: `${modified}T00:00:00Z` } : {}),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      };
    }),
  ];
}
