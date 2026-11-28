"use client";

import { useState } from "react";
import { openEmail } from "@/components/site/open-email";
import { Button, Input, Textarea } from "@/components/ui";
import { quoteEmail, type QuoteAnswers, type QuoteEmail, type QuoteEmailLabels } from "@/lib/shop/quote-email";

export type ProductQuoteLabels = {
  intro: string;
  make: string;
  model: string;
  year: string;
  notes: string;
  required: string;
  /** With `{fields}`: what is still missing. */
  missing: string;
  prepare: string;
  /** Shown once the email is prepared, above its text, with `{to}`. */
  prepared: string;
  copy: string;
  copied: string;
  email: QuoteEmailLabels;
};

type ProductQuoteProps = {
  /** Where the quote is asked for (spec 007, open point 5). */
  to: string;
  product: { title: string; sku?: string };
  labels: ProductQuoteLabels;
};

const EMPTY: QuoteAnswers = { make: "", model: "", year: "", notes: "" };

/**
 * "Outra viatura" (spec 007, T10): a short form whose answers prepare an
 * email to the store, opened in the visitor's email app. Nothing is sent by
 * the server. The text of the email is shown too, to copy where there is no
 * email app.
 */
export function ProductQuote({ to, product, labels }: ProductQuoteProps) {
  const [answers, setAnswers] = useState<QuoteAnswers>(EMPTY);
  const [missing, setMissing] = useState<string[]>([]);
  const [email, setEmail] = useState<QuoteEmail | null>(null);
  const [copied, setCopied] = useState(false);

  function field(name: keyof QuoteAnswers) {
    return {
      name,
      value: answers[name] ?? "",
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setAnswers((current) => ({ ...current, [name]: event.target.value })),
    };
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const absent = [
      ...(answers.make.trim() === "" ? [labels.make] : []),
      ...(answers.model.trim() === "" ? [labels.model] : []),
    ];
    setMissing(absent);
    if (absent.length > 0) return;
    const prepared = quoteEmail(to, product, answers, labels.email);
    setEmail(prepared);
    setCopied(false);
    openEmail(prepared.href);
  }

  async function copy() {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(`${email.subject}\n\n${email.body}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const error = (label: string) => (missing.includes(label) ? labels.missing.replace("{fields}", label) : undefined);

  return (
    <form noValidate onSubmit={submit} data-product-quote className="flex flex-col gap-4">
      <p className="text-md leading-body">{labels.intro}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={labels.make} required requiredLabel={labels.required} error={error(labels.make)} autoComplete="off" {...field("make")} />
        <Input label={labels.model} required requiredLabel={labels.required} error={error(labels.model)} autoComplete="off" {...field("model")} />
      </div>
      <Input label={labels.year} inputMode="numeric" autoComplete="off" {...field("year")} />
      <Textarea label={labels.notes} rows={3} {...field("notes")} />
      {missing.length > 0 && (
        <p role="alert" className="text-sm font-semibold text-status-danger">
          {labels.missing.replace("{fields}", missing.join(", "))}
        </p>
      )}
      <Button type="submit" iconRight="mail">
        {labels.prepare}
      </Button>
      {email && (
        <div data-quote-text className="flex flex-col gap-2 rounded-md bg-surface-subtle p-4 text-sm">
          <p className="font-semibold text-text-strong">{labels.prepared.replace("{to}", to)}</p>
          <p className="font-semibold">{email.subject}</p>
          <p className="whitespace-pre-line">{email.body}</p>
          <div>
            <Button type="button" size="sm" variant="secondary" onClick={copy}>
              {copied ? labels.copied : labels.copy}
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
