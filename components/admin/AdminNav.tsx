"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="admin-nav" aria-label="منوی مدیریت">
      <ul>
        {links.map((l) => {
          const active = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
          return <li key={l.href}><Link href={l.href} aria-current={active ? "page" : undefined}>{l.label}</Link></li>;
        })}
      </ul>
    </nav>
  );
}
