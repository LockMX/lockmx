import "server-only";
import { readInContext } from "@/server/shopify/catalogue";
import type { FetchFunction } from "@/server/shopify/client";
import type { ShopifyConfig } from "@/server/shopify/config";

// The payment methods of the store, for the buying column (spec 007, T8, open
// point 3). Source, read 2026-11-27: `Shop.paymentSettings`
// (https://shopify.dev/docs/api/storefront/latest/objects/PaymentSettings):
// `acceptedCardBrands` and `supportedDigitalWallets`. On the store that day:
// Visa, Mastercard and American Express; Shop Pay, Apple Pay and Google Pay.
// Methods outside these two lists (MB Way, Multibanco, Klarna) are not in
// them: they wait for the client's answer.

const QUERY = `query PaymentSettings($language: LanguageCode, $country: CountryCode) @inContext(language: $language, country: $country) {
  shop { paymentSettings { acceptedCardBrands supportedDigitalWallets } }
}`;

type Answer = { shop: { paymentSettings: { acceptedCardBrands: string[]; supportedDigitalWallets: string[] } } };

/** Shopify's codes of the cards and wallets the store takes, or null when the read fails. */
export async function readPaymentMethods(config: ShopifyConfig, fetchFn?: FetchFunction): Promise<string[] | null> {
  const data = await readInContext<Answer>("payment methods", config, "pt", { query: QUERY }, fetchFn);
  if (!data) return null;
  const { acceptedCardBrands, supportedDigitalWallets } = data.shop.paymentSettings;
  return [...acceptedCardBrands, ...supportedDigitalWallets];
}
