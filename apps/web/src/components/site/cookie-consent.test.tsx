import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { CookieConsent } from "@/components/site/cookie-consent";
import { CONSENT_COOKIE, encodeConsent } from "@/lib/consent/consent";
import { readConsent } from "@/lib/consent/consent-browser";
import { en } from "@/server/i18n/messages/en";
import { applyCartConsent } from "@/server/shop/consent-actions";

vi.mock("@/server/shop/consent-actions", () => ({ applyCartConsent: vi.fn() }));

const messages = en.cookieConsent;
const POLICY = "/en/cookies";

function clearCookie() {
  document.cookie = `${CONSENT_COOKIE}=; Path=/; Max-Age=0`;
}

function renderBanner() {
  return render(
    <>
      <button type="button">Behind</button>
      <CookieConsent messages={messages} policyHref={POLICY} />
    </>,
  );
}

const region = () => screen.queryByRole("region", { name: messages.title });

beforeEach(() => {
  clearCookie();
  vi.mocked(applyCartConsent).mockReset();
  vi.mocked(applyCartConsent).mockResolvedValue(undefined);
});

afterEach(clearCookie);

// Spec 008, T3 (decision 10).
describe("CookieConsent, without a valid choice", () => {
  test("shows a named region with three buttons of equal weight and a link to the policy", () => {
    renderBanner();

    const banner = region()!;
    expect(banner).not.toBeNull();
    const buttons = [messages.acceptAll, messages.refuseAll, messages.choose].map((name) =>
      within(banner).getByRole("button", { name }),
    );
    expect(new Set(buttons.map((button) => button.className)).size).toBe(1);
    expect(within(banner).getByRole("link", { name: messages.policyLink }).getAttribute("href")).toBe(POLICY);
  });

  test("is not a dialog and leaves the page behind usable", async () => {
    const user = userEvent.setup();
    const behind = vi.fn();
    render(
      <>
        <button type="button" onClick={behind}>
          Behind
        </button>
        <CookieConsent messages={messages} policyHref={POLICY} />
      </>,
    );

    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Behind" }));

    expect(behind).toHaveBeenCalledOnce();
    expect(region()).not.toBeNull();
  });

  test.each([
    [messages.refuseAll, { cart: false }],
    [messages.acceptAll, { cart: true }],
  ])("%s writes the matching choice, calls the action once and closes", async (name, choice) => {
    const user = userEvent.setup();
    renderBanner();

    await user.click(within(region()!).getByRole("button", { name }));

    expect(readConsent()).toEqual(choice);
    expect(applyCartConsent).toHaveBeenCalledOnce();
    expect(region()).toBeNull();
  });

  test("Choose shows one switch per purpose: Necessary on and disabled, the others off", async () => {
    const user = userEvent.setup();
    renderBanner();

    await user.click(screen.getByRole("button", { name: messages.choose }));

    const necessary = screen.getByRole("switch", { name: messages.purposes.necessary.label });
    expect((necessary as HTMLInputElement).checked).toBe(true);
    expect((necessary as HTMLInputElement).disabled).toBe(true);
    const cart = screen.getByRole("switch", { name: messages.purposes.cart.label });
    expect((cart as HTMLInputElement).checked).toBe(false);
    expect((cart as HTMLInputElement).disabled).toBe(false);
    expect(document.getElementById(cart.getAttribute("aria-describedby")!)?.textContent).toBe(
      messages.purposes.cart.description,
    );
    expect(document.activeElement).toBe(cart);
  });

  test("Save writes what is switched on", async () => {
    const user = userEvent.setup();
    renderBanner();

    await user.click(screen.getByRole("button", { name: messages.choose }));
    await user.click(screen.getByRole("switch", { name: messages.purposes.cart.label }));
    await user.click(screen.getByRole("button", { name: messages.save }));

    expect(readConsent()).toEqual({ cart: true });
    expect(applyCartConsent).toHaveBeenCalledOnce();
    expect(region()).toBeNull();
  });

  test("Save with nothing switched on refuses", async () => {
    const user = userEvent.setup();
    renderBanner();

    await user.click(screen.getByRole("button", { name: messages.choose }));
    await user.click(screen.getByRole("button", { name: messages.save }));

    expect(readConsent()).toEqual({ cart: false });
  });

  test("gives the focus back where it was once closed", async () => {
    const user = userEvent.setup();
    renderBanner();
    const behind = screen.getByRole("button", { name: "Behind" });
    act(() => behind.focus());

    await user.click(screen.getByRole("button", { name: messages.refuseAll }));

    expect(document.activeElement).toBe(behind);
  });

  test("a failed action leaves the choice saved and the region closed", async () => {
    const user = userEvent.setup();
    vi.mocked(applyCartConsent).mockRejectedValue(new Error("offline"));
    renderBanner();

    await user.click(screen.getByRole("button", { name: messages.acceptAll }));

    expect(readConsent()).toEqual({ cart: true });
    expect(region()).toBeNull();
  });
});

describe("CookieConsent, with a valid choice", () => {
  test("does not show", () => {
    document.cookie = `${CONSENT_COOKIE}=${encodeConsent({ cart: false }, new Date())}; Path=/`;

    renderBanner();

    expect(region()).toBeNull();
  });
});
