import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { criarUsuario } from "../actions";
import { BotaoRemoverUsuario } from "./BotaoRemoverUsuario";
import { EditarUsuario } from "./EditarUsuario";
import { Pacotes } from "./Pacotes";

export const metadata: Metadata = { title: "Configurações" };

const PERFIS = { equipe: "Equipe", admin: "Administrador", cliente: "Cliente (área do cliente)" };

export default async function Configuracoes() {
  const usuario = await exigirAdmin();
  const supabase = await createClient();
  const [{ data: perfis }, { data: clientes }] = await Promise.all([
    supabase.from("profiles").select("id, nome, email, perfil, cliente_id, cliente:clientes!profiles_cliente_id_fkey(nome)").order("perfil").order("nome"),
    supabase.from("clientes").select("id, nome").eq("status", "ativo").order("nome"),
  ]);

  type Linha = { id: string; nome: string; email: string; perfil: keyof typeof PERFIS; cliente_id: string | null; cliente: { nome: string } | null };
  const lista = (perfis ?? []) as unknown as Linha[];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Configurações</h1>
        <Link className="btn-secundario" href="/configuracoes/privacidade">Privacidade (LGPD)</Link>
      </div>
      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <section>
          <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Usuários</h2>
          <ul className="divide-y divide-linha rounded-2xl border border-linha bg-white">
            {lista.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-bold">{p.nome || p.email}</p>
                  <p className="text-sm text-cinza">{p.email} · {PERFIS[p.perfil]}{p.cliente ? ` · ${p.cliente.nome}` : ""}</p>
                  {p.perfil === "cliente" && !p.cliente_id && <p className="text-sm font-bold text-vermelho">Sem restaurante: este login não consegue entrar.</p>}
                  {p.id !== usuario.id && <EditarUsuario id={p.id} perfil={p.perfil} clienteId={p.cliente_id} clientes={(clientes ?? []) as { id: string; nome: string }[]} />}
                </div>
                {p.id !== usuario.id && <BotaoRemoverUsuario id={p.id} nome={p.nome || p.email} />}
              </li>
            ))}
          </ul>
        </section>
        <aside className="cartao h-fit p-4">
          <h2 className="mb-2 text-sm font-extrabold">Novo usuário</h2>
          <FormAcao acao={criarUsuario} botao="Criar usuário">
            <Campo nome="nome" rotulo="Nome" obrigatorio />
            <Campo nome="email" rotulo="E-mail" tipo="email" obrigatorio />
            <Selecao nome="perfil" rotulo="Perfil" opcoes={PERFIS} padrao="equipe" />
            <Selecao nome="cliente_id" rotulo="Restaurante (só para perfil cliente)" opcoes={(clientes ?? []) as { id: string; nome: string }[]} vazio="—" />
            <Campo nome="senha" rotulo="Senha provisória" tipo="text" obrigatorio placeholder="mínimo 8 caracteres" />
          </FormAcao>
        </aside>
      </div>
      <Pacotes />
    </div>
  );
}
