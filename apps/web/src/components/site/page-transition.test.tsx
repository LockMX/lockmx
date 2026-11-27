import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { PageTransition } from "@/components/site/page-transition";

const navigation = vi.hoisted(() => ({
  pathname: "/pt/shop/tyres",
  page: ["shop", "tyres"],
  modal: [] as string[],
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useSelectedLayoutSegments: (slot?: string) => (slot === "modal" ? navigation.modal : navigation.page),
}));

// The `react` the tests run with has no `ViewTransition` (Next.js renders with
// its own build of React): a boundary that counts its mounts. React starts a
// view transition when a boundary is inserted or removed in a transition,
// even one whose animations are "none" (react-dom-client, `trackEnterViewTransitions`).
const boundaries = vi.hoisted(() => ({ mounts: 0 }));
vi.mock("react", async (importOriginal) => {
  const react = await importOriginal<typeof import("react")>();
  return {
    ...react,
    ViewTransition: function Boundary({ children }: { children: React.ReactNode }) {
      const [mount] = react.useState(() => ++boundaries.mounts);
      return <div data-testid="boundary" data-mount={mount}>{children}</div>;
    },
  };
});

// Shows which page it is.
function Page() {
  return <p>{navigation.page.join("/")}</p>;
}

type At = { pathname: string; page: string[]; modal?: string[] };

function at({ pathname, page, modal = [] }: At) {
  Object.assign(navigation, { pathname, page, modal });
  return (
    <PageTransition>
      <Page />
    </PageTransition>
  );
}

const shop = { pathname: "/pt/shop/tyres", page: ["shop", "tyres"] };
// The segments of the slot as Next.js gives them, seen in the browser.
const panel = {
  pathname: "/pt/products/example-rear-tyre",
  page: ["shop", "tyres"],
  modal: ["(__SLOT__)", "(.)products", "example-rear-tyre"],
};
const contact = { pathname: "/pt/contact", page: ["contact"], modal: ["(__SLOT__)", "contact"] };
const company = { pathname: "/pt/company", page: ["company"], modal: ["(__SLOT__)", "company"] };

function boundaryMount(): string | undefined {
  return screen.getByTestId("boundary").dataset.mount;
}

beforeEach(() => {
  boundaries.mounts = 0;
});

describe("PageTransition", () => {
  test("keeps the page while its segments stay, as when a panel opens over it", () => {
    const { rerender } = render(at(shop));

    rerender(at(panel));

    expect(boundaryMount()).toBe("1");
  });

  test("puts a new boundary, which crossfades, when the page changes", () => {
    const { rerender } = render(at(shop));

    rerender(at(contact));

    expect(boundaryMount()).toBe("2");
  });

  // Taking a modal dialog out of the top layer during a view transition
  // crashed WebKit (spec 007, T1 notes).
  test("keeps the boundary when the page is left from under the open panel", () => {
    const { rerender } = render(at(shop));

    rerender(at(panel));
    rerender(at(contact));

    expect(screen.getByRole("paragraph").textContent).toBe("contact");
    expect(boundaryMount()).toBe("1");
  });

  test("crossfades on a later change of page, back to the page the panel was over", () => {
    const { rerender } = render(at(panel));

    rerender(at(contact));
    rerender(at(shop));

    expect(boundaryMount()).toBe("2");
  });

  test("crossfades again on the next change of page", () => {
    const { rerender } = render(at(panel));

    rerender(at(contact));
    rerender(at(company));

    expect(boundaryMount()).toBe("2");
  });
});
