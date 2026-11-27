"use client";

import { usePathname } from "next/navigation";
import type { SiteNavigationItem } from "@/components/site/site-navigation";
import { useCartCount } from "@/components/site/use-cart-count";
import { ButtonLink, IconButton } from "@/components/ui";

type SiteHeaderActionsProps = {
  shop: SiteNavigationItem;
  cart: SiteNavigationItem;
};

/**
 * The way into the shop and the cart, at the right of the header. Below `lg`
 * the shop link shows only its icon, so the header fits; its name stays in the link.
 * The cart button counts the items in the cart (spec 007, T8).
 */
export function SiteHeaderActions({ shop, cart }: SiteHeaderActionsProps) {
  const pathname = usePathname();
  const current = (href: string) => (href === pathname ? "page" : undefined);
  const count = useCartCount();

  return (
    <div className="ml-auto flex items-center gap-2 lg:gap-4">
      <ButtonLink href={shop.href} size="sm" iconLeft="store" aria-current={current(shop.href)}>
        <span className="sr-only lg:not-sr-only">{shop.label}</span>
      </ButtonLink>
      <IconButton
        href={cart.href}
        icon="shopping-cart"
        label={cart.label}
        count={count}
        variant="ghost-inverse"
        aria-current={current(cart.href)}
      />
    </div>
  );
}
