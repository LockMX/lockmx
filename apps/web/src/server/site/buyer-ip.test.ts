import { describe, expect, test } from "vitest";
import { buyerIp } from "@/server/site/buyer-ip";

// The buyer's address for the cart requests (spec 007, T6), from the header
// Vercel sets on every request.
describe("buyerIp", () => {
  test("is the address Vercel gives, the first of the list", () => {
    expect(buyerIp(new Headers({ "x-forwarded-for": "203.0.113.7" }))).toBe("203.0.113.7");
    expect(buyerIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
  });

  test("takes an IPv6 address", () => {
    expect(buyerIp(new Headers({ "x-forwarded-for": "2001:db8::1" }))).toBe("2001:db8::1");
  });

  test("is left out when there is none, or it is not an address", () => {
    expect(buyerIp(new Headers())).toBeUndefined();
    expect(buyerIp(new Headers({ "x-forwarded-for": "not-an-address" }))).toBeUndefined();
    expect(buyerIp(new Headers({ "x-forwarded-for": "" }))).toBeUndefined();
  });
});
