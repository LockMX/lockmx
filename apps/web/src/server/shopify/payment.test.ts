import { beforeEach, describe, expect, test, vi } from "vitest";
import type { FetchFunction } from "@/server/shopify/client";
import { readPaymentMethods } from "@/server/shopify/payment";

const config = { storeDomain: "lockmx.myshopify.com", privateToken: "shpat_x", apiVersion: "2026-10" };

function answer(body: unknown): FetchFunction {
  return vi.fn(async () => Response.json(body, { headers: { "X-Shopify-API-Version": "2026-10" } }));
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("readPaymentMethods", () => {
  test("gives the cards and then the wallets the store takes", async () => {
    const fetchDouble = answer({
      data: {
        shop: {
          paymentSettings: {
            acceptedCardBrands: ["VISA", "MASTERCARD"],
            supportedDigitalWallets: ["APPLE_PAY"],
          },
        },
      },
    });

    expect(await readPaymentMethods(config, fetchDouble)).toEqual(["VISA", "MASTERCARD", "APPLE_PAY"]);
    const [, init] = vi.mocked(fetchDouble).mock.calls[0]!;
    expect(String(init?.body)).toContain("paymentSettings");
    expect(init?.cache).toBe("force-cache");
  });

  test("is null when the read fails", async () => {
    expect(await readPaymentMethods(config, answer({ errors: [{ message: "denied" }] }))).toBeNull();
  });
});
