"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  { href: "/", label: "Kalkulator" },
  { href: "/pengaturan", label: "Pengaturan" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-5 px-4 sm:px-6">
        <Link href="/" className="mr-auto font-semibold">
          IPK Undip
        </Link>
        <nav aria-label="Utama" className="flex gap-4 text-sm">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="text-muted-foreground underline-offset-8 decoration-2 hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:underline"
            >
              {label}
            </Link>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
