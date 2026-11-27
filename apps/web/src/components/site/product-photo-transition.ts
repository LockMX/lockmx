// The name a product's photo carries on its card and as the first photo of
// its panel, so opening and closing the panel morphs one into the other
// (spec 007, T4; React's `ViewTransition`). A view transition name is a CSS
// identifier: anything a handle may hold that one may not is replaced.
export function productPhotoTransitionName(handle: string): string {
  return `product-photo-${handle.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}
