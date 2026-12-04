// Source: 01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md
// (bundled Next.js docs): one entry per address, with `alternates.languages`.
import type { MetadataRoute } from "next";
import { defaultLocale, htmlLang, locales, type Locale } from "@/lib/i18n/config";

// Every public page, without the locale. A page added to the site is added
// here, so it reaches the sitemap. The placeholder is not a public page.
export const modularSystemPath = "/modular-system";
export const contactPath = "/contact";
export const privacyPolicyPath = "/privacy-policy";
export const cookiePolicyPath = "/cookies";
export const termsPath = "/terms";
export const returnPolicyPath = "/returns";

export const publicPaths: readonly string[] = [
  "/",
  modularSystemPath,
  contactPath,
  privacyPolicyPath,
  cookiePolicyPath,
  termsPath,
  returnPolicyPath,
];

// The shop, its sections and its products join the sitemap from the store,
// never from example data (`server/shop/sitemap-entries.ts`, spec 007, T11).
export const shopPath = "/shop";
export const cartPath = "/cart";

// Where "Finalizar compra" leads while the store is not connected: a page that
// says the cart is an example (spec 007, T9). Not public: no sitemap entry.
export const exampleCheckoutPath = `${cartPath}/example-checkout`;

// The listing of one section of the shop: "tyres" gives "/shop/tyres".
export function shopSectionPath(section: string): string {
  return `${shopPath}/${section}`;
}

// The page of one product (spec 007, decision 8). Not under `/shop`, where a
// product and a section with the same handle would fight for the address.
export const productsPath = "/products";

// "example-rear-tyre" gives "/products/example-rear-tyre". The handle is the
// store's text, so it is encoded to stay one segment of the address.
export function productPath(handle: string): string {
  return `${productsPath}/${encodeURIComponent(handle)}`;
}

// The address of a page in a locale: "/" gives "/pt", "/company" gives "/pt/company".
export function localizedPath(locale: Locale, path: string): string {
  const segments = path.split("/").filter(Boolean);
  return `/${[locale, ...segments].join("/")}`;
}

// The address of a page in each language, keyed by `hreflang`, with the
// default locale as `x-default`.
export function languageAlternates(path: string): Record<string, string> {
  const languages: Record<string, string> = Object.fromEntries(
    locales.map((locale) => [htmlLang[locale], localizedPath(locale, path)]),
  );
  languages["x-default"] = localizedPath(defaultLocale, path);
  return languages;
}

export function buildSitemap(
  origin: URL,
  paths: readonly string[] = publicPaths,
): MetadataRoute.Sitemap {
  const absolute = (path: string) => new URL(path, origin).href;

  return paths.flatMap((path) => {
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(path)).map(([lang, each]) => [lang, absolute(each)]),
    );

    return locales.map((locale) => ({
      url: absolute(localizedPath(locale, path)),
      alternates: { languages },
    }));
  });
}
