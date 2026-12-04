import { describe, expect, test, vi } from "vitest";
import { onOpenCookieSettings, openCookieSettings } from "@/lib/consent/cookie-settings";

describe("the cookie settings request", () => {
  test("reaches every listener until it stops", () => {
    const listener = vi.fn();
    const stop = onOpenCookieSettings(listener);

    openCookieSettings();
    stop();
    openCookieSettings();

    expect(listener).toHaveBeenCalledOnce();
  });
});
