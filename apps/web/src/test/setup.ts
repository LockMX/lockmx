import { cleanup } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, vi } from "vitest";
import { installDialogDouble } from "@/test/dialog-double";

// Testing Library only cleans up automatically when Vitest globals are enabled.
afterEach(cleanup);

// For every test file: any component may hold a `Dialog`.
installDialogDouble();

// The `react` the tests run with has no `ViewTransition` (Next.js renders with
// its own build of React). For every test file: a boundary that shows its
// name, so a test can see which element would morph. A test file may mock
// `react` again with a boundary of its own.
vi.mock("react", async (importOriginal) => {
  const react = await importOriginal<typeof import("react")>();
  return {
    ...react,
    ViewTransition: ({ name, children }: { name?: string; children: React.ReactNode }) =>
      createElement("div", { "data-view-transition": name ?? "" }, children),
  };
});
