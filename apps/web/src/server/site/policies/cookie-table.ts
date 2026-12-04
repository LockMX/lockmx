import { siteCookies, type SiteCookie } from "@/lib/consent/cookies";
import type { Locale } from "@/lib/i18n/config";
import type { PolicyBlock } from "@/lib/site/policy-document";

// The table of the cookie policy, built from the list of cookies the site
// sets (spec 008, decision 12), in the language of the policy.

type TableText = {
  head: readonly [string, string, string, string, string];
  purpose: Record<SiteCookie["purpose"], string>;
  party: Record<SiteCookie["party"], string>;
  lifetime: Record<SiteCookie["lifetime"], string>;
};

const text: Record<Locale, TableText> = {
  pt: {
    head: ["Nome", "Finalidade", "Fornecedor", "Tipo", "Duração"],
    purpose: {
      "consent-choice":
        "Necessário. Guarda a sua escolha sobre cookies, para que o aviso não volte a perguntar em cada página.",
      cart: "Necessário, e Lembrar o carrinho. Guarda apenas a identificação do seu carrinho, para que os produtos que junta fiquem nele.",
    },
    party: { first: "Próprio" },
    lifetime: {
      "six-months": "6 meses",
      "session-or-30-days": "Até fechar o navegador; 30 dias, se nos deixar lembrar o carrinho",
    },
  },
  en: {
    head: ["Name", "Purpose", "Provider", "Type", "Lifetime"],
    purpose: {
      "consent-choice": "Necessary. Keeps your cookie choice, so the banner does not ask again on every page.",
      cart: "Necessary, and Remember the cart. Holds only the identifier of your cart, so the products you add stay in it.",
    },
    party: { first: "First party" },
    lifetime: {
      "six-months": "6 months",
      "session-or-30-days": "Until you close the browser; 30 days if you let us remember the cart",
    },
  },
};

export function cookieTable(locale: Locale): PolicyBlock {
  const t = text[locale];
  return {
    kind: "table",
    id: "cookie-table",
    head: t.head.map((cell) => [cell]),
    rows: siteCookies.map((cookie) => [
      [cookie.name],
      [t.purpose[cookie.purpose]],
      [cookie.provider],
      [t.party[cookie.party]],
      [t.lifetime[cookie.lifetime]],
    ]),
  };
}
