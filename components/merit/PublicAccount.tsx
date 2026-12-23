"use client";

// The server versions call auth() while rendering. Keep the shared page
// independent of the visitor and let Clerk resolve these controls in the browser.
export { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
