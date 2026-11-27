import { describe, expect, test } from "vitest";
import { productPhotoTransitionName } from "@/components/site/product-photo-transition";

describe("productPhotoTransitionName", () => {
  test("is named after the handle", () => {
    expect(productPhotoTransitionName("example-rear-tyre")).toBe("product-photo-example-rear-tyre");
  });

  test("is a CSS identifier for any handle", () => {
    expect(productPhotoTransitionName("pneu-çé 1/2")).toBe("product-photo-pneu-___1_2");
  });
});
