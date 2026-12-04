"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Button, Switch } from "@/components/ui";
import type { ConsentChoice } from "@/lib/consent/consent";
import { readConsent, writeConsent } from "@/lib/consent/consent-browser";
import { onOpenCookieSettings } from "@/lib/consent/cookie-settings";
import type { Messages } from "@/server/i18n/messages/pt";
import { applyCartConsent } from "@/server/shop/consent-actions";

export type CookieConsentMessages = Messages["cookieConsent"];

type CookieConsentProps = {
  messages: CookieConsentMessages;
  /** The cookie policy, in the page's language. */
  policyHref: string;
};

type View = "closed" | "first" | "choose";

const REFUSED: ConsentChoice = { cart: false };
const ACCEPTED: ConsentChoice = { cart: true };

/**
 * The cookie banner (spec 008, decision 10): a labelled region at the bottom
 * of the screen, not a dialog, so the page stays usable and the focus is not
 * trapped. It shows after hydration when the visitor has no valid choice, so
 * the pages stay static. The footer's "Cookie settings" opens it again on the
 * second layer, with the current choice (decision 11).
 */
export function CookieConsent({ messages, policyHref }: CookieConsentProps) {
  const [view, setView] = useState<View>("closed");
  const [choice, setChoice] = useState<ConsentChoice>(REFUSED);
  const returnFocus = useRef<HTMLElement | null>(null);
  const cartSwitch = useRef<HTMLInputElement>(null);
  const titleId = useId();

  useEffect(() => {
    // The cookie is only known in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (readConsent() === null) setView("first");
  }, []);

  useEffect(
    () =>
      onOpenCookieSettings(() => {
        setChoice(readConsent() ?? REFUSED);
        setView("choose");
        // Already open on the second layer: the effect below does not run again.
        cartSwitch.current?.focus();
      }),
    [],
  );

  useEffect(() => {
    if (view === "choose") cartSwitch.current?.focus();
  }, [view]);

  function save(chosen: ConsentChoice) {
    writeConsent(chosen);
    setView("closed");
    if (returnFocus.current?.isConnected) returnFocus.current.focus();
    // The cart cookie is HttpOnly: the server gives it the life the choice
    // allows. The choice is saved even when the server is not reached; the
    // next change to the cart applies it.
    applyCartConsent().catch(() => {});
  }

  function choose() {
    setChoice(REFUSED);
    setView("choose");
  }

  // Where the focus came from when it entered the region, to give it back.
  function rememberFocus(event: React.FocusEvent<HTMLElement>) {
    const from = event.relatedTarget;
    if (from instanceof HTMLElement && !event.currentTarget.contains(from)) returnFocus.current = from;
  }

  if (view === "closed") return null;

  return (
    // Above the page's own fixed bars (the product's buy bar is at
    // `--z-overlay`); a modal dialog is in the top layer, above any z-index.
    <section
      aria-labelledby={titleId}
      onFocus={rememberFocus}
      className="fixed inset-x-0 bottom-0 z-(--z-dialog) border-t-2 border-border-strong bg-surface-card text-text-body shadow-lg"
    >
      <div className="mx-auto flex max-w-page flex-col gap-4 px-gutter py-5">
        <h2 id={titleId} className="font-display text-heading-sm leading-tight font-bold text-text-strong uppercase italic">
          {messages.title}
        </h2>
        <p className="text-sm leading-body">
          {messages.text}{" "}
          <Link href={policyHref} className="text-text-strong underline">
            {messages.policyLink}
          </Link>
        </p>
        {view === "first" ? (
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" size="sm" onClick={() => save(ACCEPTED)}>
              {messages.acceptAll}
            </Button>
            <Button variant="outline" size="sm" onClick={() => save(REFUSED)}>
              {messages.refuseAll}
            </Button>
            <Button variant="outline" size="sm" onClick={choose}>
              {messages.choose}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <Purpose
              label={messages.purposes.necessary.label}
              description={messages.purposes.necessary.description}
              checked
              disabled
            />
            <Purpose
              ref={cartSwitch}
              label={messages.purposes.cart.label}
              description={messages.purposes.cart.description}
              checked={choice.cart}
              onChange={(cart) => setChoice({ cart })}
            />
            <div>
              <Button variant="outline" size="sm" onClick={() => save(choice)}>
                {messages.save}
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

type PurposeProps = {
  ref?: React.Ref<HTMLInputElement>;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
};

function Purpose({ ref, label, description, checked, disabled, onChange }: PurposeProps) {
  const descriptionId = useId();
  return (
    <div className="flex flex-col gap-1">
      <Switch
        ref={ref}
        label={label}
        checked={checked}
        disabled={disabled}
        readOnly={!onChange}
        onChange={onChange && ((event) => onChange(event.currentTarget.checked))}
        aria-describedby={descriptionId}
      />
      <p id={descriptionId} className="text-xs leading-body text-text-muted">
        {description}
      </p>
    </div>
  );
}
