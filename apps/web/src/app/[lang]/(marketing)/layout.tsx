// Source: 01-app/03-api-reference/03-file-conventions/route-groups.md (bundled Next.js docs):
// the group gives its pages this layout without changing their address.
// parallel-routes.md, "Modals": the `modal` slot holds the product panel
// (spec 007), rendered beside the page.
import { CookieConsent } from "@/components/site/cookie-consent";
import { ErrorMessagesProvider } from "@/components/site/error-messages";
import { OpenProductProvider } from "@/components/site/open-product";
import { PageTransition } from "@/components/site/page-transition";
import { SectionFocus } from "@/components/site/section-focus";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SkipLink } from "@/components/site/skip-link";
import { contactEmail, facebookUrl, instagramUrl } from "@/lib/site/contact";
import { legalPageHref, legalPages } from "@/lib/site/legal-pages";
import {
  cartPath,
  contactPath,
  localizedPath,
  modularSystemPath,
  shopPath,
  shopSectionPath,
} from "@/lib/site/public-paths";
import { getCurrentLocale } from "@/server/i18n/current-locale";
import { getMessages } from "@/server/i18n/messages";

const MAIN_ID = "main";

type MarketingLayoutProps = {
  children: React.ReactNode;
  /** A product opened over the page, or nothing. */
  modal: React.ReactNode;
};

// The shell of every public page: skip link, header, main content and footer.
export default async function MarketingLayout({ children, modal }: MarketingLayoutProps) {
  const locale = await getCurrentLocale();
  const { navigation, header, footer, legal, languageSwitcher, error, contact, cookieConsent } =
    await getMessages(locale);

  const homeHref = `/${locale}`;
  const navigationItems = [
    { href: homeHref, label: navigation.home },
    { href: localizedPath(locale, modularSystemPath), label: navigation.modularSystem },
    {
      href: localizedPath(locale, shopSectionPath("merchandise")),
      label: navigation.merchandise,
    },
    { href: localizedPath(locale, contactPath), label: navigation.contact },
  ];
  const shop = { href: localizedPath(locale, shopPath), label: navigation.shop };
  const cart = { href: localizedPath(locale, cartPath), label: navigation.cart };
  const legalItems = legalPages.map((page) => ({
    href: legalPageHref(locale, page),
    label: legal[page],
  }));
  const copyright = footer.copyright.replace("{year}", String(new Date().getFullYear()));

  return (
    <>
      <SectionFocus />
      <SkipLink targetId={MAIN_ID} label={header.skipToContent} />
      {/* Shown after hydration only when the visitor has not chosen (spec 008).
          At the bottom of the screen, but early in the tab order, so the
          keyboard reaches it without crossing the page. */}
      <CookieConsent messages={cookieConsent} policyHref={legalPageHref(locale, "cookies")} />
      <SiteHeader
        locale={locale}
        homeHref={homeHref}
        logoAlt={header.logoAlt}
        navigationLabel={navigation.main}
        menuLabel={header.menu}
        navigationItems={navigationItems}
        languageLabel={languageSwitcher.label}
        shop={shop}
        cart={cart}
      />
      {/* Focusable only so the skip link can move the focus here; it is not a tab stop. */}
      <main id={MAIN_ID} tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <ErrorMessagesProvider messages={{ ...error, homeHref }}>
          {/* The cards of the page learn which product the panel shows. */}
          <OpenProductProvider>
            <PageTransition>{children}</PageTransition>
          </OpenProductProvider>
        </ErrorMessagesProvider>
      </main>
      <SiteFooter
        logoAlt={footer.logoAlt}
        tagline={footer.tagline}
        contactLinks={[
          { href: `mailto:${contactEmail}`, label: contact.email, icon: "mail" },
          { href: instagramUrl, label: contact.instagram, icon: "instagram", external: true },
          { href: facebookUrl, label: contact.facebook, icon: "facebook", external: true },
        ]}
        navigationLabel={navigation.footer}
        navigationTitle={footer.navigationTitle}
        navigationItems={[...navigationItems, shop]}
        legalTitle={footer.legalTitle}
        legalItems={legalItems}
        complaintsBookLabel={footer.complaintsBook}
        cookieSettingsLabel={footer.cookieSettings}
        copyright={copyright}
        credits={footer.credits}
      />
      {/* Outside the page's crossfade: the panel opens over the page and leaves it as it was. */}
      {modal}
    </>
  );
}
