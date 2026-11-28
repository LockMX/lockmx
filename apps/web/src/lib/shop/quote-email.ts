// The email a visitor sends to ask for a quote for a vehicle the store has not
// made a product for yet (spec 007, T10). Prepared in the browser as a
// `mailto:` address: nothing is sent by the server, which has no email.

export type QuoteAnswers = {
  make: string;
  model: string;
  year?: string;
  notes?: string;
};

export type QuoteEmailLabels = {
  /** With `{product}`. */
  subject: string;
  product: string;
  /** Before the reference of the product. */
  sku: string;
  make: string;
  model: string;
  year: string;
  notes: string;
};

export type QuoteEmail = { subject: string; body: string; href: string };

type QuoteProduct = { title: string; sku?: string };

function line(label: string, value: string | undefined): string[] {
  const text = value?.trim() ?? "";
  return text === "" ? [] : [`${label}: ${text}`];
}

/** The subject, the body and the `mailto:` address that carries them, encoded. */
export function quoteEmail(
  to: string,
  product: QuoteProduct,
  answers: QuoteAnswers,
  labels: QuoteEmailLabels,
): QuoteEmail {
  const subject = labels.subject.replace("{product}", product.title);
  const body = [
    ...line(labels.product, product.title),
    ...line(labels.sku, product.sku),
    ...line(labels.make, answers.make),
    ...line(labels.model, answers.model),
    ...line(labels.year, answers.year),
    ...line(labels.notes, answers.notes),
  ].join("\n");
  // RFC 6068: the address, then `?subject=` and `&body=`, each percent-encoded;
  // a line break in the body is `%0D%0A`.
  const encode = (text: string) => encodeURIComponent(text.replace(/\r?\n/g, "\r\n"));
  return { subject, body, href: `mailto:${to}?subject=${encode(subject)}&body=${encode(body)}` };
}
