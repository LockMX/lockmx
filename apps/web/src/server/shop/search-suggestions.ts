import "server-only";
import type { Locale } from "@/lib/i18n/config";
import type { ShopSectionEntry } from "@/lib/shop/product";
import { matchesSearch, parseSearchQuery, type ShopSuggestion } from "@/lib/shop/search";
import { localizedPath, productPath } from "@/lib/site/public-paths";
import { exampleProducts } from "@/server/shop/example-catalogue";
import { getShopSections } from "@/server/shop/shop-listing";
import { readSuggestions, SUGGESTION_LIMIT } from "@/server/shopify/search";
import { getShopifyConfig } from "@/server/shopify/config";

// What the search bar of the shop suggests while the visitor types (spec 005,
// T10). The text is untrusted: a text that is not a search asks nothing of
// the store. Like the listings, the suggestions come from the store once it
// is connected and from the example data until then; a store that fails
// suggests nothing.
//
// A section leads to its listing, a product to its page (spec 007, T1).

function sectionSuggestion(section: ShopSectionEntry): ShopSuggestion {
  return { kind: "section", label: section.title, href: section.href };
}

function productSuggestion(locale: Locale, { handle, title }: { handle: string; title: string }): ShopSuggestion {
  return { kind: "product", label: title, href: localizedPath(locale, productPath(handle)) };
}

export async function getSearchSuggestions(locale: Locale, text: unknown): Promise<ShopSuggestion[]> {
  const query = parseSearchQuery(text);
  if (!query) return [];

  const sections = await getShopSections(locale);
  const config = getShopifyConfig();
  let suggestions: ShopSuggestion[];

  if (!config) {
    suggestions = [
      ...sections.filter((section) => matchesSearch(section.title, query)).map(sectionSuggestion),
      ...exampleProducts(locale)
        .filter((product) => matchesSearch(product.title, query))
        .map((product) => productSuggestion(locale, product)),
    ];
  } else {
    const found = await readSuggestions(config, locale, query);
    if (!found) return [];
    // A collection outside the `shop` menu (`featured`) has no listing.
    const listed = found.collections.flatMap(({ handle }) => {
      const section = sections.find((each) => each.key === handle);
      return section ? [sectionSuggestion(section)] : [];
    });
    suggestions = [...listed, ...found.products.map((product) => productSuggestion(locale, product))];
  }

  return suggestions.slice(0, SUGGESTION_LIMIT);
}
