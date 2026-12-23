import { expect, it, vi } from "vitest";
import { unstable_doesMiddlewareMatch as matches } from "next/experimental/testing/server";
import { config } from "@/middleware";
import { generateStaticParams as previewParams } from "@/app/scholarships/[slug]/opengraph-image";
import { LISTINGS } from "@/lib/merit/catalog";

vi.mock("@clerk/nextjs/server", () => ({
  createRouteMatcher: vi.fn(),
  clerkMiddleware: vi.fn(),
}));

it("keeps public catalog reads and social images out of Clerk middleware", () => {
  for (const url of [
    "/", "/blog", "/blog/example", "/blog/example/opengraph-image",
    "/scholarships", "/scholarships/example", "/scholarships/example.rsc",
    "/scholarships/example/opengraph-image", "/scholarships/topics/example",
    "/scholarships/application-kit?awards=C066", "/scholarships/application-planner?award=C066",
    "/scholarships/outcomes", "/sitemap.xml", "/robots.txt",
  ]) {
    expect(matches({ config, url }), url).toBe(false);
  }
});

it("runs Clerk for private routes, legacy pages, authentication, APIs and public-page actions", () => {
  for (const url of [
    "/admin/analytics", "/admin/outcomes", "/dashboard", "/matches", "/plan", "/planner",
    "/essays", "/essays/new", "/deadlines", "/settings/notifications", "/onboarding",
    "/tracker", "/tracker.rsc", "/sign-in", "/sign-up/verify-email-address", "/__clerk/test",
    "/scholarship/123", "/api/essays", "/api/analytics/visit", "/trpc/example",
  ]) {
    expect(matches({ config, url }), url).toBe(true);
  }
  for (const url of ["/scholarships/example", "/scholarships/outcomes"]) {
    expect(matches({ config, url, headers: { "next-action": "action-id" } }), url).toBe(true);
  }
});

it("prebuilds a separate social image for every public listing", () => {
  expect(previewParams()).toEqual(LISTINGS.map(({ slug }) => ({ slug })));
});
