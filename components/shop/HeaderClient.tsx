"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCartCount } from "@/components/cart/store";
import { CartIcon, CloseIcon, MenuIcon } from "@/components/icons";
import { toFa } from "@/lib/format";

export function CartBadge() {
  const count = useCartCount();
  return (
    <Link href="/cart" className="icon-btn" aria-label={count ? `سبد خرید، ${toFa(count)} کالا` : "سبد خرید، خالی"}>
      <CartIcon />
      {count > 0 && <span className="cart-count" aria-hidden="true">{toFa(count)}</span>}
    </Link>
  );
}

export function NavLinks({ links, className }: { links: { href: string; label: string }[]; className?: string }) {
  const path = usePathname();
  return (
    <ul className={className}>
      {links.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return <li key={l.href}><Link href={l.href} aria-current={active ? "page" : undefined}>{l.label}</Link></li>;
      })}
    </ul>
  );
}

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button type="button" className="icon-btn menu-toggle" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((v) => !v)} aria-label={open ? "بستن منو" : "باز کردن منو"}>
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>
      <nav id="mobile-nav" className="mobile-nav container" hidden={!open} aria-label="منوی موبایل">
        <NavLinks links={links} />
      </nav>
    </>
  );
}
