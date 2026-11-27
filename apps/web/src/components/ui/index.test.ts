import { describe, expect, test } from "vitest";
import * as ui from "@/components/ui";

describe("components/ui entry point", () => {
  test("exports every design system component built so far", () => {
    expect(Object.keys(ui).sort()).toEqual([
      "ActivateOnTap",
      "Badge",
      "Button",
      "ButtonLink",
      "Card",
      "Carousel",
      "CartLine",
      "Checkbox",
      "DataTable",
      "Dialog",
      "Field",
      "Icon",
      "IconButton",
      "Input",
      "Logo",
      "Price",
      "ProductCard",
      "QuantityStepper",
      "Radio",
      "ScrollRegion",
      "SearchBar",
      "Select",
      "Switch",
      "Tabs",
      "Textarea",
      "Toast",
      "Toaster",
      "Tooltip",
    ]);
  });
});
