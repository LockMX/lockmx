import type { Metadata } from "next";
import { PolicyDocumentView } from "@/components/site/policy-document-view";
import { Section } from "@/components/site/sections/section";
import { cookiePolicyPath } from "@/lib/site/public-paths";
import { getCurrentLocale } from "@/server/i18n/current-locale";
import { getMessages } from "@/server/i18n/messages";
import { buildPageMetadata } from "@/server/site/page-metadata";
import { getPolicy } from "@/server/site/policies/policies";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCurrentLocale();
  const { legal } = await getMessages(locale);

  return buildPageMetadata({
    locale,
    path: cookiePolicyPath,
    title: legal.cookies,
    description: legal.cookiesDescription,
  });
}

// The cookie policy (spec 008, T5). Its text lives in `server/site/policies/`
// and its table in the list of cookies (`lib/consent/cookies.ts`).
export default async function CookiePolicyPage() {
  const locale = await getCurrentLocale();
  const { footer, legal } = await getMessages(locale);

  return (
    <Section id="cookie-policy" level={1} eyebrow={footer.legalTitle} title={legal.cookies}>
      <PolicyDocumentView document={getPolicy("cookies", locale)} />
    </Section>
  );
}
