import Image from "next/image";
import Link from "next/link";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { sair } from "../login/actions";
import { NavLink } from "../(interno)/NavLink";

export default async function LayoutPortal({ children }: LayoutProps<"/portal">) {
  const usuario = await exigirCliente();
  const supabase = await createClient();
  const { data: cliente } = await supabase.from("clientes").select("nome").eq("id", usuario.cliente_id).maybeSingle();

  return (
    <div className="min-h-screen">
      <header className="bg-preto text-marfim">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/portal" className="flex items-center gap-2">
            <Image src="/marca/monograma-marfim.png" alt="" width={24} height={31} />
            <span className="font-extrabold">umami</span>
            <span className="text-marfim/60">· {(cliente?.nome as string) ?? "Área do cliente"}</span>
          </Link>
          <form action={sair}><button className="text-sm text-marfim/70 underline hover:text-marfim">Sair</button></form>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-3">
          <NavLink href="/portal" exato>Início</NavLink>
          <NavLink href="/portal/calendario">Calendário</NavLink>
          <NavLink href="/portal/entregas">Fotos e vídeos</NavLink>
          <NavLink href="/portal/relatorios">Relatórios</NavLink>
          <NavLink href="/portal/briefings">Briefings</NavLink>
          <NavLink href="/portal/solicitacoes">Pedidos</NavLink>
          <NavLink href="/portal/meus-dados">Meus dados</NavLink>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 md:py-8">{children}</main>
      <footer className="mx-auto max-w-5xl px-4 pb-8 text-center text-xs text-cinza">
        <Link className="underline" href="/privacidade">Política de Privacidade</Link> · <Link className="underline" href="/portal/meus-dados">Meus dados</Link>
      </footer>
    </div>
  );
}
