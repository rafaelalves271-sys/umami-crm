"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children, exato = false }: { href: string; children: React.ReactNode; exato?: boolean }) {
  const path = usePathname();
  const ativo = path === href || (!exato && path.startsWith(`${href}/`));
  return (
    <Link
      href={href}
      className={`rounded-xl px-3 py-2 text-sm font-bold whitespace-nowrap transition-colors ${
        ativo ? "bg-vermelho text-marfim" : "text-marfim/80 hover:bg-white/10"
      }`}
    >
      {children}
    </Link>
  );
}
