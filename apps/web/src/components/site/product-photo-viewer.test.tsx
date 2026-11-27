import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ProductPhotoViewer } from "@/components/site/product-photo-viewer";

const labels = {
  photo: "{title}, fotografia {index} de {total}",
  viewer: {
    name: "Fotografias de {title}",
    counter: "{index} de {total}",
    previous: "Fotografia anterior",
    next: "Fotografia seguinte",
    thumbnails: "Miniaturas",
    close: "Fechar",
  },
};

const images = [
  { url: "https://cdn.shopify.com/s/files/1/a.jpg" },
  { url: "https://cdn.shopify.com/s/files/1/b.jpg", altText: "De lado" },
  { url: "https://cdn.shopify.com/s/files/1/c.jpg" },
];

// The viewer shows the photo its owner holds, as the mosaic does.
function Owner({ start, onClose }: { start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  return (
    <ProductPhotoViewer
      title="Cabide"
      images={images}
      index={index}
      onIndexChange={setIndex}
      labels={labels}
      onClose={onClose}
    />
  );
}

function renderViewer(start = 0, onClose = vi.fn()) {
  render(<Owner start={start} onClose={onClose} />);
  const viewer = screen.getByRole("dialog", { name: "Fotografias de Cabide" }) as HTMLDialogElement;
  return { viewer, onClose };
}

function largePhoto(viewer: HTMLElement): string | null {
  return viewer.querySelector("[data-viewer-photo] img")?.getAttribute("alt") ?? null;
}

function thumbnails(viewer: HTMLElement): HTMLElement[] {
  return within(within(viewer).getByRole("group", { name: "Miniaturas" })).getAllByRole("button");
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ProductPhotoViewer", () => {
  test("is an open modal dialog named by the product, on the photo it was opened at", () => {
    const { viewer } = renderViewer(1);

    expect(viewer.open).toBe(true);
    expect(largePhoto(viewer)).toBe("De lado");
    expect(within(viewer).getByText("2 de 3")).toBeTruthy();
  });

  test("the next and previous buttons move between the photos and wrap around", async () => {
    const { viewer } = renderViewer(2);

    await userEvent.click(within(viewer).getByRole("button", { name: "Fotografia seguinte" }));
    expect(largePhoto(viewer)).toBe("Cabide, fotografia 1 de 3");
    expect(within(viewer).getByText("1 de 3")).toBeTruthy();

    await userEvent.click(within(viewer).getByRole("button", { name: "Fotografia anterior" }));
    expect(largePhoto(viewer)).toBe("Cabide, fotografia 3 de 3");
  });

  test("the arrow keys move between the photos", () => {
    const { viewer } = renderViewer(0);

    fireEvent.keyDown(viewer, { key: "ArrowRight" });
    expect(largePhoto(viewer)).toBe("De lado");
    fireEvent.keyDown(viewer, { key: "ArrowLeft" });
    fireEvent.keyDown(viewer, { key: "ArrowLeft" });
    expect(largePhoto(viewer)).toBe("Cabide, fotografia 3 de 3");
  });

  test("a thumbnail shows its photo and is marked as the current one, by more than colour", async () => {
    const { viewer } = renderViewer(0);

    await userEvent.click(thumbnails(viewer)[2]);

    expect(largePhoto(viewer)).toBe("Cabide, fotografia 3 de 3");
    expect(thumbnails(viewer).map((thumbnail) => thumbnail.getAttribute("aria-current"))).toEqual([
      null,
      null,
      "true",
    ]);
  });

  test("names each thumbnail by its photo", () => {
    const { viewer } = renderViewer(0);

    expect(thumbnails(viewer).map((thumbnail) => thumbnail.getAttribute("aria-label"))).toEqual([
      "Cabide, fotografia 1 de 3",
      "De lado",
      "Cabide, fotografia 3 de 3",
    ]);
  });

  test("announces the counter as it changes", () => {
    const { viewer } = renderViewer(0);

    expect(within(viewer).getByText("1 de 3").getAttribute("aria-live")).toBe("polite");
  });

  test("the close button closes it", async () => {
    const { viewer, onClose } = renderViewer(0);

    await userEvent.click(within(viewer).getByRole("button", { name: "Fechar" }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  // Inside the product panel, Escape closes only the viewer: the browser's
  // close is prevented and the event goes no further.
  test("Escape closes it, and only it", () => {
    const { viewer, onClose } = renderViewer(2);
    const escape = new Event("cancel", { cancelable: true });

    fireEvent(viewer, escape);

    expect(onClose).toHaveBeenCalledOnce();
    expect(escape.defaultPrevented).toBe(true);
  });

  // The large photo morphs from and into the mosaic photo of the same name
  // (outside the Safari engine, as the panel; spec 007, T4).
  test("gives the large photo the name it shares with the mosaic photo shown", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 AppleWebKit/537.36 Chrome/131.0.0.0");
    render(
      <ProductPhotoViewer
        title="Cabide"
        images={images}
        index={1}
        onIndexChange={() => {}}
        labels={labels}
        onClose={() => {}}
        transitionName={(index) => `photo-${index}`}
      />,
    );

    expect(document.querySelector('[data-view-transition="photo-1"] [data-viewer-photo]')).not.toBeNull();
  });
});
