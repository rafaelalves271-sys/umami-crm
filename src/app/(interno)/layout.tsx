import Image from "next/image";
import { exigirEquipe } from "@/lib/auth";
import { sair } from "../login/actions";
import { NavLink } from "./NavLink";

export default async function LayoutInterno({ children }: LayoutProps<"/">) {
  const usuario = await exigirEquipe();
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col gap-1 border-b border-linha bg-preto p-4 text-marfim md:w-56 md:border-r md:border-b-0">
        <div className="mb-4 flex items-center gap-2 px-2">
          <Image src="/marca/monograma-marfim.png" alt="" width={26} height={33} />
          <span className="text-lg font-extrabold tracking-tight">umami <span className="font-normal text-marfim/60">crm</span></span>
        </div>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          <NavLink href="/hoje">Hoje</NavLink>
          <NavLink href="/tarefas">Tarefas</NavLink>
          <NavLink href="/agenda">Agenda</NavLink>
          {usuario.perfil === "admin" && <NavLink href="/painel">Painel</NavLink>}
          <NavLink href="/funil">Funil</NavLink>
          <NavLink href="/propostas">Propostas</NavLink>
          <NavLink href="/calendario">Calendário</NavLink>
          <NavLink href="/clientes">Clientes</NavLink>
          {usuario.perfil === "admin" && <NavLink href="/pagamentos">Pagamentos</NavLink>}
          {usuario.perfil === "admin" && <NavLink href="/financeiro">Financeiro</NavLink>}
          {usuario.perfil === "admin" && <NavLink href="/escola">Cursos</NavLink>}
          {usuario.perfil === "admin" && <NavLink href="/configuracoes">Configurações</NavLink>}
        </nav>
        <div className="mt-auto hidden px-2 pt-6 text-sm md:block">
          <p className="font-bold">{usuario.nome || usuario.email}</p>
          <p className="text-marfim/60">{usuario.perfil === "admin" ? "Administrador" : "Equipe"}</p>
          <form action={sair}><button className="mt-2 text-marfim/70 underline hover:text-marfim">Sair</button></form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
