"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/theme/contract";

/** "page" on the exact page, "true" on a section the current page lives in (a post under Writing). */
function currentFor(pathname: string, href: string): "page" | "true" | undefined {
  if (pathname === href) return "page";
  return href !== "/" && pathname.startsWith(`${href}/`) ? "true" : undefined;
}

/** The primary navigation, unstyled: the theme passes its own `className` for the <nav>. */
export function Nav({ items, className }: { items: NavItem[]; className: string }) {
  const pathname = usePathname();
  return (
    <nav className={className} aria-label="Primary">
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} aria-current={currentFor(pathname, item.href)}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
