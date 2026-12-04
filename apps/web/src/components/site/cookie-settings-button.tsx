"use client";

import { openCookieSettings } from "@/lib/consent/cookie-settings";

/**
 * Reopens the cookie banner with the visitor's current choice (spec 008,
 * decision 11): a button, as it changes the page and goes nowhere. Styled as
 * the footer's legal links.
 */
export function CookieSettingsButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={openCookieSettings}
      className="link-bar link-bar-hover inline-block cursor-pointer pb-1 text-sm leading-body"
    >
      {label}
    </button>
  );
}
