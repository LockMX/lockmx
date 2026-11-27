import { render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { PhotoMorph } from "@/components/site/photo-morph";

const CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const SAFARI =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";

function photo(userAgent: string) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  return render(
    <PhotoMorph name="product-photo-pneu">
      <div data-photo />
    </PhotoMorph>,
  ).container;
}

afterEach(() => {
  vi.restoreAllMocks();
});

// The global test setup draws a `ViewTransition` as an element with its name.
describe("PhotoMorph", () => {
  test("names the photo for the morph outside the Safari engine", () => {
    const container = photo(CHROME);

    expect(container.querySelector('[data-view-transition="product-photo-pneu"] [data-photo]')).not.toBeNull();
  });

  test("leaves the photo alone in the Safari engine", () => {
    const container = photo(SAFARI);

    expect(container.querySelector("[data-view-transition]")).toBeNull();
    expect(container.querySelector("[data-photo]")).not.toBeNull();
  });
});
