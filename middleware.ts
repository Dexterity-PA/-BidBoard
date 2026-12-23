import type { MiddlewareConfig } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher([
  "/admin(.*)",
  "/dashboard(.*)",
  "/matches(.*)",
  "/plan(.*)",
  "/planner(.*)",
  "/essays(.*)",
  "/deadlines(.*)",
  "/settings(.*)",
  "/onboarding(.*)",
  "/tracker(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
}, { signInUrl: "/sign-in", signUpUrl: "/sign-up" });

// Keep public reads off the middleware path, including social previews.
// Clerk still runs for account flows, legacy personalized pages and APIs.
// Server Actions post to the current page, including public scholarships.
export const config: MiddlewareConfig = {
  matcher: [
    "/(admin|dashboard|matches|plan|planner|essays|deadlines|settings|onboarding|tracker)(/.*)?",
    "/(sign-in|sign-up|__clerk|scholarship|api|trpc)(/.*)?",
    { source: "/:path*", has: [{ type: "header", key: "next-action" }] },
  ],
};
