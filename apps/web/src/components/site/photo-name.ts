import type { ProductImage } from "@/lib/shop/product";

/**
 * The name of a product's photo: its alternative text, or, without one, the
 * product and its place among the photos, from a template with `{title}`,
 * `{index}` and `{total}` (spec 007, T3).
 */
export function photoName(
  image: ProductImage,
  template: string,
  title: string,
  index: number,
  total: number,
): string {
  return image.altText ?? place(template, index, total).replace("{title}", title);
}

/** A template with `{index}` counted from 1 and `{total}`. */
export function place(template: string, index: number, total: number): string {
  return template.replace("{index}", String(index + 1)).replace("{total}", String(total));
}
