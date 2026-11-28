/** Opens a `mailto:` address in the visitor's email app. */
export function openEmail(href: string): void {
  window.location.href = href;
}
