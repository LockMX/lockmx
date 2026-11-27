import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ProductGalleryMosaic } from "@/components/site/product-gallery-mosaic";

const labels = { photos: "Fotografias", photo: "{title}, fotografia {index} de {total}" };

const images = [
  { url: "https://cdn.shopify.com/s/files/1/a.jpg", width: 2560, height: 1707 },
  { url: "https://cdn.shopify.com/s/files/1/b.jpg", altText: "De lado" },
  { url: "https://cdn.shopify.com/s/files/1/c.jpg" },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ProductGalleryMosaic", () => {
  // In the panel, outside the Safari engine (spec 007, T4). The global test
  // setup draws a `ViewTransition` as an element with its name.
  test("gives the first photo, and only it, the name it shares with the card", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 AppleWebKit/537.36 Chrome/131.0.0.0");
    const { container } = render(
      <ProductGalleryMosaic title="Cabide" images={images} labels={labels} firstPhotoTransitionName="product-photo-cabide" />,
    );

    const named = container.querySelectorAll('[data-view-transition="product-photo-cabide"] [data-photo]');
    expect(named).toHaveLength(1);
    expect(named[0]).toBe(container.querySelector("[data-photo]"));
  });

  test("shows every photo, in order, the first one wide", () => {
    const { container } = render(<ProductGalleryMosaic title="Cabide" images={images} labels={labels} />);

    const photos = container.querySelectorAll("[data-photo]");
    expect(photos).toHaveLength(3);
    expect(photos[0]?.className.split(" ")).toContain("lg:col-span-2");
    expect(photos[1]?.className.split(" ")).not.toContain("lg:col-span-2");
  });

  test("names a photo by its alternative text, or by the product and its place", () => {
    render(<ProductGalleryMosaic title="Cabide" images={images} labels={labels} />);

    expect(screen.getAllByRole("img").map((image) => image.getAttribute("alt"))).toEqual([
      "Cabide, fotografia 1 de 3",
      "De lado",
      "Cabide, fotografia 3 de 3",
    ]);
  });

  test("names the photos as a group, for the sideways scroll of a narrow screen", () => {
    const { container } = render(<ProductGalleryMosaic title="Cabide" images={images} labels={labels} />);

    const name = screen.getByText("Fotografias");
    expect(name.className.split(" ")).toContain("sr-only");
    expect(container.querySelector(`[aria-labelledby="${name.id}"], [data-photos]`)).not.toBeNull();
  });

  test("a product without photos shows one neutral placeholder", () => {
    const { container } = render(<ProductGalleryMosaic title="Cabide" images={[]} labels={labels} />);

    expect(container.querySelectorAll("[data-photo]")).toHaveLength(1);
    expect(container.querySelector("[data-product-placeholder] svg")).not.toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });
});
