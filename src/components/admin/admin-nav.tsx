"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Close, Menu } from "@/components/icons";
import { signOut } from "@/app/admin/actions";

const links = [
  { label: "Dashboard", href: "/studio-x7k9/dashboard" },
  { label: "Products", href: "/studio-x7k9/products" },
  { label: "Collections", href: "/studio-x7k9/collections" },
  { label: "Media Library", href: "/studio-x7k9/media" },
  { label: "Homepage", href: "/studio-x7k9/homepage" },
  { label: "Our Story", href: "/studio-x7k9/story" },
  { label: "Inquiries", href: "/studio-x7k9/inquiries" },
  { label: "Website Settings", href: "/studio-x7k9/settings" },
  { label: "SEO", href: "/studio-x7k9/seo" },
];

export function AdminNav({ user }: { user: { name: string; email: string } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/studio-x7k9/dashboard" ? pathname === "/studio-x7k9" || pathname === href : pathname.startsWith(href);

  return (
    <>
      <div className="flex items-center justify-between gap-4 border-b border-line bg-paper px-5 py-3 lg:hidden">
        <Link href="/studio-x7k9/dashboard" className="text-xs font-semibold tracking-[0.24em] uppercase">
          Alexdeephub
        </Link>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="admin-nav"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-line"
          aria-label={open ? "Close admin menu" : "Open admin menu"}
        >
          {open ? <Close className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      <aside
        id="admin-nav"
        className={`${open ? "block" : "hidden"} border-b border-line bg-paper p-5 lg:sticky lg:top-0 lg:block lg:h-dvh lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0 lg:p-6`}
      >
        <div className="hidden lg:block">
          <Link href="/studio-x7k9/dashboard" className="text-sm font-semibold tracking-[0.24em] uppercase">
            Alexdeephub
          </Link>
          <p className="mt-1 text-[10px] tracking-[0.18em] uppercase text-mist">Admin studio</p>
        </div>

        <nav aria-label="Admin" className="mt-0 flex flex-col gap-1 lg:mt-8">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`rounded-lg px-3 py-2.5 text-sm transition-colors ${
                isActive(link.href)
                  ? "bg-ink text-paper"
                  : "text-graphite hover:bg-bone hover:text-ink"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/"
            target="_blank"
            className="mt-2 flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-smoke hover:bg-bone hover:text-ink"
          >
            View storefront
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </nav>

        <div className="mt-8 border-t border-line pt-4">
          <p className="text-xs font-medium text-ink">{user.name}</p>
          <p className="truncate text-[11px] text-mist">{user.email}</p>
          <form action={signOut} className="mt-3">
            <button
              type="submit"
              className="text-[11px] font-medium tracking-[0.08em] uppercase text-smoke underline-offset-4 hover:text-ink hover:underline"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
