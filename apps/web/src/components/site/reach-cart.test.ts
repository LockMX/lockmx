import { describe, expect, test } from "vitest";
import { reachCart } from "@/components/site/reach-cart";

describe("reachCart", () => {
  test("gives the action's own answer", async () => {
    expect(await reachCart(async () => ({ ok: false, failure: "too-many" }))).toEqual({ ok: false, failure: "too-many" });
  });

  test("gives 'unavailable' when the action rejects (no network, the firewall's 429)", async () => {
    expect(await reachCart(() => Promise.reject(new Error("An unexpected response was received from the server.")))).toEqual({
      ok: false,
      failure: "unavailable",
    });
  });
});
