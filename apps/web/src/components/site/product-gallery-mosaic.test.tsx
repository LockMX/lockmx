import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ProductGalleryMosaic } from "@/components/site/product-gallery-mosaic";

const labels = {
  photos: "Fotografias",
  photo: "{title}, fotografia {index} de {total}",
  enlarge: "Ver em grande: {photo}",
  viewer: {
    name: "Fotografias de {title}",
    counter: "{index} de {total}",
    previous: "Fotografia anterior",
    next: "Fotografia seguinte",
    thumbnails: "Miniaturas",
    close: "Fechar",
  },
};

const CHROME = "Mozilla/5.0 AppleWebKit/537.36 Chrome/131.0.0.0";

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
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(CHROME);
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

  // The photo viewer (spec 007, T5).
  test("each photo is a button that opens the viewer at it", async () => {
    render(<ProductGalleryMosaic title="Cabide" images={images} labels={labels} />);

    await userEvent.click(screen.getByRole("button", { name: "Ver em grande: De lado" }));

    const viewer = screen.getByRole("dialog", { name: "Fotografias de Cabide" });
    expect(within(viewer).getByText("2 de 3")).toBeTruthy();
  });

  test("closing the viewer gives the focus to the photo it was showing", async () => {
    render(<ProductGalleryMosaic title="Cabide" images={images} labels={labels} />);

    await userEvent.click(screen.getByRole("button", { name: "Ver em grande: Cabide, fotografia 1 de 3" }));
    const viewer = screen.getByRole("dialog", { name: "Fotografias de Cabide" });
    await userEvent.click(within(viewer).getByRole("button", { name: "Fotografia seguinte" }));
    fireEvent(viewer, new Event("cancel", { cancelable: true }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Ver em grande: De lado" }));
  });

  test("a product without photos has nothing to open", () => {
    render(<ProductGalleryMosaic title="Cabide" images={[]} labels={labels} />);

    expect(screen.queryByRole("button")).toBeNull();
  });

  // Each mosaic photo shares a name with the viewer's large photo, unique in
  // the page; the one the viewer shows gives its name up while it is open, so
  // the pair morphs (outside the Safari engine).
  test("names every photo apart, and the one in the viewer only there", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(CHROME);
    const { container } = render(<ProductGalleryMosaic title="Cabide" images={images} labels={labels} />);

    const mosaicNames = () =>
      [...container.querySelectorAll("[data-photos] [data-view-transition]")].map((each) =>
        each.getAttribute("data-view-transition"),
      );
    const closed = mosaicNames();
    expect(new Set(closed).size).toBe(3);

    await userEvent.click(screen.getByRole("button", { name: "Ver em grande: De lado" }));

    expect(mosaicNames()).toEqual([closed[0], closed[2]]);
    expect(document.querySelector(`dialog [data-view-transition="${closed[1]}"] [data-viewer-photo]`)).not.toBeNull();
  });

  test("without the morph, no photo is named", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15",
    );
    const { container } = render(<ProductGalleryMosaic title="Cabide" images={images} labels={labels} />);

    expect(container.querySelector("[data-view-transition]")).toBeNull();
  });
});
