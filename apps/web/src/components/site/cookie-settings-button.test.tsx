import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { CookieSettingsButton } from "@/components/site/cookie-settings-button";
import { onOpenCookieSettings } from "@/lib/consent/cookie-settings";

// Spec 008, decision 11.
describe("CookieSettingsButton", () => {
  test("is a button, not a link, that asks for the cookie settings", async () => {
    const user = userEvent.setup();
    const listener = vi.fn();
    const stop = onOpenCookieSettings(listener);
    render(<CookieSettingsButton label="Cookie settings" />);

    const button = screen.getByRole("button", { name: "Cookie settings" });
    expect(button.getAttribute("type")).toBe("button");
    await user.click(button);

    expect(listener).toHaveBeenCalledOnce();
    stop();
  });
});
